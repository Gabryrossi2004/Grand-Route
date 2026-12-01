-- 0086: registrazioni su invito (per la fase di prova)
-- Finché è acceso («invite_only»), un professionista si registra solo con un link personale creato da Amministrazione:
-- il codice vale per UNA sola email (quella dell'invitato), si usa una volta sola e scade. Se il link viene girato ad altri,
-- non funziona: l'email non coincide, oppure il codice è già stato usato. Il controllo sta nel database, quindi vale anche
-- per chi provasse a registrarsi saltando il sito. Clienti e viaggiatori restano liberi; i colleghi invitati in una squadra
-- entrano con il loro invito; i profili di prova non sono toccati.

create table if not exists public.signup_settings (
  id boolean primary key default true check (id),
  invite_only boolean not null default true
);
insert into public.signup_settings (id, invite_only) values (true, true) on conflict (id) do nothing;
alter table public.signup_settings enable row level security;
revoke all on public.signup_settings from anon, authenticated;

create table if not exists public.signup_invites (
  id uuid primary key default gen_random_uuid(),
  -- codice segreto del link (64 caratteri casuali)
  code text not null unique default (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')),
  email text not null check (char_length(email) between 3 and 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  note text check (note is null or char_length(note) <= 200),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  used_at timestamptz,
  revoked_at timestamptz
);
create index if not exists signup_invites_email_idx on public.signup_invites (lower(email));
alter table public.signup_invites enable row level security;
revoke all on public.signup_invites from anon, authenticated;

-- I clienti si riconoscono già alla registrazione («account_kind» = client): non sono professionisti.
-- (Il resto è come prima: viaggiatori, tipo di attività, account aziendale o individuale.)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_traveler boolean := coalesce(new.raw_user_meta_data ->> 'account_kind', '') = 'traveler';
  v_client boolean := coalesce(new.raw_user_meta_data ->> 'account_kind', '') = 'client';
  v_kind text := nullif(new.raw_user_meta_data ->> 'business_kind', '');
  v_mode text := case when new.raw_user_meta_data ->> 'account_mode' = 'azienda' then 'azienda' else 'individuale' end;
begin
  if v_kind is null or v_kind not in (
    'agenzia', 'tour_operator', 'dmc', 'guida', 'autista', 'struttura', 'esperienze',
    'barche', 'cibo_vino', 'natura_sport', 'cultura', 'servizi', 'altro') then
    v_kind := null;
  end if;
  insert into public.profiles (id, email, full_name, is_traveler, is_professional, business_kind, account_mode)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    v_traveler,
    not v_traveler and not v_client,
    case when v_traveler or v_client then null else v_kind end,
    case when v_traveler or v_client or not public.is_trade_kind(v_kind) then 'individuale' else v_mode end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Il controllo: prima che l'account nasca
create or replace function public.signup_invite_gate()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kind text := coalesce(new.raw_user_meta_data ->> 'account_kind', '');
  v_code text := nullif(new.raw_user_meta_data ->> 'signup_invite', '');
  v_id uuid;
begin
  if not coalesce((select invite_only from public.signup_settings where id), true) then return new; end if;
  -- clienti e viaggiatori si registrano liberamente
  if v_kind in ('traveler', 'client') then return new; end if;
  -- profili di prova creati da Amministrazione
  if lower(coalesce(new.email, '')) like '%@demo.grandroute.invalid' then return new; end if;
  -- un collega invitato nella squadra di un'agenzia (invito valido per quella email)
  if exists (
    select 1 from public.team_invites t
    where lower(t.email) = lower(coalesce(new.email, '')) and t.accepted_at is null and t.revoked_at is null and t.expires_at > now()
  ) then return new; end if;
  -- invito personale
  if v_code is not null then
    select i.id into v_id from public.signup_invites i
    where i.code = v_code and lower(i.email) = lower(coalesce(new.email, ''))
      and i.used_at is null and i.revoked_at is null and i.expires_at > now()
    for update;
    if v_id is not null then
      update public.signup_invites set used_at = now() where id = v_id;
      return new;
    end if;
  end if;
  raise exception 'La registrazione è solo su invito.';
end;
$$;
drop trigger if exists signup_invite_gate_trg on auth.users;
create trigger signup_invite_gate_trg before insert on auth.users
  for each row execute function public.signup_invite_gate();

-- Stato della registrazione (per la pagina: la chiama anche chi non ha ancora un account)
create or replace function public.signup_invite_only()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce((select invite_only from public.signup_settings where id), true);
$$;

-- Il codice è buono? Restituisce lo stato e, se va bene, l'email dell'invitato (da precompilare)
create or replace function public.signup_invite_check(p_code text, p_email text default null)
returns table (state text, email text)
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  i public.signup_invites%rowtype;
begin
  if p_code is null or char_length(p_code) < 32 then return query select 'non_trovato'::text, null::text; return; end if;
  select * into i from public.signup_invites where code = p_code;
  if not found then return query select 'non_trovato'::text, null::text; return; end if;
  if i.revoked_at is not null then return query select 'revocato'::text, null::text; return; end if;
  if i.used_at is not null then return query select 'usato'::text, null::text; return; end if;
  if i.expires_at <= now() then return query select 'scaduto'::text, null::text; return; end if;
  if p_email is not null and lower(trim(p_email)) <> lower(i.email) then return query select 'email_diversa'::text, null::text; return; end if;
  return query select 'ok'::text, i.email;
end;
$$;

-- Amministrazione: crea un invito (vale per quell'email, per 1–60 giorni) e restituisce il codice
create or replace function public.admin_signup_invite_create(p_email text, p_note text, p_days int default 14)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
begin
  if not public.is_platform_admin() then raise exception 'Non hai i permessi.'; end if;
  if p_email is null or lower(trim(p_email)) !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then raise exception 'Scrivi un''email valida.'; end if;
  insert into public.signup_invites (email, note, created_by, expires_at)
  values (lower(trim(p_email)), nullif(left(trim(coalesce(p_note, '')), 200), ''), auth.uid(), now() + make_interval(days => greatest(1, least(coalesce(p_days, 14), 60))))
  returning code into v_code;
  return v_code;
end;
$$;

create or replace function public.admin_signup_invites()
returns table (id uuid, code text, email text, note text, created_at timestamptz, expires_at timestamptz, used_at timestamptz, revoked_at timestamptz, state text)
language sql
security definer
set search_path = public
stable
as $$
  select i.id, i.code, i.email, i.note, i.created_at, i.expires_at, i.used_at, i.revoked_at,
         case when i.revoked_at is not null then 'revocato' when i.used_at is not null then 'usato'
              when i.expires_at <= now() then 'scaduto' else 'valido' end
  from public.signup_invites i
  where public.is_platform_admin()
  order by i.created_at desc
  limit 100;
$$;

create or replace function public.admin_signup_invite_revoke(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Non hai i permessi.'; end if;
  update public.signup_invites set revoked_at = now() where id = p_id and used_at is null and revoked_at is null;
end;
$$;

create or replace function public.admin_signup_set_invite_only(p_on boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Non hai i permessi.'; end if;
  update public.signup_settings set invite_only = coalesce(p_on, true) where id;
end;
$$;

revoke all on function public.signup_invite_gate() from public, anon, authenticated;
revoke all on function public.signup_invite_only() from public;
revoke all on function public.signup_invite_check(text, text) from public;
revoke all on function public.admin_signup_invite_create(text, text, int) from public, anon;
revoke all on function public.admin_signup_invites() from public, anon;
revoke all on function public.admin_signup_invite_revoke(uuid) from public, anon;
revoke all on function public.admin_signup_set_invite_only(boolean) from public, anon;
-- la pagina di registrazione le chiama senza accesso utente
grant execute on function public.signup_invite_only() to anon, authenticated;
grant execute on function public.signup_invite_check(text, text) to anon, authenticated;
grant execute on function public.admin_signup_invite_create(text, text, int) to authenticated;
grant execute on function public.admin_signup_invites() to authenticated;
grant execute on function public.admin_signup_invite_revoke(uuid) to authenticated;
grant execute on function public.admin_signup_set_invite_only(boolean) to authenticated;
