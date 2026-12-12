-- 0097 — Verifica in due passaggi anche nel database (BLOCCANTE PRIMA DEL LANCIO, richiesta di Gabriele del 01/12)
--
-- Perché: il controllo del codice dell'app di autenticazione oggi vale solo per le pagine del sito. Chi conosce la password
-- di un account con il secondo passaggio attivo potrebbe parlare direttamente con l'API del database (con la chiave pubblica
-- del sito) e leggere i dati senza mai scrivere il codice. Questa migrazione chiude la porta nel database stesso.
--
-- La regola (funzione public.mfa_ok):
--   * nessun utente collegato (visitatori, server con la chiave di servizio, registrazione)          → come prima
--   * sessione che ha già superato il secondo passaggio (token con aal = 'aal2')                      → come prima
--   * account con un secondo passaggio attivo ma sessione senza codice (aal1)                         → NESSUN DATO
--   * interruttore «obbligatoria per i professionisti» acceso (Amministrazione) e professionista
--     senza secondo passaggio                                                                         → NESSUN DATO
--     (di base è SPENTO: si accende insieme alla variabile Vercel MFA_REQUIRED_PRO=1)
--
-- Dove vale:
--   1. regola «restrictive» mfa_aal2 su TUTTE le tabelle di public e su storage.objects (file): vale anche per Realtime e
--      Storage, che non passano dall'API delle tabelle;
--   2. controllo prima di ogni richiesta all'API (PostgREST db_pre_request): blocca anche le funzioni richiamabili
--      dall'esterno (rpc), comprese quelle «security definer» che non guardano le regole delle tabelle.
--
-- IMPORTANTE per le prossime migrazioni: chi crea una tabella nuova in public deve chiudere la migrazione con
--   select public.mfa_apply_rule();
-- (Amministrazione → «Da fare prima del lancio» mostra quante tabelle ne sono senza.)
--
-- Prima di eseguirla: pubblicare il codice del sito che la accompagna (accesso che chiede il codice PRIMA di leggere i dati).
-- Per toglierla in emergenza: vedi in fondo.

-- ———————————————————————————— impostazioni ————————————————————————————
create table if not exists public.security_settings (
  id boolean primary key default true check (id),
  mfa_required_pro boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.security_settings (id) values (true) on conflict (id) do nothing;
alter table public.security_settings enable row level security;
-- nessuna regola di lettura: si legge e si cambia solo con le funzioni qui sotto
revoke all on public.security_settings from anon, authenticated;

create or replace function public.mfa_pro_required()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select s.mfa_required_pro from public.security_settings s where s.id), false);
$$;

-- ———————————————————————————— la regola ————————————————————————————
create or replace function public.mfa_ok()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  -- nessun utente collegato: visitatori, chiave di servizio, registrazione, cron
  if v_uid is null then return true; end if;
  -- ha già scritto il codice in questa sessione
  if coalesce(auth.jwt() ->> 'aal', '') = 'aal2' then return true; end if;
  -- ha un secondo passaggio attivo ma non l'ha superato
  if exists (select 1 from auth.mfa_factors f where f.user_id = v_uid and f.status = 'verified') then return false; end if;
  -- obbligatorio per i professionisti e questo professionista non l'ha ancora attivato
  if public.mfa_pro_required()
     and exists (select 1 from public.profiles p
                 where p.id = v_uid and coalesce(p.is_professional, false) and not coalesce(p.is_traveler, false)) then
    return false;
  end if;
  return true;
end;
$$;

revoke all on function public.mfa_pro_required() from public;
revoke all on function public.mfa_ok() from public;
grant execute on function public.mfa_pro_required() to anon, authenticated, service_role;
grant execute on function public.mfa_ok() to anon, authenticated, service_role;

-- Mette (o rimette) la regola su ogni tabella di public e su storage.objects. Si può eseguire più volte.
create or replace function public.mfa_apply_rule()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  n integer := 0;
begin
  for r in
    select c.relname
    from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
    where ns.nspname = 'public' and c.relkind in ('r', 'p')
  loop
    execute format('drop policy if exists mfa_aal2 on public.%I', r.relname);
    execute format(
      'create policy mfa_aal2 on public.%I as restrictive for all to authenticated using ((select public.mfa_ok())) with check ((select public.mfa_ok()))',
      r.relname);
    n := n + 1;
  end loop;
  -- file (foto, documenti, copertine…)
  execute 'drop policy if exists mfa_aal2 on storage.objects';
  execute 'create policy mfa_aal2 on storage.objects as restrictive for all to authenticated using ((select public.mfa_ok())) with check ((select public.mfa_ok()))';
  return n;
end;
$$;
revoke all on function public.mfa_apply_rule() from public, anon, authenticated;

select public.mfa_apply_rule();

-- ———————————————————————————— funzioni richiamabili dall'esterno ————————————————————————————
-- PostgREST la esegue prima di ogni richiesta (tabelle, viste e rpc), con il ruolo e il token di chi chiama.
create or replace function public.mfa_check_request()
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if not public.mfa_ok() then
    raise exception 'Serve il codice della verifica in due passaggi.'
      using errcode = '42501', hint = 'mfa_required';
  end if;
end;
$$;
revoke all on function public.mfa_check_request() from public;
grant execute on function public.mfa_check_request() to anon, authenticated, service_role;

alter role authenticator set pgrst.db_pre_request = 'public.mfa_check_request';
notify pgrst, 'reload config';

-- ———————————————————————————— Amministrazione ————————————————————————————
-- Interruttore «obbligatoria per i professionisti» (va acceso insieme a MFA_REQUIRED_PRO=1 su Vercel)
create or replace function public.admin_set_mfa_required_pro(p_on boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Non hai i permessi.'; end if;
  update public.security_settings set mfa_required_pro = coalesce(p_on, false), updated_at = now() where id;
  perform public.admin_log_write(case when coalesce(p_on, false) then 'mfa_pro_on' else 'mfa_pro_off' end, null,
    'Secondo passaggio obbligatorio per i professionisti (database)', null);
end;
$$;
revoke all on function public.admin_set_mfa_required_pro(boolean) from public, anon;
grant execute on function public.admin_set_mfa_required_pro(boolean) to authenticated;

-- Stato della protezione, per la scheda «Da fare prima del lancio»
create or replace function public.mfa_guard_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_pre text;
begin
  if not public.is_platform_admin() then raise exception 'Non hai i permessi.'; end if;
  select s.cfg into v_pre
  from pg_db_role_setting d, unnest(d.setconfig) as s(cfg)
  where d.setrole = 'authenticator'::regrole and s.cfg like 'pgrst.db_pre_request=%'
  limit 1;
  return jsonb_build_object(
    'pre_request', coalesce(v_pre = 'pgrst.db_pre_request=public.mfa_check_request', false),
    'pros_required', public.mfa_pro_required(),
    'tables', (select count(*) from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
               where ns.nspname = 'public' and c.relkind in ('r', 'p')),
    'tables_missing', (select count(*) from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
                       where ns.nspname = 'public' and c.relkind in ('r', 'p')
                         and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname
                                         and p.policyname = 'mfa_aal2' and p.permissive = 'RESTRICTIVE')),
    'storage', exists (select 1 from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects'
                         and p.policyname = 'mfa_aal2' and p.permissive = 'RESTRICTIVE')
  );
end;
$$;
revoke all on function public.mfa_guard_status() from public, anon;
grant execute on function public.mfa_guard_status() to authenticated;

-- ———————————————————————————— per togliere tutto in emergenza ————————————————————————————
-- alter role authenticator reset pgrst.db_pre_request; notify pgrst, 'reload config';
-- do $$ declare r record; begin
--   for r in select schemaname, tablename from pg_policies where policyname = 'mfa_aal2' loop
--     execute format('drop policy mfa_aal2 on %I.%I', r.schemaname, r.tablename);
--   end loop; end $$;
