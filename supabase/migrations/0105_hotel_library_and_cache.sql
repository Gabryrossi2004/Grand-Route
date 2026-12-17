-- 0105 · Archivio degli hotel scelti e memoria delle ricerche di hotel
--
-- «Suggerisci strutture ricettive» (Zefiro) cerca sul web con Sonnet: costa circa 5-10 centesimi per città.
-- 1) hotel_library: gli hotel che l'agenzia ha scelto e inserito nei viaggi, per città. La volta dopo, per la
--    stessa città, Zefiro propone prima questi (gratis, senza ricerca web). Ogni agenzia vede solo i propri.
-- 2) hotel_search_cache: per 7 giorni l'agenzia ricorda i risultati di ogni ricerca (città + preferenze + regole),
--    così rifare la stessa ricerca non costa nulla.
-- Il codice funziona anche prima di questa migrazione (semplicemente senza archivio né memoria).

create table if not exists public.hotel_library (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default public.my_company(),
  place_key text not null check (char_length(place_key) between 1 and 120),
  place text not null check (char_length(place) between 1 and 160),
  name_key text not null check (char_length(name_key) between 1 and 160),
  name text not null check (char_length(name) between 1 and 160),
  area text not null default '' check (char_length(area) <= 200),
  why text not null default '' check (char_length(why) <= 400),
  rating text not null default '' check (char_length(rating) <= 40),
  booking_url text check (booking_url is null or (char_length(booking_url) <= 300 and booking_url like 'https://www.booking.com/hotel/%')),
  budget text check (budget is null or budget in ('low', 'mid', 'high', 'luxury')),
  times_chosen integer not null default 1 check (times_chosen >= 1),
  last_chosen_at timestamptz not null default now(),
  unique (company_id, place_key, name_key)
);

create index if not exists hotel_library_place_idx on public.hotel_library (company_id, place_key);

alter table public.hotel_library enable row level security;

drop policy if exists hotel_library_select on public.hotel_library;
create policy hotel_library_select on public.hotel_library
  for select to authenticated using (company_id = public.my_company());

drop policy if exists hotel_library_insert on public.hotel_library;
create policy hotel_library_insert on public.hotel_library
  for insert to authenticated with check (company_id = public.my_company());

drop policy if exists hotel_library_update on public.hotel_library;
create policy hotel_library_update on public.hotel_library
  for update to authenticated using (company_id = public.my_company()) with check (company_id = public.my_company());

drop policy if exists hotel_library_delete on public.hotel_library;
create policy hotel_library_delete on public.hotel_library
  for delete to authenticated using (company_id = public.my_company());

grant select, insert, update, delete on public.hotel_library to authenticated;

create table if not exists public.hotel_search_cache (
  company_id uuid not null default public.my_company(),
  cache_key text not null check (char_length(cache_key) between 1 and 200),
  results jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  primary key (company_id, cache_key)
);

alter table public.hotel_search_cache enable row level security;

drop policy if exists hotel_search_cache_select on public.hotel_search_cache;
create policy hotel_search_cache_select on public.hotel_search_cache
  for select to authenticated using (company_id = public.my_company());

drop policy if exists hotel_search_cache_insert on public.hotel_search_cache;
create policy hotel_search_cache_insert on public.hotel_search_cache
  for insert to authenticated with check (company_id = public.my_company());

drop policy if exists hotel_search_cache_update on public.hotel_search_cache;
create policy hotel_search_cache_update on public.hotel_search_cache
  for update to authenticated using (company_id = public.my_company()) with check (company_id = public.my_company());

drop policy if exists hotel_search_cache_delete on public.hotel_search_cache;
create policy hotel_search_cache_delete on public.hotel_search_cache
  for delete to authenticated using (company_id = public.my_company());

grant select, insert, update, delete on public.hotel_search_cache to authenticated;

-- regola della verifica in due passaggi (0097) anche sulle nuove tabelle
select public.mfa_apply_rule();
