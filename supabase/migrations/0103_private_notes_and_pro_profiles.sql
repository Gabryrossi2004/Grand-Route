-- 0103 · Note della scheda cliente e profili dei professionisti
--
-- 1. Note della scheda cliente. Il cliente collegato leggeva dall'API la propria scheda per intero, comprese le
--    «Note» che l'agenzia scrive solo per sé. Ora legge le sue schede con my_client_records(): stesse colonne
--    (documenti, dati anagrafici…), note vuote. L'agenzia continua a leggere e scrivere tutto come prima.
--
-- 2. Profili dei professionisti. Ogni professionista leggeva il profilo intero di tutti gli altri: email,
--    telefono di emergenza, regole e preferenze di Zefiro, codice invito, motivo di un'eventuale sospensione.
--    Ora degli altri professionisti si leggono solo nome, nome dell'agenzia e logo, con pro_directory()
--    (che usa anche la vista community_profile_directory della Rete). Il proprio profilo e quelli del proprio
--    team si leggono come prima.
--
-- Da eseguire DOPO la pubblicazione del codice che usa le due funzioni (il codice funziona anche prima).

-- 1. Le schede cliente di chi è collegato, senza le note dell'agenzia
create or replace function public.my_client_records()
returns setof public.clients
language sql
stable
security definer
set search_path = ''
as $$
  select (jsonb_populate_record(null::public.clients, to_jsonb(c) - 'notes')).*
  from public.clients c
  where auth.uid() is not null
    and c.user_id = auth.uid()
    and public.mfa_ok();
$$;

revoke all on function public.my_client_records() from public, anon;
grant execute on function public.my_client_records() to authenticated;

drop policy if exists "clients_select_own_as_client" on public.clients;

-- 2. Nome, agenzia e logo dei professionisti (e di sé e del proprio team)
create or replace function public.pro_directory(p_ids uuid[] default null)
returns table (id uuid, full_name text, agency_name text, logo_url text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.full_name, p.agency_name, p.logo_url
  from public.profiles p
  where (p_ids is null or p.id = any (p_ids))
    and (p.id = auth.uid()
         or public.in_my_company(p.id)
         or (coalesce(p.is_professional, false) and public.is_current_user_professional()))
    and public.mfa_ok();
$$;

revoke all on function public.pro_directory(uuid[]) from public, anon;
grant execute on function public.pro_directory(uuid[]) to authenticated;

create or replace view public.community_profile_directory with (security_invoker = true) as
  select id, full_name, agency_name, logo_url from public.pro_directory(null);

drop policy if exists "profiles_select_as_professional_peer" on public.profiles;
