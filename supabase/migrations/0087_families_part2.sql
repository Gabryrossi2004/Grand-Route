-- 0087: famiglie di fornitori, parte 2 — allergie e intolleranze, maltempo, mesi di lavoro, prezzo a persona o a gruppo
-- Serve aver eseguito prima 0084 (famiglie) e 0082 (strumenti del fornitore).
--  * l'ordine ha due campi nuovi: «dietary» (allergie, intolleranze e diete dei partecipanti) e «weather_policy»
--    (cosa si fa in caso di maltempo). Le allergie si possono aggiornare senza una nuova conferma (ma l'altra parte ne
--    viene avvisata dal sito); le condizioni di maltempo sono parte dell'accordo e, se cambiano, vanno riconfermate;
--  * il fornitore può mandare l'avviso «maltempo» già il giorno prima del servizio;
--  * «months» (mesi in cui lavora) è tra i dati visibili nella scheda; l'elenco dei partner per gli ordini li porta con sé.

alter table public.network_orders add column if not exists dietary text check (dietary is null or char_length(dietary) <= 600);
alter table public.network_orders add column if not exists weather_policy text check (weather_policy is null or char_length(weather_policy) <= 200);

alter table public.network_order_alerts drop constraint if exists network_order_alerts_kind_check;
alter table public.network_order_alerts
  add constraint network_order_alerts_kind_check
  check (kind in ('arrivato', 'ritardo', 'non_si_trova', 'problema_mezzo', 'problema', 'maltempo', 'altro'));

-- Dati visibili nella scheda: si aggiungono i mesi di lavoro
create or replace function public.network_public_keys()
returns text[]
language sql
immutable
as $$
  select array[
    'service_type', 'auth_type', 'structure_type', 'activity_type', 'other_service',
    'vehicle_types', 'max_seats', 'vehicles_count', 'extras',
    'boat_types', 'boats_count', 'max_guests', 'cabins', 'departure_port', 'crew', 'rental_unit', 'weather',
    'activity_area', 'venue', 'offer', 'group_min', 'group_max', 'duration', 'season', 'months', 'diets', 'suitable',
    'difficulty', 'min_age', 'equipment',
    'craft', 'offers', 'highlights', 'hours',
    'structure_location', 'category', 'rooms', 'seats', 'cuisine', 'group_services',
    'portfolio', 'photo_styles', 'deliverables', 'shoot_duration', 'airports', 'assist', 'pax_max', 'language_pairs',
    'years_active', 'association'
  ]::text[];
$$;

create or replace function public.network_order_create(p jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_role text := p ->> 'role';                    -- 'buyer' (ordino io) o 'seller' (registro un lavoro che svolgo io)
  v_other uuid := nullif(p ->> 'counterpart', '')::uuid;
  v_seller uuid;
  v_buyer uuid;
  v_service uuid := nullif(p ->> 'buyer_service_id', '')::uuid;
  v_terms public.network_billing_settings%rowtype;
  v_id uuid;
begin
  if v_uid is null or not public.network_has_access(v_uid) then raise exception 'Serve un accesso attivo alla Rete.'; end if;
  if v_role not in ('buyer', 'seller') or v_other is null or v_other = v_uid then raise exception 'Dati non validi.'; end if;
  if not public.network_are_partners(v_uid, v_other) then
    raise exception 'Puoi creare ordini solo con i tuoi partner: proponi prima una collaborazione.';
  end if;
  if (select count(*) from public.network_orders where created_by = v_uid and created_at > now() - interval '1 day') >= 300 then
    raise exception 'Troppi ordini creati oggi: riprova domani.';
  end if;
  v_seller := case when v_role = 'seller' then v_uid else v_other end;
  v_buyer := case when v_role = 'buyer' then v_uid else v_other end;
  if v_service is not null and (v_role <> 'buyer' or not exists (
    select 1 from public.trip_services s join public.trips t on t.id = s.trip_id where s.id = v_service and t.owner_id = v_uid)) then
    v_service := null;
  end if;
  select * into v_terms from public.network_billing_settings where user_id = v_seller;

  insert into public.network_orders (
    seller_id, buyer_id, created_by, last_edit_by, buyer_service_id, title, details, service_date, end_date, start_time,
    place, pax, reference, lead_name, quantity, unit, unit_price, currency, free_cancel_days, penalty_pct, dietary, weather_policy
  ) values (
    v_seller, v_buyer, v_uid, v_uid, v_service,
    trim(p ->> 'title'), nullif(trim(coalesce(p ->> 'details', '')), ''),
    (p ->> 'service_date')::date, nullif(p ->> 'end_date', '')::date, nullif(p ->> 'start_time', '')::time,
    nullif(trim(coalesce(p ->> 'place', '')), ''), nullif(p ->> 'pax', '')::int,
    nullif(trim(coalesce(p ->> 'reference', '')), ''), nullif(trim(coalesce(p ->> 'lead_name', '')), ''),
    coalesce(nullif(p ->> 'quantity', '')::numeric, 1), coalesce(nullif(trim(coalesce(p ->> 'unit', '')), ''), 'servizio'),
    (p ->> 'unit_price')::numeric, upper(coalesce(nullif(p ->> 'currency', ''), 'EUR')),
    coalesce(nullif(p ->> 'free_cancel_days', '')::int, v_terms.free_cancel_days, 2),
    coalesce(nullif(p ->> 'penalty_pct', '')::int, v_terms.penalty_pct, 100),
    nullif(left(trim(coalesce(p ->> 'dietary', '')), 600), ''), nullif(left(trim(coalesce(p ->> 'weather_policy', '')), 200), '')
  ) returning id into v_id;

  if v_service is not null then perform public.network_sync_trip_service(v_id, 'richiesto'); end if;

  -- I profili di prova non possono rispondere: confermano da soli
  if exists (select 1 from public.profiles where id = v_other and email like '%@demo.grandroute.invalid') then
    update public.network_orders set status = 'confermato', confirmed_at = now() where id = v_id;
    if v_service is not null then perform public.network_sync_trip_service(v_id, 'confermato'); end if;
  end if;
  return v_id;
end;
$$;

create or replace function public.network_order_update(p_id uuid, p jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.network_orders%rowtype;
  n public.network_orders%rowtype;
  v_uid uuid := auth.uid();
begin
  select * into o from public.network_orders where id = p_id and (seller_id = v_uid or buyer_id = v_uid) for update;
  if not found then raise exception 'Ordine non trovato.'; end if;
  if o.status not in ('richiesto', 'confermato') or o.invoice_id is not null then raise exception 'Questo ordine non si può più modificare.'; end if;
  if public.network_today() > o.service_date then
    raise exception 'Il servizio è già iniziato: per cambiare il prezzo aggiungi una variazione.';
  end if;
  n := o;
  n.title := trim(p ->> 'title');
  n.details := nullif(trim(coalesce(p ->> 'details', '')), '');
  n.service_date := (p ->> 'service_date')::date;
  n.end_date := nullif(p ->> 'end_date', '')::date;
  n.start_time := nullif(p ->> 'start_time', '')::time;
  n.place := nullif(trim(coalesce(p ->> 'place', '')), '');
  n.pax := nullif(p ->> 'pax', '')::int;
  n.reference := nullif(trim(coalesce(p ->> 'reference', '')), '');
  n.lead_name := nullif(trim(coalesce(p ->> 'lead_name', '')), '');
  n.quantity := coalesce(nullif(p ->> 'quantity', '')::numeric, 1);
  n.unit := coalesce(nullif(trim(coalesce(p ->> 'unit', '')), ''), 'servizio');
  n.unit_price := (p ->> 'unit_price')::numeric;
  n.currency := upper(coalesce(nullif(p ->> 'currency', ''), o.currency));
  n.free_cancel_days := coalesce(nullif(p ->> 'free_cancel_days', '')::int, o.free_cancel_days);
  n.penalty_pct := coalesce(nullif(p ->> 'penalty_pct', '')::int, o.penalty_pct);
  n.dietary := nullif(left(trim(coalesce(p ->> 'dietary', '')), 600), '');
  n.weather_policy := nullif(left(trim(coalesce(p ->> 'weather_policy', '')), 200), '');

  if (n.title, n.service_date, n.end_date, n.start_time, n.place, n.pax, n.quantity, n.unit, n.unit_price, n.currency, n.free_cancel_days, n.penalty_pct, n.weather_policy)
     is distinct from
     (o.title, o.service_date, o.end_date, o.start_time, o.place, o.pax, o.quantity, o.unit, o.unit_price, o.currency, o.free_cancel_days, o.penalty_pct, o.weather_policy) then
    update public.network_orders set
      title = n.title, details = n.details, service_date = n.service_date, end_date = n.end_date, start_time = n.start_time,
      place = n.place, pax = n.pax, reference = n.reference, lead_name = n.lead_name, quantity = n.quantity, unit = n.unit,
      unit_price = n.unit_price, currency = n.currency, free_cancel_days = n.free_cancel_days, penalty_pct = n.penalty_pct, dietary = n.dietary, weather_policy = n.weather_policy,
      status = 'richiesto', confirmed_at = null, last_edit_by = v_uid, updated_at = now()
    where id = p_id;
    perform public.network_sync_trip_service(p_id, 'richiesto');
  else
    -- solo note, riferimento o nome: nessuna nuova conferma
    update public.network_orders set details = n.details, reference = n.reference, lead_name = n.lead_name, dietary = n.dietary, updated_at = now() where id = p_id;
  end if;
end;
$$;

drop function if exists public.network_orders_list(text);
create or replace function public.network_orders_list(p_role text)
returns table (
  id uuid, role text, counterpart uuid, counterpart_name text, counterpart_kind text,
  created_by uuid, last_edit_by uuid, title text, details text, service_date date, end_date date, start_time time,
  place text, pax integer, reference text, lead_name text, quantity numeric, unit text, unit_price numeric, currency text,
  free_cancel_days integer, penalty_pct integer, status text, phase text, free_until date, decline_reason text,
  confirmed_at timestamptz, cancelled_at timestamptz, cancelled_by uuid, penalty_amount numeric,
  invoice_id uuid, invoice_status text, invoice_number text, buyer_service_id uuid, trip_id uuid, trip_title text, service_net_cost numeric,
  extras jsonb, created_at timestamptz, dietary text, weather_policy text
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
         o.created_at, o.dietary, o.weather_policy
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

drop function if exists public.network_order_partners();
create or replace function public.network_order_partners()
returns table (user_id uuid, name text, kind text, free_cancel_days integer, penalty_pct integer, facts jsonb)
language sql
security definer
set search_path = public
stable
as $$
  select o.id, coalesce(np.business_name, o.agency_name, o.full_name, 'Professionista'), public.network_kind_of(o.id),
         coalesce(b.free_cancel_days, 2), coalesce(b.penalty_pct, 100), public.network_public_facts(np.kind_data)
  from public.network_collaborations c
  join public.profiles o on o.id = case when c.from_user = auth.uid() then c.to_user else c.from_user end
  left join public.network_profiles np on np.user_id = o.id
  left join public.network_billing_settings b on b.user_id = o.id
  where c.status = 'accettata' and (c.from_user = auth.uid() or c.to_user = auth.uid())
  order by 2;
$$;

drop function if exists public.network_agenda(date, date);
create or replace function public.network_agenda(p_from date, p_to date)
returns table (
  id uuid, role text, counterpart_name text, counterpart_kind text, counterpart_phone text,
  last_edit_by uuid, title text, details text, service_date date, end_date date, start_time time,
  place text, pax integer, reference text, lead_name text, status text, phase text,
  amount numeric, currency text, thread_id uuid, reconfirmed boolean, done boolean, dietary text, weather_policy text
)
language sql
security definer
set search_path = public
stable
as $$
  select o.id,
         case when o.seller_id = auth.uid() then 'seller' else 'buyer' end,
         coalesce(np.business_name, c.agency_name, c.full_name, 'Professionista'),
         public.network_kind_of(c.id),
         nullif(coalesce(np.phone, ''), ''),
         o.last_edit_by, o.title, o.details, o.service_date, o.end_date, o.start_time,
         o.place, o.pax, o.reference, o.lead_name, o.status, public.network_order_phase(o),
         o.quantity * o.unit_price
           + coalesce((select sum(e.quantity * e.unit_price) from public.network_order_extras e
                       where e.order_id = o.id and public.network_extra_state(e) = 'accettata'), 0),
         o.currency::text,
         (select t.id from public.mail_threads t where t.order_id = o.id),
         public.network_order_reconfirmed(o),
         o.done_at is not null, o.dietary, o.weather_policy
  from public.network_orders o
  join public.profiles c on c.id = case when o.seller_id = auth.uid() then o.buyer_id else o.seller_id end
  left join public.network_profiles np on np.user_id = c.id
  where (o.seller_id = auth.uid() or o.buyer_id = auth.uid())
    and p_to - p_from <= 62
    and o.service_date <= p_to
    and coalesce(o.end_date, o.service_date) >= p_from
    and o.status in ('richiesto', 'confermato')
  order by o.service_date, o.start_time nulls last, o.created_at
  limit 500;
$$;

drop function if exists public.network_calendar_feed(text);
create or replace function public.network_calendar_feed(p_token text)
returns table (
  id uuid, role text, status text, title text, details text, service_date date, end_date date, start_time time,
  place text, pax integer, reference text, lead_name text, counterpart_name text, counterpart_phone text, updated_at timestamptz, dietary text, weather_policy text
)
language sql
security definer
set search_path = public
stable
as $$
  select o.id,
         case when o.seller_id = t.user_id then 'seller' else 'buyer' end,
         o.status, o.title, o.details, o.service_date, o.end_date, o.start_time,
         o.place, o.pax, o.reference, o.lead_name,
         coalesce(np.business_name, c.agency_name, c.full_name, 'Professionista'),
         nullif(coalesce(np.phone, ''), ''),
         o.updated_at, o.dietary, o.weather_policy
  from public.network_calendar_tokens t
  join public.network_orders o on o.seller_id = t.user_id or o.buyer_id = t.user_id
  join public.profiles c on c.id = case when o.seller_id = t.user_id then o.buyer_id else o.seller_id end
  left join public.network_profiles np on np.user_id = c.id
  where t.token = p_token
    and char_length(coalesce(p_token, '')) >= 48
    and o.service_date >= public.network_today() - 30
    and o.service_date <= public.network_today() + 400
  order by o.service_date, o.start_time nulls last
  limit 1500;
$$;

create or replace function public.network_order_alert(p_order uuid, p_kind text, p_minutes integer, p_note text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.network_orders%rowtype;
  v_note text := nullif(left(trim(coalesce(p_note, '')), 300), '');
  v_text text;
begin
  select * into o from public.network_orders where id = p_order and seller_id = auth.uid();
  if not found or o.status <> 'confermato' or o.invoice_id is not null then raise exception 'Questo servizio non si può avvisare.'; end if;
  -- l'avviso di maltempo si può mandare già il giorno prima (serve per decidere se rimandare)
  if public.network_today() < (case when p_kind = 'maltempo' then o.service_date - 1 else o.service_date end)
     or public.network_today() > coalesce(o.end_date, o.service_date) then
    raise exception 'Gli avvisi si mandano nel giorno del servizio (quello di maltempo anche il giorno prima).';
  end if;
  if p_kind not in ('arrivato', 'ritardo', 'non_si_trova', 'problema_mezzo', 'problema', 'maltempo', 'altro') then raise exception 'Avviso non valido.'; end if;
  if p_kind = 'ritardo' and (p_minutes is null or p_minutes < 1 or p_minutes > 600) then raise exception 'Scrivi di quanti minuti sei in ritardo.'; end if;
  if p_kind in ('altro') and v_note is null then raise exception 'Scrivi cosa vuoi comunicare.'; end if;
  if (select count(*) from public.network_order_alerts where order_id = p_order) >= 15 then raise exception 'Hai già mandato molti avvisi per questo servizio: scrivi un messaggio.'; end if;

  insert into public.network_order_alerts (order_id, sender_id, kind, minutes, note)
  values (p_order, auth.uid(), p_kind, case when p_kind = 'ritardo' then p_minutes end, v_note);

  v_text := case p_kind
    when 'arrivato' then 'Avviso dal fornitore: sono sul posto.'
    when 'ritardo' then 'Avviso dal fornitore: sono in ritardo di ' || p_minutes || ' minuti.'
    when 'non_si_trova' then 'Avviso dal fornitore: non trovo il cliente al punto d''incontro.'
    when 'problema_mezzo' then 'Avviso dal fornitore: ho un problema con il mezzo.'
    when 'problema' then 'Avviso dal fornitore: c''è un problema con il servizio.'
    when 'maltempo' then 'Avviso dal fornitore: maltempo, propongo di rimandare il servizio o di cambiare programma.'
    else 'Avviso dal fornitore.' end;
  if v_note is not null then v_text := v_text || ' «' || v_note || '»'; end if;
  perform public.mail_order_event(p_order, v_text);
  return v_text;
end;
$$;

-- Permessi (come prima)
revoke all on function public.network_order_create(jsonb) from public, anon;
revoke all on function public.network_order_update(uuid, jsonb) from public, anon;
revoke all on function public.network_orders_list(text) from public, anon;
revoke all on function public.network_order_partners() from public, anon;
revoke all on function public.network_agenda(date, date) from public, anon;
revoke all on function public.network_calendar_feed(text) from public;
revoke all on function public.network_order_alert(uuid, text, integer, text) from public, anon;
grant execute on function public.network_order_create(jsonb) to authenticated;
grant execute on function public.network_order_update(uuid, jsonb) to authenticated;
grant execute on function public.network_orders_list(text) to authenticated;
grant execute on function public.network_order_partners() to authenticated;
grant execute on function public.network_agenda(date, date) to authenticated;
grant execute on function public.network_calendar_feed(text) to anon, authenticated;
grant execute on function public.network_order_alert(uuid, text, integer, text) to authenticated;
