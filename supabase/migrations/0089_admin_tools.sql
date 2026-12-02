-- 0089: Amministrazione, strumenti per la fase di prova
--  * registro delle azioni degli amministratori (chi ha fatto cosa e quando): sospensioni, reset della verifica in due
--    passaggi, inviti, modalità «solo su invito», profili di prova;
--  * «Prova in corso»: numeri di riepilogo (inviti usati e non, chi accede, quanto si usa il sito) e uso per ogni account,
--    per capire come costruire i piani;
--  * reset della verifica in due passaggi di un account (telefono perso), senza chiavi speciali;
--  * l'elenco utenti dice se l'account ha la verifica in due passaggi.
-- Serve aver eseguito prima 0062 (amministrazione), 0086 (inviti) e 0088.

create table if not exists public.admin_action_log (
  id bigint generated always as identity primary key,
  admin_id uuid references public.profiles (id) on delete set null,
  admin_label text not null default '',
  action text not null check (char_length(action) <= 40),
  target_id uuid,
  target_label text check (target_label is null or char_length(target_label) <= 200),
  detail text check (detail is null or char_length(detail) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists admin_action_log_created_idx on public.admin_action_log (created_at desc);
alter table public.admin_action_log enable row level security;
revoke all on public.admin_action_log from anon, authenticated;

-- Scrive una riga nel registro (solo amministratori)
create or replace function public.admin_log_write(p_action text, p_target uuid, p_label text, p_detail text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Non hai i permessi.'; end if;
  insert into public.admin_action_log (admin_id, admin_label, action, target_id, target_label, detail)
  values (
    auth.uid(),
    coalesce((select coalesce(nullif(agency_name, ''), nullif(full_name, ''), email) from public.profiles where id = auth.uid()), ''),
    left(coalesce(p_action, ''), 40), p_target, left(nullif(trim(coalesce(p_label, '')), ''), 200), left(nullif(trim(coalesce(p_detail, '')), ''), 300)
  );
end;
$$;

-- Sospendere o riattivare: come prima, e ora lascia traccia nel registro
create or replace function public.admin_set_suspended(p_user uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
  v_label text;
begin
  if not public.is_platform_admin() then raise exception 'Non hai i permessi.'; end if;
  if p_user = auth.uid() then raise exception 'Non puoi sospendere te stesso.'; end if;
  if exists (select 1 from public.platform_admins where user_id = p_user) then raise exception 'Non si sospende un altro amministratore.'; end if;
  update public.profiles
     set suspended_at = case when v_reason is null then null else now() end,
         suspended_reason = left(v_reason, 300)
   where id = p_user
  returning coalesce(nullif(agency_name, ''), nullif(full_name, ''), email) into v_label;
  if to_regclass('public.network_profiles') is not null then
    if v_reason is not null then
      execute 'update public.network_profiles set status = ''sospeso'', status_note = $2 where user_id = $1' using p_user, left(v_reason, 300);
    end if;
  end if;
  perform public.admin_log_write(case when v_reason is null then 'riattiva' else 'sospendi' end, p_user, v_label, v_reason);
end;
$$;

-- Toglie la verifica in due passaggi di un account (telefono perso o cambiato) e chiude le sue sessioni:
-- al prossimo accesso l'utente la imposta di nuovo. Non si usa su se stessi né su un altro amministratore.
create or replace function public.admin_reset_mfa(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_n integer;
  v_label text;
begin
  if not public.is_platform_admin() then raise exception 'Non hai i permessi.'; end if;
  if p_user = auth.uid() then raise exception 'Per te stesso non si può fare da qui.'; end if;
  if exists (select 1 from public.platform_admins where user_id = p_user) then raise exception 'Non si toglie la verifica a un altro amministratore.'; end if;
  select coalesce(nullif(agency_name, ''), nullif(full_name, ''), email) into v_label from public.profiles where id = p_user;
  if not found then raise exception 'Account non trovato.'; end if;
  delete from auth.mfa_factors where user_id = p_user;
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'Questo account non ha la verifica in due passaggi attiva.'; end if;
  delete from auth.sessions where user_id = p_user;
  perform public.admin_log_write('reset_2fa', p_user, v_label, 'Verifica in due passaggi tolta e sessioni chiuse');
end;
$$;

-- Elenco utenti: ora dice anche se c'è la verifica in due passaggi
drop function if exists public.admin_users(text, text, int, int);
create or replace function public.admin_users(p_query text default null, p_kind text default null, p_limit int default 50, p_offset int default 0)
returns table (
  id uuid, email text, full_name text, agency_name text, kind text, created_at timestamptz,
  last_sign_in_at timestamptz, suspended_at timestamptz, suspended_reason text, is_admin boolean, mfa_on boolean
)
language sql
security definer
set search_path = public
stable
as $$
  select p.id, p.email, p.full_name, p.agency_name,
         case when p.is_traveler then 'viaggiatore'
              when not p.is_professional then 'cliente'
              else coalesce(p.business_kind, 'agenzia') end,
         p.created_at, u.last_sign_in_at, p.suspended_at, p.suspended_reason,
         exists (select 1 from public.platform_admins a where a.user_id = p.id),
         exists (select 1 from auth.mfa_factors f where f.user_id = p.id and f.status = 'verified')
  from public.profiles p
  left join auth.users u on u.id = p.id
  where public.is_platform_admin()
    and (p_query is null or p_query = '' or p.email ilike '%' || p_query || '%' or p.full_name ilike '%' || p_query || '%' or p.agency_name ilike '%' || p_query || '%')
    and (p_kind is null or p_kind = '' or
         (case when p.is_traveler then 'viaggiatore' when not p.is_professional then 'cliente' else coalesce(p.business_kind, 'agenzia') end) = p_kind)
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
$$;

-- Uso del sito per ogni professionista (esclusi i profili di prova): serve a capire chi usa cosa e a disegnare i piani
create or replace function public.admin_usage()
returns table (
  id uuid, email text, name text, kind text, created_at timestamptz, last_sign_in_at timestamptz, last_activity timestamptz,
  suspended boolean, mfa_on boolean,
  partners integer, orders_sold integer, orders_bought integer, messages integer, documents integer, doc_bytes bigint,
  trips integer, clients integer
)
language sql
security definer
set search_path = public
stable
as $$
  select p.id, p.email, coalesce(nullif(p.agency_name, ''), nullif(p.full_name, ''), p.email),
         coalesce(p.business_kind, 'agenzia'), p.created_at, u.last_sign_in_at,
         greatest(
           u.last_sign_in_at,
           (select max(o.created_at) from public.network_orders o where o.created_by = p.id),
           (select max(m.created_at) from public.mail_messages m where m.author_id = p.id and m.kind = 'messaggio')
         ),
         p.suspended_at is not null,
         exists (select 1 from auth.mfa_factors f where f.user_id = p.id and f.status = 'verified'),
         (select count(*)::int from public.network_collaborations c where c.status = 'accettata' and (c.from_user = p.id or c.to_user = p.id)),
         (select count(*)::int from public.network_orders o where o.seller_id = p.id),
         (select count(*)::int from public.network_orders o where o.buyer_id = p.id),
         (select count(*)::int from public.mail_messages m where m.author_id = p.id and m.kind = 'messaggio'),
         (select count(*)::int from public.network_documents d where d.user_id = p.id),
         (select coalesce(sum(d.size_bytes), 0)::bigint from public.network_documents d where d.user_id = p.id),
         (select count(*)::int from public.trips t where t.owner_id = p.id),
         (select count(*)::int from public.clients c where c.owner_id = p.id)
  from public.profiles p
  left join auth.users u on u.id = p.id
  where public.is_platform_admin()
    and p.is_professional and not p.is_traveler
    and p.email not like '%@demo.grandroute.invalid'
  order by greatest(u.last_sign_in_at, p.created_at) desc
  limit 300;
$$;

-- Riepilogo della fase di prova
create or replace function public.admin_trial_summary()
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v jsonb;
begin
  if not public.is_platform_admin() then raise exception 'Non hai i permessi.'; end if;
  select jsonb_build_object(
    'inviti_totali', (select count(*) from public.signup_invites),
    'inviti_usati', (select count(*) from public.signup_invites where used_at is not null),
    'inviti_in_attesa', (select count(*) from public.signup_invites where used_at is null and revoked_at is null and expires_at > now()),
    'inviti_scaduti', (select count(*) from public.signup_invites where used_at is null and revoked_at is null and expires_at <= now()),
    'inviti_revocati', (select count(*) from public.signup_invites where revoked_at is not null and used_at is null),
    'professionisti', (select count(*) from public.profiles p where p.is_professional and not p.is_traveler and p.email not like '%@demo.grandroute.invalid'),
    'mai_entrati', (select count(*) from public.profiles p join auth.users u on u.id = p.id
                     where p.is_professional and not p.is_traveler and p.email not like '%@demo.grandroute.invalid' and u.last_sign_in_at is null),
    'attivi_7_giorni', (select count(*) from public.profiles p join auth.users u on u.id = p.id
                         where p.is_professional and not p.is_traveler and p.email not like '%@demo.grandroute.invalid' and u.last_sign_in_at > now() - interval '7 days'),
    'ordini_7_giorni', (select count(*) from public.network_orders where created_at > now() - interval '7 days'),
    'ordini_totali', (select count(*) from public.network_orders),
    'messaggi_7_giorni', (select count(*) from public.mail_messages where kind = 'messaggio' and created_at > now() - interval '7 days'),
    'con_2fa', (select count(distinct f.user_id) from auth.mfa_factors f where f.status = 'verified')
  ) into v;
  return v;
end;
$$;

-- Il registro, dal più recente
create or replace function public.admin_log_list(p_limit integer default 100)
returns table (id bigint, admin_label text, action text, target_id uuid, target_label text, detail text, created_at timestamptz)
language sql
security definer
set search_path = public
stable
as $$
  select l.id, l.admin_label, l.action, l.target_id, l.target_label, l.detail, l.created_at
  from public.admin_action_log l
  where public.is_platform_admin()
  order by l.created_at desc, l.id desc
  limit least(greatest(coalesce(p_limit, 100), 1), 300);
$$;

revoke all on function public.admin_log_write(text, uuid, text, text) from public, anon;
revoke all on function public.admin_set_suspended(uuid, text) from public, anon;
revoke all on function public.admin_reset_mfa(uuid) from public, anon;
revoke all on function public.admin_users(text, text, int, int) from public, anon;
revoke all on function public.admin_usage() from public, anon;
revoke all on function public.admin_trial_summary() from public, anon;
revoke all on function public.admin_log_list(integer) from public, anon;
grant execute on function public.admin_log_write(text, uuid, text, text) to authenticated;
grant execute on function public.admin_set_suspended(uuid, text) to authenticated;
grant execute on function public.admin_reset_mfa(uuid) to authenticated;
grant execute on function public.admin_users(text, text, int, int) to authenticated;
grant execute on function public.admin_usage() to authenticated;
grant execute on function public.admin_trial_summary() to authenticated;
grant execute on function public.admin_log_list(integer) to authenticated;
