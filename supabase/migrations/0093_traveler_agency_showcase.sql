-- 0093: Vetrina delle agenzie per i viaggiatori (voce «Agenzie» nell'app) e richieste in esclusiva
--  * l'agenzia che compare nella vetrina può aggiungere città, indirizzo del punto vendita, copertina e foto; se non le
--    mette si usano copertina, foto e città della sua vetrina nella Rete (se verificata). La presentazione resta quella
--    scritta per i viaggiatori;
--  * il viaggiatore chiede un preventivo dalla vetrina anche senza aver creato un viaggio (paese, periodo, persone, budget)
--    oppure manda un suo viaggio, come prima;
--  * ESCLUSIVA: la prima agenzia può avere l'esclusiva per 7 giorni. In quei giorni il viaggiatore non può scrivere ad altre
--    agenzie per la stessa destinazione; l'esclusiva finisce prima se l'agenzia archivia la richiesta o se il viaggiatore la
--    ritira. Senza esclusiva si scrive al massimo a 3 agenzie per la stessa destinazione (60 giorni);
--  * ogni agenzia vede se la richiesta è in esclusiva oppure a quante ALTRE agenzie è stata mandata (mai quali).
-- Visibile solo ai viaggiatori (non ai clienti delle agenzie). Serve aver eseguito prima 0060 e 0075.

-- 1. Dati in più della vetrina
alter table public.profiles
  add column if not exists traveler_city text check (traveler_city is null or char_length(traveler_city) <= 80),
  add column if not exists traveler_address text check (traveler_address is null or char_length(traveler_address) <= 200),
  add column if not exists traveler_cover text check (traveler_cover is null or char_length(traveler_cover) <= 300),
  add column if not exists traveler_gallery text[] not null default '{}';
alter table public.profiles drop constraint if exists profiles_traveler_gallery_check;
alter table public.profiles add constraint profiles_traveler_gallery_check check (cardinality(traveler_gallery) <= 6);

-- 2. Le richieste: destinazione, esclusiva, ritiro
alter table public.traveler_requests
  add column if not exists country text check (country is null or country ~ '^[A-Z]{2}$'),
  add column if not exists exclusive_until timestamptz,
  add column if not exists withdrawn_at timestamptz,
  add column if not exists summary text check (summary is null or char_length(summary) <= 300);
create index if not exists traveler_requests_group_idx on public.traveler_requests (traveler_id, country, created_at desc);

-- Richieste «in corso» dello stesso viaggiatore per la stessa destinazione (stesso paese; senza paese, stesso viaggio)
create or replace function public.traveler_request_peers(p_traveler uuid, p_country text, p_trip uuid, p_exclude uuid default null)
returns table (id uuid, agency_id uuid, exclusive_until timestamptz, status text)
language sql
stable
security definer
set search_path = public
as $$
  select r.id, r.agency_id, r.exclusive_until, coalesce(l.status, 'archiviata')
  from public.traveler_requests r
  left join public.agency_leads l on l.id = r.lead_id
  where r.traveler_id = p_traveler
    and r.withdrawn_at is null
    and coalesce(l.status, 'archiviata') <> 'archiviata'
    and r.created_at > now() - interval '60 days'
    and (p_exclude is null or r.id <> p_exclude)
    and ((p_country is not null and r.country = p_country) or (p_country is null and p_trip is not null and r.trip_id = p_trip));
$$;
revoke all on function public.traveler_request_peers(uuid, text, uuid, uuid) from public, anon, authenticated;

-- 3. Vetrina: elenco e scheda (solo per i viaggiatori). L'ordine cambia ogni giorno, per essere giusti con tutte;
--    prima le specialiste del paese cercato.
drop function if exists public.traveler_agencies(text);
create or replace function public.traveler_agencies(p_country text default null)
returns table (
  id uuid, agency_name text, logo_url text, logo_path text, brand_color text, blurb text, countries text[],
  city text, address text, cover text, gallery text[]
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.agency_name, p.logo_url, n.logo_path, p.brand_color, p.traveler_blurb, p.traveler_countries,
         coalesce(nullif(trim(p.traveler_city), ''), n.city),
         nullif(trim(p.traveler_address), ''),
         coalesce(nullif(p.traveler_cover, ''), n.cover_path),
         case when cardinality(p.traveler_gallery) > 0 then p.traveler_gallery else coalesce(n.gallery, '{}') end
  from public.profiles p
  left join public.network_profiles n on n.user_id = p.id and n.status = 'verificato'
  where p.traveler_listing
    and p.is_professional
    and p.suspended_at is null
    and coalesce(p.agency_name, '') <> ''
    and exists (select 1 from public.profiles me where me.id = auth.uid() and me.is_traveler)
  order by (p_country is not null and p_country = any(p.traveler_countries)) desc,
           md5(p.id::text || current_date::text)
  limit 200;
$$;
revoke all on function public.traveler_agencies(text) from public, anon;
grant execute on function public.traveler_agencies(text) to authenticated;

-- 4. Le richieste del viaggiatore, con esclusiva e ritiro
drop function if exists public.my_traveler_requests();
create or replace function public.my_traveler_requests()
returns table (
  id uuid, trip_id uuid, agency_id uuid, agency_name text, status text, created_at timestamptz,
  exclusive_until timestamptz, country text, summary text
)
language sql
stable
security definer
set search_path = public
as $$
  select r.id, r.trip_id, r.agency_id, a.agency_name,
         case when r.withdrawn_at is not null then 'ritirata' else coalesce(l.status, 'archiviata') end,
         r.created_at, r.exclusive_until, r.country, r.summary
  from public.traveler_requests r
  join public.profiles a on a.id = r.agency_id
  left join public.agency_leads l on l.id = r.lead_id
  where r.traveler_id = auth.uid()
  order by r.created_at desc
  limit 50;
$$;
revoke all on function public.my_traveler_requests() from public, anon;
grant execute on function public.my_traveler_requests() to authenticated;

-- 5. Invio: con un viaggio (copia dell'itinerario all'agenzia) o senza (paese, periodo, persone, budget)
create or replace function public.submit_agency_request(
  p_agency_id uuid,
  p_trip_id uuid,
  p_country text,
  p_period text,
  p_people integer,
  p_budget text,
  p_message text,
  p_contact text,
  p_exclusive boolean
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
  v_trip public.trips%rowtype;
  v_country text := nullif(upper(trim(coalesce(p_country, ''))), '');
  v_new_trip uuid;
  v_new_day uuid;
  v_day record;
  v_lead uuid;
  v_peers integer;
  v_excl record;
  v_summary text;
  v_text text;
begin
  if v_uid is null then raise exception 'Sessione scaduta: accedi di nuovo.'; end if;
  select coalesce(nullif(trim(full_name), ''), 'Viaggiatore') into v_name from public.profiles where id = v_uid and is_traveler;
  if v_name is null then raise exception 'Solo i viaggiatori possono scrivere alle agenzie della vetrina.'; end if;
  if char_length(trim(coalesce(p_contact, ''))) < 3 then raise exception 'Scrivi un contatto (email o telefono) per farti rispondere.'; end if;
  if v_country is not null and v_country !~ '^[A-Z]{2}$' then raise exception 'Destinazione non valida.'; end if;
  if not exists (select 1 from public.profiles where id = p_agency_id and traveler_listing and is_professional and suspended_at is null) then
    raise exception 'Questa agenzia non è disponibile.';
  end if;

  if p_trip_id is not null then
    select * into v_trip from public.trips where id = p_trip_id and owner_id = v_uid;
    if not found then raise exception 'Viaggio non trovato.'; end if;
    v_summary := left(v_trip.title || coalesce(' · ' || nullif(v_trip.destination, ''), ''), 300);
  else
    if v_country is null then raise exception 'Scegli il paese in cui vuoi andare.'; end if;
    if char_length(trim(coalesce(p_period, ''))) < 3 then raise exception 'Scrivi quando vorresti partire (anche indicativo).'; end if;
    if p_people is null or p_people < 1 or p_people > 60 then raise exception 'Indica quante persone viaggiano.'; end if;
    if char_length(trim(coalesce(p_budget, ''))) < 2 then raise exception 'Indica un budget indicativo: aiuta l''agenzia a proporti il viaggio giusto.'; end if;
    v_summary := left(trim(p_period) || ' · ' || p_people || case when p_people = 1 then ' persona' else ' persone' end || ' · budget ' || trim(p_budget), 300);
  end if;

  -- stessa agenzia, stessa destinazione: si aspetta la risposta
  if exists (select 1 from public.traveler_request_peers(v_uid, v_country, p_trip_id) x where x.agency_id = p_agency_id) then
    raise exception 'Hai già scritto a questa agenzia per questa destinazione: aspetta la sua risposta.';
  end if;
  -- un'esclusiva ancora valida blocca le altre agenzie
  select x.exclusive_until, a.agency_name into v_excl
  from public.traveler_request_peers(v_uid, v_country, p_trip_id) x
  join public.profiles a on a.id = x.agency_id
  where x.exclusive_until > now()
  order by x.exclusive_until desc limit 1;
  if found then
    raise exception 'Hai dato l''esclusiva a «%» fino al %. Per scrivere ad altre agenzie aspetta quel giorno, oppure ritira la richiesta.',
      v_excl.agency_name, to_char(v_excl.exclusive_until at time zone 'Europe/Rome', 'DD/MM');
  end if;
  select count(*) into v_peers from public.traveler_request_peers(v_uid, v_country, p_trip_id);
  if coalesce(p_exclusive, false) and v_peers > 0 then
    raise exception 'L''esclusiva si dà alla prima agenzia a cui scrivi per questa destinazione: qui hai già scritto ad altre.';
  end if;
  if v_peers >= 3 then
    raise exception 'Per questa destinazione hai già scritto a 3 agenzie: aspetta le loro risposte, oppure ritira una richiesta.';
  end if;
  if (select count(*) from public.traveler_requests where traveler_id = v_uid and created_at > now() - interval '1 day') >= 5 then
    raise exception 'Hai mandato molte richieste oggi. Riprova domani.';
  end if;

  -- con un viaggio: copia dell'itinerario (senza foto, documenti, spese e valigia) intestata all'agenzia
  if p_trip_id is not null then
    insert into public.trips (owner_id, title, destination, start_date, end_date, public_slug)
    values (p_agency_id, left('Viaggiatore: ' || v_trip.title, 200), v_trip.destination, v_trip.start_date, v_trip.end_date,
            substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
    returning id into v_new_trip;
    for v_day in select * from public.trip_days where trip_id = p_trip_id order by day_order loop
      insert into public.trip_days (trip_id, day_date, day_order, title, notes)
      values (v_new_trip, v_day.day_date, v_day.day_order, v_day.title, v_day.notes)
      returning id into v_new_day;
      insert into public.activities (trip_day_id, start_time, title, description, location, activity_type, details, activity_order)
      select v_new_day, a.start_time, a.title, a.description, a.location, a.activity_type, a.details, a.activity_order
      from public.activities a where a.trip_day_id = v_day.id;
    end loop;
    v_text := 'Ha preparato un viaggio e vorrebbe che lo organizzaste voi: «' || v_trip.title || '». ';
  else
    v_text := 'Cerca un''agenzia per un viaggio (' || v_summary || '). ';
  end if;

  insert into public.agency_leads (owner_id, name, contact, message, source, trip_id, traveler_id)
  values (p_agency_id, left(v_name, 120), left(trim(p_contact), 160),
          left(v_text || coalesce(nullif(trim(p_message), ''), ''), 1000), 'privato', v_new_trip, v_uid)
  returning id into v_lead;

  insert into public.traveler_requests (traveler_id, trip_id, agency_id, lead_id, country, exclusive_until, summary)
  values (v_uid, p_trip_id, p_agency_id, v_lead, v_country,
          case when coalesce(p_exclusive, false) then now() + interval '7 days' end, v_summary);
  return v_lead;
end;
$$;
revoke all on function public.submit_agency_request(uuid, uuid, text, text, integer, text, text, text, boolean) from public, anon;
grant execute on function public.submit_agency_request(uuid, uuid, text, text, integer, text, text, text, boolean) to authenticated;

-- la vecchia funzione (solo con un viaggio) passa dalle stesse regole
create or replace function public.submit_traveler_request(p_trip_id uuid, p_agency_id uuid, p_message text, p_contact text)
returns uuid
language sql
security definer
set search_path = public
as $$
  select public.submit_agency_request(p_agency_id, p_trip_id, null, null, null, null, p_message, p_contact, false);
$$;
revoke all on function public.submit_traveler_request(uuid, uuid, text, text) from public, anon;
grant execute on function public.submit_traveler_request(uuid, uuid, text, text) to authenticated;

-- 6. Il viaggiatore ritira una richiesta: l'agenzia non la vede più e l'esclusiva finisce
create or replace function public.withdraw_traveler_request(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lead uuid;
begin
  update public.traveler_requests set withdrawn_at = now(), exclusive_until = null
  where id = p_id and traveler_id = auth.uid() and withdrawn_at is null
  returning lead_id into v_lead;
  if not found then raise exception 'Richiesta non trovata.'; end if;
  update public.agency_leads set status = 'archiviata' where id = v_lead and status in ('nuova', 'contattata');
end;
$$;
revoke all on function public.withdraw_traveler_request(uuid) from public, anon;
grant execute on function public.withdraw_traveler_request(uuid) to authenticated;

-- 7. Per l'agenzia: la richiesta è in esclusiva? A quante ALTRE agenzie è stata mandata? (mai quali)
create or replace function public.agency_request_competition(p_leads uuid[])
returns table (lead_id uuid, exclusive_until timestamptz, others integer)
language sql
stable
security definer
set search_path = public
as $$
  select r.lead_id,
         case when r.exclusive_until > now() then r.exclusive_until end,
         (select count(*)::int from public.traveler_request_peers(r.traveler_id, r.country, r.trip_id, r.id))
  from public.traveler_requests r
  join public.agency_leads l on l.id = r.lead_id
  where r.lead_id = any(p_leads)
    and r.withdrawn_at is null
    and l.owner_id = public.my_company();
$$;
revoke all on function public.agency_request_competition(uuid[]) from public, anon;
grant execute on function public.agency_request_competition(uuid[]) to authenticated;

-- 8. Avviso sul telefono all'agenzia (titolare e colleghi) appena il viaggiatore manda la richiesta
create or replace function public.traveler_request_push_targets(p_lead uuid)
returns table (endpoint text, p256dh text, auth_key text)
language sql
stable
security definer
set search_path = public
as $$
  select ps.endpoint, ps.p256dh, ps.auth
  from public.agency_leads l
  join public.profiles p on p.id = l.owner_id
       or p.id in (select m.user_id from public.team_members m where m.company_id = l.owner_id)
  join public.push_subscriptions ps on ps.profile_id = p.id
  where l.id = p_lead
    and l.traveler_id = auth.uid()
    and l.created_at > now() - interval '10 minutes';
$$;
revoke all on function public.traveler_request_push_targets(uuid) from public, anon;
grant execute on function public.traveler_request_push_targets(uuid) to authenticated;
