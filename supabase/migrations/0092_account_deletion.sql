-- 0092: eliminazione dell'account dall'app e dal sito (richiesta da Google Play e App Store)
--  * clienti delle agenzie e viaggiatori: l'account si cancella subito, con i loro dati (viaggi fai-da-te, diario, foto,
--    documenti caricati, messaggi). La scheda che l'agenzia ha del cliente resta all'agenzia, senza più il collegamento.
--  * professionisti (agenzie, tour operator, fornitori, colleghi di un team): si invia una RICHIESTA. Ordini e fatture
--    sono anche dell'altra parte e vanno conservati per legge: l'amministrazione chiude l'account entro 30 giorni
--    cancellando i dati privati (clienti, viaggi, fornitori, documenti…) e rendendo anonimo il resto; l'accesso è bloccato.
--    Finché è in attesa la richiesta si può annullare.
-- I file (foto, documenti) dei clienti li cancella il sito prima di chiudere l'account; quelli dei professionisti
-- l'amministrazione li toglie dal pannello Supabase (Storage, cartella con l'id dell'account).
-- Serve aver eseguito prima 0089.

create table if not exists public.account_deletion_requests (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  email text not null,
  label text,
  reason text check (reason is null or char_length(reason) <= 500),
  requested_at timestamptz not null default now(),
  status text not null default 'in_attesa' check (status in ('in_attesa', 'annullata', 'completata')),
  handled_at timestamptz,
  handled_by uuid references public.profiles (id) on delete set null
);
alter table public.account_deletion_requests enable row level security;
revoke all on public.account_deletion_requests from anon, authenticated;
grant select on public.account_deletion_requests to authenticated;
drop policy if exists account_deletion_own on public.account_deletion_requests;
create policy account_deletion_own on public.account_deletion_requests for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()));

-- Cancellazione subito (clienti e viaggiatori) o su richiesta (professionisti, colleghi di un team, amministratori)
create or replace function public.account_deletion_mode(p_user uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when exists (select 1 from public.platform_admins where user_id = p_user) then 'su_richiesta'
    when exists (select 1 from public.team_members where user_id = p_user or company_id = p_user) then 'su_richiesta'
    when exists (select 1 from public.profiles where id = p_user and (is_traveler or not is_professional)) then 'subito'
    else 'su_richiesta' end;
$$;

create or replace function public.my_account_deletion()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'mode', public.account_deletion_mode(auth.uid()),
    'pending', exists (select 1 from public.account_deletion_requests r where r.user_id = auth.uid() and r.status = 'in_attesa'),
    'requested_at', (select r.requested_at from public.account_deletion_requests r where r.user_id = auth.uid() and r.status = 'in_attesa')
  )
  where auth.uid() is not null;
$$;

-- Elimina (o chiede di eliminare) il proprio account. Serve scrivere ELIMINA.
create or replace function public.delete_my_account(p_confirm text, p_reason text default null)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_label text;
  v_email text;
begin
  if v_uid is null then raise exception 'Accesso non valido.'; end if;
  if upper(trim(coalesce(p_confirm, ''))) <> 'ELIMINA' then raise exception 'Per confermare scrivi ELIMINA.'; end if;
  select email, coalesce(nullif(agency_name, ''), nullif(full_name, ''), email) into v_email, v_label from public.profiles where id = v_uid;
  if public.account_deletion_mode(v_uid) = 'subito' then
    delete from auth.users where id = v_uid;
    return 'eliminato';
  end if;
  insert into public.account_deletion_requests (user_id, email, label, reason)
  values (v_uid, coalesce(v_email, ''), v_label, left(nullif(trim(coalesce(p_reason, '')), ''), 500))
  on conflict (user_id) do update
    set status = 'in_attesa', requested_at = now(), reason = excluded.reason, email = excluded.email, label = excluded.label,
        handled_at = null, handled_by = null;
  return 'richiesta';
end;
$$;

create or replace function public.cancel_my_account_deletion()
returns void
language sql
security definer
set search_path = public
as $$
  update public.account_deletion_requests set status = 'annullata', handled_at = now()
  where user_id = auth.uid() and status = 'in_attesa';
$$;

-- Amministrazione: le richieste, con quanto pesa ogni account (ordini e fatture con altri vanno conservati)
create or replace function public.admin_deletion_requests()
returns table (
  user_id uuid, email text, label text, reason text, requested_at timestamptz, status text, handled_at timestamptz,
  kind text, orders integer, invoices integer, trips integer, clients integer, team integer
)
language sql
stable
security definer
set search_path = public
as $$
  select r.user_id, r.email, r.label, r.reason, r.requested_at, r.status, r.handled_at,
         coalesce(p.business_kind, case when p.is_professional then 'agenzia' else 'cliente' end),
         (select count(*)::int from public.network_orders o where o.seller_id = r.user_id or o.buyer_id = r.user_id),
         (select count(*)::int from public.network_invoices i where i.seller_id = r.user_id or i.buyer_id = r.user_id),
         (select count(*)::int from public.trips t where t.owner_id = r.user_id),
         (select count(*)::int from public.clients c where c.owner_id = r.user_id),
         (select count(*)::int from public.team_members m where m.company_id = r.user_id)
  from public.account_deletion_requests r
  left join public.profiles p on p.id = r.user_id
  where public.is_platform_admin()
  order by (r.status = 'in_attesa') desc, r.requested_at desc
  limit 200;
$$;

-- Amministrazione: chiude l'account di un professionista. Cancella i dati privati, rende anonimo il resto e blocca
-- l'accesso. Ordini, fatture, variazioni e recensioni scritte dall'account restano (servono all'altra parte e per legge),
-- con il nome «Account eliminato».
create or replace function public.admin_close_account(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_label text;
  v_anon text := 'eliminato+' || replace(p_user::text, '-', '') || '@deleted.grandroute.invalid';
  t text;
  owned text[] := array[
    -- tabella:colonna dei dati che appartengono solo all'account
    'trips:owner_id', 'clients:owner_id', 'suppliers:owner_id', 'supplier_price_list_items:owner_id', 'activity_templates:owner_id',
    'prompt_styles:owner_id', 'agency_faqs:owner_id', 'agency_itineraries:owner_id', 'agency_leads:owner_id', 'agency_loyalty:owner_id',
    'agency_offers:owner_id', 'loyalty_adjustments:owner_id', 'country_sheets:owner_id', 'sheet_shares:owner_id', 'ops_rows:owner_id',
    'trip_groups:owner_id', 'zefiro_memory:owner_id', 'client_uploads:owner_id', 'network_documents:user_id', 'network_files:user_id',
    'network_calendar_events:user_id', 'network_calendar_tokens:user_id', 'network_prefs:user_id', 'push_subscriptions:profile_id',
    'community_posts:author_id', 'community_comments:author_id', 'community_post_likes:profile_id', 'community_group_members:profile_id',
    'network_profile_views:profile_id', 'network_profile_views:viewer_id', 'help_questions:user_id', 'traveler_requests:agency_id',
    'team_members:company_id', 'team_members:user_id', 'team_invites:company_id', 'team_interni:company_id', 'team_interni:user_id',
    'team_routing:company_id', 'mail_assignments:company_id', 'network_reviews:reviewed_user', 'client_photos:user_id',
    'client_journal:user_id'
  ];
begin
  if not public.is_platform_admin() then raise exception 'Non hai i permessi.'; end if;
  if p_user = auth.uid() then raise exception 'Non puoi chiudere il tuo account da qui.'; end if;
  if exists (select 1 from public.platform_admins where user_id = p_user) then raise exception 'Non si chiude l''account di un amministratore.'; end if;
  select coalesce(nullif(agency_name, ''), nullif(full_name, ''), email) into v_label from public.profiles where id = p_user;
  if not found then raise exception 'Account non trovato.'; end if;

  -- 1. dati privati dell'account
  foreach t in array owned loop
    if to_regclass('public.' || split_part(t, ':', 1)) is not null then
      execute format('delete from public.%I where %I = $1', split_part(t, ':', 1), split_part(t, ':', 2)) using p_user;
    end if;
  end loop;
  -- i gruppi della community creati dall'account spariscono con i loro post
  if to_regclass('public.community_groups') is not null then
    delete from public.community_groups where created_by = p_user;
  end if;
  update public.network_collaborations set status = 'terminata' where (from_user = p_user or to_user = p_user) and status in ('in_attesa', 'accettata');

  -- 2. scheda pubblica e profilo resi anonimi (restano solo i dati fiscali che servono alle fatture già emesse)
  update public.network_profiles set
    business_name = 'Account eliminato', phone = '-', website = null, description = '-', tagline = null, pec = null,
    address = '-', cover_path = null, logo_path = null, gallery = '{}', kind_data = '{}'::jsonb, specialties = '{}',
    status = 'sospeso', status_note = 'Account eliminato su richiesta', listed = false
  where user_id = p_user;
  update public.profiles set
    email = v_anon, full_name = 'Account eliminato', agency_name = 'Account eliminato', logo_url = null, brand_color = null,
    terms_and_conditions = null, emergency_phone = null, ai_rules = null, traveler_blurb = null, traveler_listing = false,
    referral_code = null, suspended_at = now(), suspended_reason = 'Account eliminato su richiesta'
  where id = p_user;

  -- 3. accesso bloccato per sempre
  update auth.users set email = v_anon, encrypted_password = '', phone = null, raw_user_meta_data = '{}'::jsonb,
    banned_until = 'infinity', updated_at = now()
  where id = p_user;
  delete from auth.identities where user_id = p_user;
  delete from auth.mfa_factors where user_id = p_user;
  delete from auth.sessions where user_id = p_user;

  update public.account_deletion_requests set status = 'completata', handled_at = now(), handled_by = auth.uid(), email = v_anon
  where user_id = p_user;
  perform public.admin_log_write('chiudi_account', p_user, v_label, 'Dati privati cancellati, account reso anonimo e bloccato');
end;
$$;

revoke all on function public.account_deletion_mode(uuid) from public, anon, authenticated;
revoke all on function public.my_account_deletion() from public, anon;
revoke all on function public.delete_my_account(text, text) from public, anon;
revoke all on function public.cancel_my_account_deletion() from public, anon;
revoke all on function public.admin_deletion_requests() from public, anon;
revoke all on function public.admin_close_account(uuid) from public, anon;
grant execute on function public.my_account_deletion() to authenticated;
grant execute on function public.delete_my_account(text, text) to authenticated;
grant execute on function public.cancel_my_account_deletion() to authenticated;
grant execute on function public.admin_deletion_requests() to authenticated;
grant execute on function public.admin_close_account(uuid) to authenticated;
