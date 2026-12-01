-- 0088: modulo charter (barche)
-- Per i servizi di chi ha una barca (famiglia «Barche e mare»): una scheda charter dentro l'ordine con porti e orari di
-- imbarco e sbarco, imbarcazione, equipaggio, carburante, cosa è incluso o escluso, itinerario, caparra (con scadenza e
-- saldo) e cauzione (importo e come si restituisce). Le parti la compilano insieme; se cambia dopo la conferma, l'ordine
-- torna da riconfermare. Il fornitore segna quando ha ricevuto la caparra e la cauzione e quando l'ha restituita.
-- Grand Route registra solo gli accordi: non incassa, non custodisce e non garantisce nessun pagamento.
-- Serve aver eseguito prima 0087.

create table if not exists public.network_order_charter (
  order_id uuid primary key references public.network_orders (id) on delete cascade,
  boat_name text check (boat_name is null or char_length(boat_name) <= 80),
  embark_port text check (embark_port is null or char_length(embark_port) <= 120),
  embark_time time,
  disembark_port text check (disembark_port is null or char_length(disembark_port) <= 120),
  disembark_time time,
  crew text check (crew is null or char_length(crew) <= 120),
  fuel_policy text check (fuel_policy is null or fuel_policy in ('incluso', 'a_consumo', 'pieno_pieno')),
  fuel_note text check (fuel_note is null or char_length(fuel_note) <= 200),
  included text check (included is null or char_length(included) <= 600),
  excluded text check (excluded is null or char_length(excluded) <= 600),
  itinerary text check (itinerary is null or char_length(itinerary) <= 2000),
  requirements text check (requirements is null or char_length(requirements) <= 300),
  deposit_pct integer check (deposit_pct is null or deposit_pct between 0 and 100),
  deposit_due date,
  balance_due date,
  caution_amount numeric(12, 2) check (caution_amount is null or caution_amount >= 0),
  caution_note text check (caution_note is null or char_length(caution_note) <= 300),
  deposit_received_at timestamptz,
  caution_received_at timestamptz,
  caution_returned_at timestamptz,
  last_edit_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.network_order_charter enable row level security;
revoke all on public.network_order_charter from anon, authenticated;
grant select on public.network_order_charter to authenticated;
drop policy if exists "ncharter_select" on public.network_order_charter;
create policy "ncharter_select" on public.network_order_charter for select to authenticated
  using (exists (select 1 from public.network_orders o where o.id = order_id and (o.seller_id = (select auth.uid()) or o.buyer_id = (select auth.uid()))));

-- Dati dei profili «barche»: caparra, cauzione e carburante di solito richiesti (si propongono nella scheda)
create or replace function public.network_public_keys()
returns text[]
language sql
immutable
as $$
  select array[
    'service_type', 'auth_type', 'structure_type', 'activity_type', 'other_service',
    'vehicle_types', 'max_seats', 'vehicles_count', 'extras',
    'boat_types', 'boats_count', 'max_guests', 'cabins', 'departure_port', 'crew', 'rental_unit', 'weather',
    'deposit_pct', 'caution_amount', 'fuel_policy',
    'activity_area', 'venue', 'offer', 'group_min', 'group_max', 'duration', 'season', 'months', 'diets', 'suitable',
    'difficulty', 'min_age', 'equipment',
    'craft', 'offers', 'highlights', 'hours',
    'structure_location', 'category', 'rooms', 'seats', 'cuisine', 'group_services',
    'portfolio', 'photo_styles', 'deliverables', 'shoot_duration', 'airports', 'assist', 'pax_max', 'language_pairs',
    'years_active', 'association'
  ]::text[];
$$;

-- La scheda di un ordine (o, se non c'è ancora, le condizioni abituali del fornitore)
create or replace function public.network_charter_get(p_order uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  o public.network_orders%rowtype;
  c public.network_order_charter%rowtype;
  v_facts jsonb;
begin
  select * into o from public.network_orders where id = p_order and (seller_id = auth.uid() or buyer_id = auth.uid());
  if not found then return null; end if;
  select * into c from public.network_order_charter where order_id = p_order;
  select public.network_public_facts(n.kind_data) into v_facts from public.network_profiles n where n.user_id = o.seller_id;
  return jsonb_build_object(
    'exists', c.order_id is not null,
    'charter', case when c.order_id is null then null else to_jsonb(c) - 'order_id' end,
    'defaults', jsonb_build_object(
      'deposit_pct', v_facts ->> 'deposit_pct',
      'caution_amount', v_facts ->> 'caution_amount',
      'fuel_policy', v_facts ->> 'fuel_policy',
      'crew', v_facts ->> 'crew',
      'departure_port', v_facts ->> 'departure_port'
    ),
    'can_edit', o.status in ('richiesto', 'confermato') and o.invoice_id is null and public.network_today() <= o.service_date,
    'is_seller', o.seller_id = auth.uid()
  );
end;
$$;

-- Compila o cambia la scheda (le due parti, finché l'ordine è aperto e il servizio non è iniziato).
-- Se l'ordine era già confermato e le condizioni cambiano, torna da riconfermare all'altra parte.
create or replace function public.network_charter_set(p_order uuid, p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.network_orders%rowtype;
  old public.network_order_charter%rowtype;
  n public.network_order_charter%rowtype;
  v_uid uuid := auth.uid();
  v_had boolean;
  v_changed boolean := false;
  v_reconfirm boolean := false;
begin
  select * into o from public.network_orders where id = p_order and (seller_id = v_uid or buyer_id = v_uid) for update;
  if not found then raise exception 'Ordine non trovato.'; end if;
  if public.network_kind_of(o.seller_id) <> 'barche' then raise exception 'La scheda charter è per i servizi delle barche.'; end if;
  if o.status not in ('richiesto', 'confermato') or o.invoice_id is not null then raise exception 'Questo ordine non si può più modificare.'; end if;
  if public.network_today() > o.service_date then raise exception 'Il servizio è già iniziato: la scheda non si cambia più.'; end if;

  select * into old from public.network_order_charter where order_id = p_order;
  v_had := found;
  n := old;
  n.order_id := p_order;
  n.boat_name := nullif(left(trim(coalesce(p ->> 'boat_name', '')), 80), '');
  n.embark_port := nullif(left(trim(coalesce(p ->> 'embark_port', '')), 120), '');
  n.embark_time := nullif(p ->> 'embark_time', '')::time;
  n.disembark_port := nullif(left(trim(coalesce(p ->> 'disembark_port', '')), 120), '');
  n.disembark_time := nullif(p ->> 'disembark_time', '')::time;
  n.crew := nullif(left(trim(coalesce(p ->> 'crew', '')), 120), '');
  n.fuel_policy := nullif(p ->> 'fuel_policy', '');
  n.fuel_note := nullif(left(trim(coalesce(p ->> 'fuel_note', '')), 200), '');
  n.included := nullif(left(trim(coalesce(p ->> 'included', '')), 600), '');
  n.excluded := nullif(left(trim(coalesce(p ->> 'excluded', '')), 600), '');
  n.itinerary := nullif(left(trim(coalesce(p ->> 'itinerary', '')), 2000), '');
  n.requirements := nullif(left(trim(coalesce(p ->> 'requirements', '')), 300), '');
  n.deposit_pct := nullif(p ->> 'deposit_pct', '')::int;
  n.deposit_due := nullif(p ->> 'deposit_due', '')::date;
  n.balance_due := nullif(p ->> 'balance_due', '')::date;
  n.caution_amount := nullif(p ->> 'caution_amount', '')::numeric;
  n.caution_note := nullif(left(trim(coalesce(p ->> 'caution_note', '')), 300), '');
  n.last_edit_by := v_uid;
  n.updated_at := now();

  if v_had then
    v_changed := (n.boat_name, n.embark_port, n.embark_time, n.disembark_port, n.disembark_time, n.crew, n.fuel_policy, n.fuel_note, n.included, n.excluded,
                  n.itinerary, n.requirements, n.deposit_pct, n.deposit_due, n.balance_due, n.caution_amount, n.caution_note)
                 is distinct from
                 (old.boat_name, old.embark_port, old.embark_time, old.disembark_port, old.disembark_time, old.crew, old.fuel_policy, old.fuel_note, old.included, old.excluded,
                  old.itinerary, old.requirements, old.deposit_pct, old.deposit_due, old.balance_due, old.caution_amount, old.caution_note);
    -- i segni «ricevuta» e «restituita» non si toccano: li gestisce solo il fornitore
    update public.network_order_charter set
      boat_name = n.boat_name, embark_port = n.embark_port, embark_time = n.embark_time, disembark_port = n.disembark_port,
      disembark_time = n.disembark_time, crew = n.crew, fuel_policy = n.fuel_policy, fuel_note = n.fuel_note, included = n.included,
      excluded = n.excluded, itinerary = n.itinerary, requirements = n.requirements, deposit_pct = n.deposit_pct, deposit_due = n.deposit_due,
      balance_due = n.balance_due, caution_amount = n.caution_amount, caution_note = n.caution_note, last_edit_by = v_uid, updated_at = now()
    where order_id = p_order;
  else
    v_changed := true;
    insert into public.network_order_charter (
      order_id, boat_name, embark_port, embark_time, disembark_port, disembark_time, crew, fuel_policy, fuel_note, included, excluded,
      itinerary, requirements, deposit_pct, deposit_due, balance_due, caution_amount, caution_note, last_edit_by
    ) values (
      p_order, n.boat_name, n.embark_port, n.embark_time, n.disembark_port, n.disembark_time, n.crew, n.fuel_policy, n.fuel_note, n.included, n.excluded,
      n.itinerary, n.requirements, n.deposit_pct, n.deposit_due, n.balance_due, n.caution_amount, n.caution_note, v_uid
    );
  end if;

  if v_changed and o.status = 'confermato' then
    update public.network_orders set status = 'richiesto', confirmed_at = null, last_edit_by = v_uid, updated_at = now() where id = p_order;
    perform public.network_sync_trip_service(p_order, 'richiesto');
    v_reconfirm := true;
  elsif v_changed then
    update public.network_orders set last_edit_by = v_uid, updated_at = now() where id = p_order and status = 'richiesto';
  end if;
  return jsonb_build_object('changed', v_changed, 'reconfirm', v_reconfirm);
end;
$$;

-- Il fornitore segna caparra e cauzione (solo promemoria: i soldi non passano da Grand Route)
create or replace function public.network_charter_track(p_order uuid, p_field text, p_on boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.network_orders%rowtype;
  c public.network_order_charter%rowtype;
begin
  select * into o from public.network_orders where id = p_order and seller_id = auth.uid() for update;
  if not found or o.status <> 'confermato' then raise exception 'Lo può segnare il fornitore, su un ordine confermato.'; end if;
  select * into c from public.network_order_charter where order_id = p_order for update;
  if not found then raise exception 'Compila prima la scheda charter.'; end if;
  if p_field = 'deposit_received' then
    update public.network_order_charter set deposit_received_at = case when p_on then coalesce(deposit_received_at, now()) end where order_id = p_order;
  elsif p_field = 'caution_received' then
    if not p_on and c.caution_returned_at is not null then raise exception 'La cauzione risulta già restituita.'; end if;
    update public.network_order_charter set caution_received_at = case when p_on then coalesce(caution_received_at, now()) end where order_id = p_order;
  elsif p_field = 'caution_returned' then
    if p_on and c.caution_received_at is null then raise exception 'Segna prima di aver ricevuto la cauzione.'; end if;
    update public.network_order_charter set caution_returned_at = case when p_on then coalesce(caution_returned_at, now()) end where order_id = p_order;
  else
    raise exception 'Voce non valida.';
  end if;
  perform public.mail_order_event(p_order, case p_field
    when 'deposit_received' then case when p_on then 'Caparra segnata come ricevuta dal fornitore.' else 'Il fornitore ha tolto «caparra ricevuta».' end
    when 'caution_received' then case when p_on then 'Cauzione segnata come ricevuta dal fornitore.' else 'Il fornitore ha tolto «cauzione ricevuta».' end
    else case when p_on then 'Cauzione segnata come restituita dal fornitore.' else 'Il fornitore ha tolto «cauzione restituita».' end end);
end;
$$;

-- L'elenco degli ordini sa se il fornitore è una barca e se ha già una scheda
drop function if exists public.network_orders_list(text);
create or replace function public.network_orders_list(p_role text)
returns table (
  id uuid, role text, counterpart uuid, counterpart_name text, counterpart_kind text,
  created_by uuid, last_edit_by uuid, title text, details text, service_date date, end_date date, start_time time,
  place text, pax integer, reference text, lead_name text, quantity numeric, unit text, unit_price numeric, currency text,
  free_cancel_days integer, penalty_pct integer, status text, phase text, free_until date, decline_reason text,
  confirmed_at timestamptz, cancelled_at timestamptz, cancelled_by uuid, penalty_amount numeric,
  invoice_id uuid, invoice_status text, invoice_number text, buyer_service_id uuid, trip_id uuid, trip_title text, service_net_cost numeric,
  extras jsonb, created_at timestamptz, dietary text, weather_policy text, seller_kind text, has_charter boolean
)
language sql
security definer
set search_path = public
stable
as $$
  select o.id,
         case when o.seller_id = auth.uid() then 'seller' else 'buyer' end,
         c.id, coalesce(np.business_name, c.agency_name, c.full_name, 'Professionista'), public.network_kind_of(c.id),
         o.created_by, o.last_edit_by, o.title, o.details, o.service_date, o.end_date, o.start_time,
         o.place, o.pax, o.reference, o.lead_name, o.quantity, o.unit, o.unit_price, o.currency::text,
         o.free_cancel_days, o.penalty_pct, o.status, public.network_order_phase(o), public.network_order_free_until(o), o.decline_reason,
         o.confirmed_at, o.cancelled_at, o.cancelled_by, o.penalty_amount,
         o.invoice_id, i.status, i.number,
         case when o.buyer_id = auth.uid() then o.buyer_service_id end,
         case when o.buyer_id = auth.uid() then t.id end,
         case when o.buyer_id = auth.uid() then t.title end,
         case when o.buyer_id = auth.uid() then s.net_cost end,
         coalesce((
           select jsonb_agg(jsonb_build_object(
             'id', e.id, 'created_by', e.created_by, 'kind', e.kind, 'description', e.description, 'quantity', e.quantity,
             'unit_price', e.unit_price, 'receipt_path', e.receipt_path, 'state', public.network_extra_state(e),
             'proposed_at', e.proposed_at, 'contest_note', e.contest_note) order by e.created_at)
           from public.network_order_extras e where e.order_id = o.id
         ), '[]'::jsonb),
         o.created_at, o.dietary, o.weather_policy, public.network_kind_of(o.seller_id),
         exists (select 1 from public.network_order_charter ch where ch.order_id = o.id)
  from public.network_orders o
  join public.profiles c on c.id = case when o.seller_id = auth.uid() then o.buyer_id else o.seller_id end
  left join public.network_profiles np on np.user_id = c.id
  left join public.network_invoices i on i.id = o.invoice_id
  left join public.trip_services s on s.id = o.buyer_service_id and o.buyer_id = auth.uid()
  left join public.trips t on t.id = s.trip_id and t.owner_id = auth.uid()
  where (p_role = 'seller' and o.seller_id = auth.uid())
     or (p_role = 'buyer' and o.buyer_id = auth.uid())
     or (p_role = 'all' and (o.seller_id = auth.uid() or o.buyer_id = auth.uid()))
  order by o.service_date desc, o.created_at desc
  limit 1000;
$$;

revoke all on function public.network_charter_get(uuid) from public, anon;
revoke all on function public.network_charter_set(uuid, jsonb) from public, anon;
revoke all on function public.network_charter_track(uuid, text, boolean) from public, anon;
revoke all on function public.network_orders_list(text) from public, anon;
grant execute on function public.network_charter_get(uuid) to authenticated;
grant execute on function public.network_charter_set(uuid, jsonb) to authenticated;
grant execute on function public.network_charter_track(uuid, text, boolean) to authenticated;
grant execute on function public.network_orders_list(text) to authenticated;
