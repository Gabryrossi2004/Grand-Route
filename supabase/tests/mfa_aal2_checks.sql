\set ON_ERROR_STOP 1
-- Controlli puntuali sulla 0095 (database con la migrazione, dati di prova di seed.sql/seed2.sql e counter.sql)
create or replace function ttest.expect(p_ok boolean, p_desc text) returns void language plpgsql as $$
begin
  if not p_ok then raise exception 'FAIL  %', p_desc; end if;
  raise notice 'PASS  %', p_desc;
end $$;

create or replace function ttest.as_user(p_sub text, p_aal text, p_sql text) returns text language plpgsql as $$
declare v text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
  perform set_config('role', 'authenticated', true);
  begin
    execute p_sql into v;
    v := coalesce(nullif(v, ''), 'ok');
  exception when others then
    v := 'ERR: ' || sqlerrm;
  end;
  perform set_config('role', 'postgres', true);
  return v;
end $$;

do $$
declare A text := 'aaaaaaaa-0000-0000-0000-000000000001'; E text := 'eeeeeeee-0000-0000-0000-000000000001';
  C text := 'cccccccc-0000-0000-0000-000000000001'; r text; st jsonb;
begin
  -- scrittura
  r := ttest.as_user(A, 'aal1', $q$insert into public.clients (owner_id, full_name) values (auth.uid(), 'Intruso') returning 'scritto'$q$);
  perform ttest.expect(r like 'ERR%', 'Solo password: non si può aggiungere un cliente (' || r || ')');
  r := ttest.as_user(A, 'aal1', $q$with u as (update public.trips set title = 'Cambiato' returning 1) select count(*)::text from u$q$);
  perform ttest.expect(r = '0', 'Solo password: non si può modificare un viaggio (righe cambiate: ' || r || ')');
  r := ttest.as_user(A, 'aal1', $q$with u as (delete from public.trip_days returning 1) select count(*)::text from u$q$);
  perform ttest.expect(r = '0', 'Solo password: non si può cancellare nulla (righe cancellate: ' || r || ')');
  r := ttest.as_user(A, 'aal2', $q$insert into public.clients (owner_id, full_name) values (auth.uid(), 'Nuovo cliente') returning 'scritto'$q$);
  perform ttest.expect(r = 'scritto', 'Dopo il codice: si aggiunge un cliente come prima');
  r := ttest.as_user(E, 'aal1', $q$insert into public.clients (owner_id, full_name) values (auth.uid(), 'Cliente E') returning 'scritto'$q$);
  perform ttest.expect(r = 'scritto', 'Senza secondo passaggio: si aggiunge un cliente come prima');
  -- file
  r := ttest.as_user(A, 'aal1', $q$insert into storage.objects (bucket_id, name, owner) values ('test-bucket', 'x/y.jpg', auth.uid()) returning 'scritto'$q$);
  perform ttest.expect(r like 'ERR%', 'Solo password: non si carica un file');
  -- controllo prima di ogni richiesta all'API (funzioni rpc comprese)
  r := ttest.as_user(A, 'aal1', 'select public.mfa_check_request()::text');
  perform ttest.expect(r like 'ERR%codice%', 'Solo password: l''API rifiuta ogni richiesta, anche le funzioni (' || r || ')');
  r := ttest.as_user(C, 'aal1', 'select public.mfa_check_request()::text');
  perform ttest.expect(r like 'ERR%', 'Cliente con secondo passaggio, solo password: l''API rifiuta');
  r := ttest.as_user(A, 'aal2', 'select public.mfa_check_request()::text');
  perform ttest.expect(r = 'ok', 'Dopo il codice: l''API risponde come prima');
  r := ttest.as_user(E, 'aal1', 'select public.mfa_check_request()::text');
  perform ttest.expect(r = 'ok', 'Senza secondo passaggio: l''API risponde come prima');
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('role', 'anon', true);
  perform public.mfa_check_request();
  perform set_config('role', 'postgres', true);
  perform ttest.expect(true, 'Visitatore non collegato: l''API risponde come prima');
  -- funzione security definer chiamata direttamente (senza API) da chi ha solo la password: la regola delle tabelle non
  -- la ferma, per questo serve il controllo dell'API qui sopra
  -- interruttore professionisti: solo un amministratore dopo il codice
  r := ttest.as_user(E, 'aal1', 'select public.admin_set_mfa_required_pro(true)::text');
  perform ttest.expect(r like 'ERR%', 'Un non amministratore non può accendere l''obbligo');
  r := ttest.as_user(A, 'aal2', 'select public.admin_set_mfa_required_pro(true)::text');
  perform ttest.expect(r = 'ok' and public.mfa_pro_required(), 'L''amministratore (dopo il codice) accende l''obbligo per i professionisti');
  r := ttest.as_user(E, 'aal1', 'select public.mfa_check_request()::text');
  perform ttest.expect(r like 'ERR%', 'Obbligo acceso: professionista senza secondo passaggio rifiutato dall''API');
  r := ttest.as_user('dddddddd-0000-0000-0000-000000000001', 'aal1', 'select public.mfa_check_request()::text');
  perform ttest.expect(r = 'ok', 'Obbligo acceso: un viaggiatore senza secondo passaggio entra come prima');
  r := ttest.as_user(A, 'aal2', 'select public.admin_set_mfa_required_pro(false)::text');
  perform ttest.expect(not public.mfa_pro_required(), 'L''amministratore spegne l''obbligo');
  perform ttest.expect(exists (select 1 from public.admin_action_log where action in ('mfa_pro_on','mfa_pro_off')), 'Accensione e spegnimento finiscono nel registro delle azioni');
  -- stato per l'Amministrazione
  st := ttest.as_user(A, 'aal2', 'select public.mfa_guard_status()::text')::jsonb;
  perform ttest.expect((st->>'tables_missing')::int = 0 and (st->>'storage')::boolean and (st->>'pre_request')::boolean,
    'Stato: tutte le ' || (st->>'tables') || ' tabelle e i file protetti, controllo dell''API attivo');
  -- tabella nuova creata più avanti: la si vede «scoperta» finché non si rimette la regola
  create table public.ttest_nuova (id int primary key);
  alter table public.ttest_nuova enable row level security;
  st := ttest.as_user(A, 'aal2', 'select public.mfa_guard_status()::text')::jsonb;
  perform ttest.expect((st->>'tables_missing')::int = 1, 'Una tabella nuova senza regola viene segnalata');
  perform public.mfa_apply_rule();
  st := ttest.as_user(A, 'aal2', 'select public.mfa_guard_status()::text')::jsonb;
  perform ttest.expect((st->>'tables_missing')::int = 0, 'select public.mfa_apply_rule() la protegge');
  drop table public.ttest_nuova;
  -- la migrazione si può rieseguire
  perform ttest.expect(public.mfa_apply_rule() > 80, 'La regola si può rimettere più volte senza errori');
  raise notice 'Tutti i controlli puntuali superati';
end $$;
