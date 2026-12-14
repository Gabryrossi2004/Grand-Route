-- 0100 · Memoria delle ricerche di foto su Unsplash
--
-- Unsplash (versione gratuita) concede 50 ricerche all'ora a tutto il sito. Zefiro cerca le stesse cose molte volte
-- («Bangkok», «Petra», ogni «Rifai»): qui l'agenzia ricorda per 7 giorni i risultati di ogni ricerca, così le prove
-- e i viaggi simili non consumano le ricerche. Le foto restano su Unsplash (si salvano solo indirizzi e nomi).
-- Ogni agenzia vede e scrive solo la propria memoria (niente risultati scritti da altri).

create table if not exists public.photo_search_cache (
  company_id uuid not null default public.my_company(),
  query text not null check (char_length(query) between 1 and 200),
  results jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  primary key (company_id, query)
);

alter table public.photo_search_cache enable row level security;

drop policy if exists photo_search_cache_select on public.photo_search_cache;
create policy photo_search_cache_select on public.photo_search_cache
  for select to authenticated using (company_id = public.my_company());

drop policy if exists photo_search_cache_insert on public.photo_search_cache;
create policy photo_search_cache_insert on public.photo_search_cache
  for insert to authenticated with check (company_id = public.my_company());

drop policy if exists photo_search_cache_update on public.photo_search_cache;
create policy photo_search_cache_update on public.photo_search_cache
  for update to authenticated using (company_id = public.my_company()) with check (company_id = public.my_company());

drop policy if exists photo_search_cache_delete on public.photo_search_cache;
create policy photo_search_cache_delete on public.photo_search_cache
  for delete to authenticated using (company_id = public.my_company());

grant select, insert, update, delete on public.photo_search_cache to authenticated;

-- regola della verifica in due passaggi (0097) anche sulla nuova tabella
select public.mfa_apply_rule();
