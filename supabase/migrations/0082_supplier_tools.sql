-- 0082: strumenti per i fornitori (guide, autisti, strutture, esperienze)
--  1. calendario sul telefono: indirizzo segreto che il calendario di Google/Apple/Outlook legge e aggiorna da solo
--  2. «Servizio svolto»: il fornitore lo segna lui (prima si impostava da solo il giorno dopo)
--  3. avvisi rapidi dal posto («sono in ritardo», «non trovo il cliente»…) all'agenzia
-- (il «foglio del giorno» usa i dati dell'agenda: nessuna tabella nuova)

-- ============================================================
-- 1. Calendario sul telefono
-- ============================================================
create table if not exists public.network_calendar_tokens (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  token text not null unique check (char_length(token) >= 48),
  created_at timestamptz not null default now()
);
alter table public.network_calendar_tokens enable row level security;
revoke all on public.network_calendar_tokens from anon, authenticated;

-- Il mio indirizzo del calendario (lo crea la prima volta; con p_rotate = true ne crea uno nuovo e il vecchio smette di funzionare)
create or replace function public.network_calendar_token(p_rotate boolean default false)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_token text;
begin
  if auth.uid() is null then raise exception 'Accedi per continuare.'; end if;
  if p_rotate then
    delete from public.network_calendar_tokens where user_id = auth.uid();
  end if;
  select token into v_token from public.network_calendar_tokens where user_id = auth.uid();
  if v_token is null then
    -- 64 caratteri casuali (due codici casuali del database, senza trattini)
    v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    insert into public.network_calendar_tokens (user_id, token) values (auth.uid(), v_token);
  end if;
  return v_token;
end;
$$;

-- I servizi per il calendario: li chiede il sito con l'indirizzo segreto (senza accesso utente).
-- Gli annullati e rifiutati degli ultimi 30 giorni restano come «annullati», così il calendario li toglie da solo.
create or replace function public.network_calendar_feed(p_token text)
returns table (
  id uuid, role text, status text, title text, details text, service_date date, end_date date, start_time time,
  place text, pax integer, reference text, lead_name text, counterpart_name text, counterpart_phone text, updated_at timestamptz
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
         o.updated_at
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

-- ============================================================
-- 2. «Servizio svolto» segnato dal fornitore
-- ============================================================
alter table public.network_orders add column if not exists done_at timestamptz;

-- Fase di un ordine: un servizio segnato come svolto dal fornitore vale come svolto (e si può fatturare)
create or replace function public.network_order_phase(o public.network_orders)
returns text
language sql
stable
as $$
  select case
    when o.invoice_id is not null then 'fatturato'
    when o.status = 'rifiutato' then 'rifiutato'
    when o.status = 'annullato' then case when coalesce(o.penalty_amount, 0) > 0 then 'penale' else 'annullato' end
    when o.status = 'confermato' and o.done_at is not null then 'svolto'
    when coalesce(o.end_date, o.service_date) < public.network_today() then 'svolto'
    when o.status = 'confermato' then 'confermato'
    else 'da_confermare'
  end;
$$;

-- Un servizio già segnato come svolto non si può più annullare
create or replace function public.network_order_cancel(p_id uuid)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.network_orders%rowtype;
  v_penalty numeric(12, 2) := 0;
begin
  select * into o from public.network_orders where id = p_id and (seller_id = auth.uid() or buyer_id = auth.uid()) for update;
  if not found or o.status not in ('richiesto', 'confermato') or o.invoice_id is not null then raise exception 'Ordine non trovato o già chiuso.'; end if;
  if public.network_today() > o.service_date or o.done_at is not null then raise exception 'Il servizio è già passato: non si può più annullare.'; end if;
  if auth.uid() = o.buyer_id and o.status = 'confermato' and public.network_today() > public.network_order_free_until(o) then
    v_penalty := round(o.quantity * o.unit_price * o.penalty_pct / 100.0, 2);
  end if;
  update public.network_orders set status = 'annullato', cancelled_at = now(), cancelled_by = auth.uid(),
    penalty_amount = nullif(v_penalty, 0), updated_at = now() where id = p_id;
  perform public.network_sync_trip_service(p_id, 'cancellato');
  return v_penalty;
end;
$$;

-- Lo segna il fornitore, dal giorno del servizio (per i servizi di più giorni, dall'ultimo giorno).
-- p_done = false: lo toglie (solo finché non è in fattura).
create or replace function public.network_order_set_done(p_id uuid, p_done boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.network_orders%rowtype;
begin
  select * into o from public.network_orders where id = p_id and seller_id = auth.uid() for update;
  if not found or o.status <> 'confermato' or o.invoice_id is not null then
    raise exception 'Questo servizio non si può segnare come svolto.';
  end if;
  if p_done then
    if coalesce(o.end_date, o.service_date) > public.network_today() then
      raise exception 'Potrai segnarlo come svolto dal giorno del servizio.';
    end if;
    update public.network_orders set done_at = coalesce(done_at, now()), updated_at = now() where id = p_id;
    perform public.mail_order_event(p_id, 'Servizio svolto: lo ha confermato il fornitore.');
  else
    update public.network_orders set done_at = null, updated_at = now() where id = p_id;
    perform public.mail_order_event(p_id, 'Servizio svolto: il fornitore ha tolto la conferma.');
  end if;
end;
$$;

-- ============================================================
-- 3. Avvisi rapidi dal posto
-- ============================================================
create table if not exists public.network_order_alerts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.network_orders (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('arrivato', 'ritardo', 'non_si_trova', 'problema_mezzo', 'problema', 'altro')),
  minutes integer check (minutes is null or minutes between 1 and 600),
  note text check (note is null or char_length(note) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists network_order_alerts_order_idx on public.network_order_alerts (order_id, created_at desc);
alter table public.network_order_alerts enable row level security;
revoke all on public.network_order_alerts from anon;
grant select on public.network_order_alerts to authenticated;
drop policy if exists "noalerts_select" on public.network_order_alerts;
create policy "noalerts_select" on public.network_order_alerts for select to authenticated
  using (exists (select 1 from public.network_orders o where o.id = order_id and (o.seller_id = auth.uid() or o.buyer_id = auth.uid())));

-- Il fornitore avvisa l'agenzia dal posto. Si può nel giorno del servizio; massimo 15 avvisi per servizio.
-- Restituisce il testo che finisce nella conversazione dell'ordine.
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
  if public.network_today() < o.service_date or public.network_today() > coalesce(o.end_date, o.service_date) then
    raise exception 'Gli avvisi si mandano nel giorno del servizio.';
  end if;
  if p_kind not in ('arrivato', 'ritardo', 'non_si_trova', 'problema_mezzo', 'problema', 'altro') then raise exception 'Avviso non valido.'; end if;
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
    else 'Avviso dal fornitore.' end;
  if v_note is not null then v_text := v_text || ' «' || v_note || '»'; end if;
  perform public.mail_order_event(p_order, v_text);
  return v_text;
end;
$$;

-- ============================================================
-- 4. L'agenda dice anche se il servizio è stato segnato come svolto
-- ============================================================
drop function if exists public.network_agenda(date, date);
create or replace function public.network_agenda(p_from date, p_to date)
returns table (
  id uuid, role text, counterpart_name text, counterpart_kind text, counterpart_phone text,
  last_edit_by uuid, title text, details text, service_date date, end_date date, start_time time,
  place text, pax integer, reference text, lead_name text, status text, phase text,
  amount numeric, currency text, thread_id uuid, reconfirmed boolean, done boolean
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
         o.done_at is not null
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

-- ============================================================
-- 5. Permessi
-- ============================================================
revoke all on function public.network_calendar_token(boolean) from public, anon;
revoke all on function public.network_calendar_feed(text) from public;
revoke all on function public.network_order_set_done(uuid, boolean) from public, anon;
revoke all on function public.network_order_alert(uuid, text, integer, text) from public, anon;
revoke all on function public.network_agenda(date, date) from public, anon;
grant execute on function public.network_calendar_token(boolean) to authenticated;
-- il calendario del telefono non ha un accesso utente: lo protegge l'indirizzo segreto
grant execute on function public.network_calendar_feed(text) to anon, authenticated;
grant execute on function public.network_order_set_done(uuid, boolean) to authenticated;
grant execute on function public.network_order_alert(uuid, text, integer, text) to authenticated;
grant execute on function public.network_agenda(date, date) to authenticated;
