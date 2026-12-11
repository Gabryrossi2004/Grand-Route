-- 0097 — Pulizia dei file di viaggi e attività eliminati
--
-- Prima: eliminando un viaggio (o un giorno, un'attività) il database cancellava le righe collegate — documenti,
-- foto delle attività, copertina — ma i FILE restavano nello spazio di Supabase Storage, occupato e pagato per sempre.
--
-- Ora:
--   1. quando sparisce una riga che punta a un file (documents, activity_photos, copertina di trips), il database mette
--      il file in una lista d'attesa (storage_trash), con l'azienda proprietaria (la prima cartella del percorso);
--   2. il sito, con la sessione dell'agenzia (nessuna chiave speciale sul server), toglie i file che NESSUNA riga usa
--      più: quelli del viaggio appena eliminato subito (un viaggio eliminato non si può riavere), gli altri quando sono
--      in lista da almeno 2 minuti, alla prima eliminazione successiva (src/lib/storageCleanup.ts). I 2 minuti lasciano
--      il tempo ad «Annulla» (8 secondi) di giorni e attività, che rimette le righe com'erano.
--   3. prima di togliere un file si controlla che non serva più a nessuno, in tutte le agenzie: varianti e copie dei
--      viaggi condividono la copertina, un modello di attività può usare la foto di un'attività.
-- I file già rimasti orfani prima di questa migrazione non sono in lista: si tolgono a mano (vedi docs/ROADMAP.md).

create table if not exists public.storage_trash (
  id bigserial primary key,
  owner_id uuid not null,
  bucket text not null,
  path text not null,
  queued_at timestamptz not null default now(),
  unique (bucket, path)
);
create index if not exists storage_trash_owner_idx on public.storage_trash (owner_id, queued_at);
alter table public.storage_trash enable row level security;
revoke all on public.storage_trash from anon, authenticated;

-- Mette un file in lista (la prima cartella del percorso è l'azienda o l'utente proprietario)
create or replace function public.storage_trash_add(p_bucket text, p_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  if p_path is null or p_path = '' then return; end if;
  begin
    v_owner := split_part(p_path, '/', 1)::uuid;
  exception when others then
    return; -- percorso senza cartella del proprietario: non è un file di un viaggio
  end;
  insert into public.storage_trash (owner_id, bucket, path) values (v_owner, p_bucket, p_path)
  on conflict (bucket, path) do update set queued_at = now(), owner_id = excluded.owner_id;
end;
$$;
revoke all on function public.storage_trash_add(text, text) from public, anon, authenticated;

create or replace function public.storage_trash_on_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_marker constant text := '/storage/v1/object/public/public-assets/';
begin
  if tg_table_name = 'documents' then
    perform public.storage_trash_add('trip-documents', old.file_path);
    perform public.storage_trash_add('trip-documents', old.cover_image_path);
  elsif tg_table_name = 'activity_photos' then
    perform public.storage_trash_add('public-assets', old.file_path);
  elsif tg_table_name = 'trips' then
    if old.cover_image_url like '%' || v_marker || '%' then
      perform public.storage_trash_add('public-assets', split_part(split_part(old.cover_image_url, v_marker, 2), '?', 1));
    end if;
  end if;
  return old;
end;
$$;
revoke all on function public.storage_trash_on_delete() from public, anon, authenticated;

drop trigger if exists storage_trash_documents on public.documents;
create trigger storage_trash_documents after delete on public.documents
  for each row execute function public.storage_trash_on_delete();
drop trigger if exists storage_trash_activity_photos on public.activity_photos;
create trigger storage_trash_activity_photos after delete on public.activity_photos
  for each row execute function public.storage_trash_on_delete();
drop trigger if exists storage_trash_trips on public.trips;
create trigger storage_trash_trips after delete on public.trips
  for each row execute function public.storage_trash_on_delete();

-- Il file serve ancora a qualcuno? (in tutte le agenzie)
create or replace function public.storage_file_in_use(p_bucket text, p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case p_bucket
    when 'trip-documents' then
      exists (select 1 from public.documents d where d.file_path = p_path or d.cover_image_path = p_path)
    when 'public-assets' then
      exists (select 1 from public.activity_photos p where p.file_path = p_path or p.url like '%/' || p_path)
      or exists (select 1 from public.trips t where t.cover_image_url like '%/' || p_path || '%')
      or exists (select 1 from public.activity_templates a where a.cover_photo_url like '%/' || p_path || '%')
      or exists (select 1 from public.community_post_photos c where c.url like '%/' || p_path || '%')
      or exists (select 1 from public.profiles pr where pr.logo_url like '%/' || p_path || '%' or pr.traveler_cover like '%/' || p_path || '%')
      or exists (select 1 from public.country_sheets s where s.photos::text like '%' || p_path || '%')
    else true -- cartella sconosciuta: mai toccare
  end;
$$;
revoke all on function public.storage_file_in_use(text, text) from public, anon, authenticated;

-- File della MIA azienda da togliere: in lista da almeno p_minutes minuti (o tra p_paths, subito) e non più usati.
-- Quelli ancora usati (es. «Annulla», o una variante con la stessa copertina) escono dalla lista senza toccare il file.
create or replace function public.my_storage_trash(p_minutes integer default 2, p_paths text[] default null)
returns table (id bigint, bucket text, path text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_company uuid := public.my_company();
begin
  if auth.uid() is null then return; end if;
  delete from public.storage_trash t
  where t.owner_id in (v_company, auth.uid())
    and (t.queued_at < now() - make_interval(mins => greatest(coalesce(p_minutes, 2), 0)) or t.path = any (coalesce(p_paths, '{}')))
    and public.storage_file_in_use(t.bucket, t.path);
  return query
    select t.id, t.bucket, t.path from public.storage_trash t
    where t.owner_id in (v_company, auth.uid())
      and (t.queued_at < now() - make_interval(mins => greatest(coalesce(p_minutes, 2), 0)) or t.path = any (coalesce(p_paths, '{}')))
    order by t.id
    limit 200;
end;
$$;

-- Dopo aver tolto i file: si tolgono dalla lista (solo quelli della mia azienda)
create or replace function public.my_storage_trash_done(p_ids bigint[])
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.storage_trash t
  where t.id = any (p_ids) and t.owner_id in (public.my_company(), auth.uid());
$$;

revoke all on function public.my_storage_trash(integer, text[]) from public, anon;
revoke all on function public.my_storage_trash_done(bigint[]) from public, anon;
grant execute on function public.my_storage_trash(integer, text[]) to authenticated;
grant execute on function public.my_storage_trash_done(bigint[]) to authenticated;

-- Tabella nuova: anche lei sotto la regola della verifica in due passaggi (0095)
select public.mfa_apply_rule();
