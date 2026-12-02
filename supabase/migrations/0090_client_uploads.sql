-- 0090: documenti caricati dal cliente (facoltativo, deciso dall'agenzia)
-- Un'agenzia può permettere ai propri clienti di caricare una copia dei documenti (passaporto, carta d'identità…) dalla
-- loro area: il file compare nella scheda di quel cliente, visibile solo all'agenzia (e al suo team) e al cliente stesso.
-- Di base è SPENTO: lo accende l'agenzia in Impostazioni. Grand Route non usa i file per altro, non li passa ad altre
-- agenzie e non li legge: li ospita per conto dell'agenzia. Il cliente può cancellarli quando vuole, l'agenzia anche.
-- Limiti: 8 file per scheda cliente, 5 MB l'uno, solo PDF o immagini. Serve aver eseguito prima 0075 (team) e 0044.

alter table public.profiles add column if not exists allow_client_uploads boolean not null default false;

create table if not exists public.client_uploads (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'altro' check (kind in ('passaporto', 'carta_identita', 'altro')),
  title text not null check (char_length(title) between 1 and 80),
  path text not null unique check (char_length(path) <= 300 and path not like '%..%'),
  size_bytes integer check (size_bytes is null or size_bytes between 1 and 5242880),
  mime text check (mime is null or mime in ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')),
  created_at timestamptz not null default now()
);
create index if not exists client_uploads_client_idx on public.client_uploads (client_id, created_at desc);
create index if not exists client_uploads_owner_idx on public.client_uploads (owner_id);
alter table public.client_uploads enable row level security;
revoke all on public.client_uploads from anon, authenticated;
grant select, delete on public.client_uploads to authenticated;

drop policy if exists client_uploads_select on public.client_uploads;
create policy client_uploads_select on public.client_uploads for select to authenticated
  using (user_id = (select auth.uid()) or owner_id = (select public.my_company()));
drop policy if exists client_uploads_delete on public.client_uploads;
create policy client_uploads_delete on public.client_uploads for delete to authenticated
  using (user_id = (select auth.uid()) or owner_id = (select public.my_company()));

-- Il cliente (collegato a una scheda) può caricare solo se la sua agenzia l'ha permesso
create or replace function public.client_upload_allowed(p_client text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.clients c join public.profiles p on p.id = c.owner_id
    where c.id::text = p_client and c.user_id = auth.uid() and p.allow_client_uploads
  );
$$;

-- Stato per la pagina del cliente: se può caricare, per quale agenzia, quanti file ha già
create or replace function public.client_upload_state(p_client uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'allowed', p.allow_client_uploads,
    'agency', coalesce(nullif(p.agency_name, ''), p.full_name, 'la tua agenzia'),
    'count', (select count(*) from public.client_uploads u where u.client_id = c.id)
  )
  from public.clients c join public.profiles p on p.id = c.owner_id
  where c.id = p_client and c.user_id = auth.uid();
$$;

-- Registra un file già caricato dal browser nella cartella del cliente
create or replace function public.client_upload_register(p_client uuid, p_kind text, p_title text, p_path text, p_size integer, p_mime text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  c public.clients%rowtype;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Accesso non valido.'; end if;
  select * into c from public.clients where id = p_client and user_id = v_uid;
  if not found then raise exception 'Scheda non trovata.'; end if;
  if not exists (select 1 from public.profiles where id = c.owner_id and allow_client_uploads) then
    raise exception 'La tua agenzia non ha attivato il caricamento dei documenti.';
  end if;
  if p_path is null or p_path not like v_uid::text || '/' || p_client::text || '/%' or p_path like '%..%' then raise exception 'File non valido.'; end if;
  if (select count(*) from public.client_uploads where client_id = p_client) >= 8 then
    raise exception 'Hai già caricato 8 file: eliminane uno per aggiungerne un altro.';
  end if;
  insert into public.client_uploads (client_id, owner_id, user_id, kind, title, path, size_bytes, mime)
  values (c.id, c.owner_id, v_uid, coalesce(nullif(p_kind, ''), 'altro'), left(trim(coalesce(nullif(p_title, ''), 'Documento')), 80), p_path, p_size, p_mime)
  returning id into v_id;
  return v_id;
end;
$$;

-- Cartella privata dei file: <id cliente utente>/<id scheda>/<file>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('client-uploads', 'client-uploads', false, 5242880, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists client_uploads_obj_insert on storage.objects;
create policy client_uploads_obj_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'client-uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.client_upload_allowed((storage.foldername(name))[2])
  );
drop policy if exists client_uploads_obj_select on storage.objects;
create policy client_uploads_obj_select on storage.objects for select to authenticated
  using (
    bucket_id = 'client-uploads'
    and ((storage.foldername(name))[1] = auth.uid()::text
         or exists (select 1 from public.client_uploads u where u.path = name and u.owner_id = (select public.my_company())))
  );
drop policy if exists client_uploads_obj_delete on storage.objects;
create policy client_uploads_obj_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'client-uploads'
    and ((storage.foldername(name))[1] = auth.uid()::text
         or exists (select 1 from public.client_uploads u where u.path = name and u.owner_id = (select public.my_company())))
  );

revoke all on function public.client_upload_allowed(text) from public, anon;
revoke all on function public.client_upload_state(uuid) from public, anon;
revoke all on function public.client_upload_register(uuid, text, text, text, integer, text) from public, anon;
grant execute on function public.client_upload_allowed(text) to authenticated;
grant execute on function public.client_upload_state(uuid) to authenticated;
grant execute on function public.client_upload_register(uuid, text, text, text, integer, text) to authenticated;
