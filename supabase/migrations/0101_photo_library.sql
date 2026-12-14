-- 0101 · Archivio Grand Route delle foto scelte
--
-- Quando un'agenzia tiene una foto proposta da Zefiro per un'attività, la foto entra qui sotto i posti cercati
-- per quell'attività («petra», «amman citadel»…). Ai viaggi successivi, di qualsiasi agenzia, Zefiro guarda prima
-- l'archivio: sono foto già scelte da un agente, non costano ricerche Unsplash e, se ce ne sono abbastanza,
-- nemmeno l'AI che guarda le foto.
--
-- Le foto NON sono copiate: restano su Unsplash / Wikimedia (si salvano indirizzo, autore, licenza, link).
-- Si legge da chiunque sia collegato (sono foto pubbliche); si scrive solo con photo_library_add, che controlla
-- gli indirizzi e che chi scrive sia un'agenzia con viaggi. Ogni agenzia conta una sola volta per foto e posto.

create table if not exists public.photo_library (
  id uuid primary key default gen_random_uuid(),
  place text not null check (char_length(place) between 1 and 200),
  file text not null check (char_length(file) between 1 and 400),
  url text not null check (
    char_length(url) <= 2000
    and (url like 'https://images.unsplash.com/%' or url like 'https://upload.wikimedia.org/wikipedia/commons/%' or url like 'https://images.pexels.com/photos/%')
  ),
  credit text check (char_length(credit) <= 300),
  license text check (char_length(license) <= 120),
  source text check (char_length(source) <= 2000 and source ~ '^https://(unsplash\.com|commons\.wikimedia\.org|www\.pexels\.com)/'),
  track text check (char_length(track) <= 1000 and track like 'https://api.unsplash.com/photos/%'),
  score smallint check (score between 0 and 10),
  chosen_count integer not null default 1,
  chosen_by uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (place, file)
);

create index if not exists photo_library_place_idx on public.photo_library (place, chosen_count desc);

alter table public.photo_library enable row level security;

drop policy if exists photo_library_select on public.photo_library;
create policy photo_library_select on public.photo_library
  for select to authenticated using (true);

-- chosen_by (quali agenzie l'hanno scelta) non si legge dall'API
revoke all on public.photo_library from anon, authenticated;
grant select (id, place, file, url, credit, license, source, track, score, chosen_count, created_at, updated_at) on public.photo_library to authenticated;

-- Aggiunge (o conta di nuovo) una foto scelta, sotto uno o più posti
create or replace function public.photo_library_add(p_places text[], p_photo jsonb, p_score integer default null)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_company uuid := public.my_company();
  v_place text;
  v_n integer := 0;
begin
  if auth.uid() is null then return 0; end if;
  -- solo un'agenzia che ha viaggi (chi applica le foto a un suo viaggio)
  if not exists (select 1 from public.trips t where t.owner_id = v_company) then return 0; end if;
  if p_places is null or array_length(p_places, 1) is null then return 0; end if;
  if p_score is not null and (p_score < 0 or p_score > 10) then p_score := null; end if;

  foreach v_place in array p_places[1:4] loop
    v_place := left(trim(lower(v_place)), 200);
    continue when v_place = '';
    begin
    insert into public.photo_library as l (place, file, url, credit, license, source, track, score, chosen_by)
    values (
      v_place,
      left(p_photo->>'file', 400),
      p_photo->>'url',
      nullif(left(coalesce(p_photo->>'credit', ''), 300), ''),
      nullif(left(coalesce(p_photo->>'license', ''), 120), ''),
      nullif(p_photo->>'source', ''),
      nullif(p_photo->>'track', ''),
      p_score,
      array[v_company]
    )
    on conflict (place, file) do update
      set chosen_count = l.chosen_count + case when v_company = any(l.chosen_by) then 0 else 1 end,
          chosen_by = case when v_company = any(l.chosen_by) then l.chosen_by else l.chosen_by || v_company end,
          score = greatest(l.score, excluded.score),
          updated_at = now();
    v_n := v_n + 1;
    exception when check_violation or not_null_violation then
      -- indirizzo o dati non ammessi: la foto non entra, le altre sì
      return v_n;
    end;
  end loop;
  return v_n;
end;
$$;

revoke all on function public.photo_library_add(text[], jsonb, integer) from public, anon;
grant execute on function public.photo_library_add(text[], jsonb, integer) to authenticated;

-- regola della verifica in due passaggi (0097) anche sulla nuova tabella
select public.mfa_apply_rule();
