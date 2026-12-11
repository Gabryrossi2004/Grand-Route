-- 0096 — Itinerari più veloci: regole del database su giorni, attività e foto senza «scatole cinesi»
--
-- Il problema: le regole di lettura di trip_days, activities e activity_photos controllavano il viaggio con una
-- sotto-domanda (EXISTS … JOIN trips …). Ogni tabella della sotto-domanda ha a sua volta le sue regole, che il database
-- deve applicare: foto → attività → giorni → viaggi → clienti, tre volte (proprietario, cliente, pubblicato).
-- Risultato misurato su una copia con 30 agenzie (1.200 viaggi, 72.000 attività, 24.000 foto): aprire UN itinerario
-- (giorni + attività + foto, come fa loadTripDays) richiedeva circa 50 secondi, sia per l'agenzia sia per il cliente
-- sia per la pagina pubblica. Con pochi dati non si nota; cresce con ogni viaggio inserito.
--
-- La soluzione: piccole funzioni «security definer» che guardano il viaggio direttamente (senza ripassare dalle regole
-- delle tabelle intermedie), una lettura per riga con gli indici. Chi può vedere o modificare cosa NON cambia:
--   * proprietario (l'azienda di my_company()): legge e modifica giorni, attività e foto dei suoi viaggi;
--   * cliente collegato al viaggio (clients.user_id = auth.uid()): legge;
--   * chiunque: legge giorni, attività e foto dei viaggi pubblicati.
-- Stessa misura dopo: pochi millesimi di secondo. Prova: supabase/tests/run.sh (confronto prima/dopo).

-- ———————————————————————————— funzioni di controllo ————————————————————————————
-- Il viaggio è della mia azienda?
create or replace function public.rls_trip_mine(p_trip uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.trips t where t.id = p_trip and t.owner_id = public.my_company());
$$;

-- Posso leggere il viaggio? (pubblicato, mio, oppure sono il cliente collegato)
create or replace function public.rls_trip_readable(p_trip uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.trips t
    where t.id = p_trip
      and (t.is_published
           or t.owner_id = public.my_company()
           or (auth.uid() is not null
               and exists (select 1 from public.clients c where c.id = t.client_id and c.user_id = auth.uid())))
  );
$$;

-- Il viaggio di un giorno e di un'attività
create or replace function public.rls_day_trip(p_day uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select d.trip_id from public.trip_days d where d.id = p_day;
$$;

create or replace function public.rls_activity_trip(p_activity uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select d.trip_id from public.activities a join public.trip_days d on d.id = a.trip_day_id where a.id = p_activity;
$$;

revoke all on function public.rls_trip_mine(uuid) from public;
revoke all on function public.rls_trip_readable(uuid) from public;
revoke all on function public.rls_day_trip(uuid) from public;
revoke all on function public.rls_activity_trip(uuid) from public;
grant execute on function public.rls_trip_mine(uuid) to anon, authenticated, service_role;
grant execute on function public.rls_trip_readable(uuid) to anon, authenticated, service_role;
grant execute on function public.rls_day_trip(uuid) to anon, authenticated, service_role;
grant execute on function public.rls_activity_trip(uuid) to anon, authenticated, service_role;

-- ———————————————————————————— giorni ————————————————————————————
drop policy if exists trip_days_all_own on public.trip_days;
create policy trip_days_all_own on public.trip_days for all
  using (public.rls_trip_mine(trip_id))
  with check (public.rls_trip_mine(trip_id));
drop policy if exists trip_days_select_as_client on public.trip_days;
drop policy if exists trip_days_select_published on public.trip_days;
drop policy if exists trip_days_select_readable on public.trip_days;
create policy trip_days_select_readable on public.trip_days for select
  using (public.rls_trip_readable(trip_id));

-- ———————————————————————————— attività ————————————————————————————
drop policy if exists activities_all_own on public.activities;
create policy activities_all_own on public.activities for all
  using (public.rls_trip_mine(public.rls_day_trip(trip_day_id)))
  with check (public.rls_trip_mine(public.rls_day_trip(trip_day_id)));
drop policy if exists activities_select_as_client on public.activities;
drop policy if exists activities_select_published on public.activities;
drop policy if exists activities_select_readable on public.activities;
create policy activities_select_readable on public.activities for select
  using (public.rls_trip_readable(public.rls_day_trip(trip_day_id)));

-- ———————————————————————————— foto delle attività ————————————————————————————
drop policy if exists activity_photos_all_own on public.activity_photos;
create policy activity_photos_all_own on public.activity_photos for all
  using (public.rls_trip_mine(public.rls_activity_trip(activity_id)))
  with check (public.rls_trip_mine(public.rls_activity_trip(activity_id)));
drop policy if exists activity_photos_select_as_client on public.activity_photos;
drop policy if exists activity_photos_select_published on public.activity_photos;
drop policy if exists activity_photos_select_readable on public.activity_photos;
create policy activity_photos_select_readable on public.activity_photos for select
  using (public.rls_trip_readable(public.rls_activity_trip(activity_id)));

-- Indici usati dalle funzioni (di solito già presenti: «if not exists» non fa nulla se ci sono)
create index if not exists activities_trip_day_id_idx on public.activities (trip_day_id);
create index if not exists activity_photos_activity_id_idx on public.activity_photos (activity_id);
create index if not exists clients_user_id_idx on public.clients (user_id);
