-- Dati di prova per i test della verifica in due passaggi (0095): amministratore/agenzia A e cliente C con secondo
-- passaggio attivo, agenzia E e viaggiatore D senza; profili di prova della Rete; funzione ttest.visible che conta le righe
-- visibili di ogni tabella per un ruolo e un token.
\set ON_ERROR_STOP 1
-- admin
update public.signup_settings set invite_only = false;
insert into auth.users (instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
values ('00000000-0000-0000-0000-000000000000','aaaaaaaa-0000-0000-0000-000000000001','authenticated','authenticated','admin@test.it','',now(),'{}','{"business_kind":"agenzia","full_name":"Admin"}',now(),now());
update public.profiles set is_professional = true, is_traveler = false, business_kind = 'agenzia' where id = 'aaaaaaaa-0000-0000-0000-000000000001';
insert into public.platform_admins (user_id) values ('aaaaaaaa-0000-0000-0000-000000000001');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated","aal":"aal2"}', false);
select public.admin_demo_create();
select public.admin_demo_add_families();
reset role;
-- client user (has an account linked to an agency client card) and a traveler
insert into auth.users (instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at) values
 ('00000000-0000-0000-0000-000000000000','cccccccc-0000-0000-0000-000000000001','authenticated','authenticated','cliente@test.it','',now(),'{}','{}',now(),now()),
 ('00000000-0000-0000-0000-000000000000','dddddddd-0000-0000-0000-000000000001','authenticated','authenticated','viaggiatore@test.it','',now(),'{}','{"account_kind":"traveler"}',now(),now()),
 ('00000000-0000-0000-0000-000000000000','eeeeeeee-0000-0000-0000-000000000001','authenticated','authenticated','agenzia2@test.it','',now(),'{}','{"business_kind":"agenzia"}',now(),now());
update public.profiles set is_professional=false, is_traveler=false where id='cccccccc-0000-0000-0000-000000000001';
update public.profiles set is_professional=false, is_traveler=true where id='dddddddd-0000-0000-0000-000000000001';
update public.profiles set is_professional=true, is_traveler=false, business_kind='agenzia' where id='eeeeeeee-0000-0000-0000-000000000001';
insert into public.clients (id, owner_id, full_name, email, user_id) values
 ('c1c1c1c1-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','Mario Rossi','cliente@test.it','cccccccc-0000-0000-0000-000000000001'),
 ('c1c1c1c1-0000-0000-0000-000000000002','eeeeeeee-0000-0000-0000-000000000001','Anna Bianchi','anna@test.it',null);
insert into public.trips (id, owner_id, client_id, title, destination, public_slug, is_published, start_date, end_date) values
 ('71717171-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','c1c1c1c1-0000-0000-0000-000000000001','Giappone','Giappone','giappone-test',true, current_date+30, current_date+40),
 ('71717171-0000-0000-0000-000000000002','eeeeeeee-0000-0000-0000-000000000001','c1c1c1c1-0000-0000-0000-000000000002','Perù','Perù','peru-test',false, current_date+60, current_date+70);
insert into public.trip_days (id, trip_id, day_order, title) values
 ('d1d1d1d1-0000-0000-0000-000000000001','71717171-0000-0000-0000-000000000001',1,'Tokyo'),
 ('d1d1d1d1-0000-0000-0000-000000000002','71717171-0000-0000-0000-000000000002',1,'Lima');
insert into public.activities (trip_day_id, title) values ('d1d1d1d1-0000-0000-0000-000000000001','Shibuya'),('d1d1d1d1-0000-0000-0000-000000000002','Miraflores');
insert into public.trip_messages (trip_id, author_id, author_role, body) values ('71717171-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','client','Ciao!');
insert into public.help_questions (user_id, question) values ('aaaaaaaa-0000-0000-0000-000000000001','Come funziona?'), ('dddddddd-0000-0000-0000-000000000001','Domanda viaggiatore');
insert into storage.buckets (id, name) values ('test-bucket','test-bucket') on conflict do nothing;
insert into storage.objects (bucket_id, name, owner) values ('test-bucket','aaaaaaaa-0000-0000-0000-000000000001/a.jpg','aaaaaaaa-0000-0000-0000-000000000001');
create schema if not exists ttest;
grant usage on schema ttest to anon, authenticated;
create or replace function ttest.visible(p_role text, p_claims text) returns table(tbl text, n text) language plpgsql as $$
declare r record; v bigint;
begin
  for r in select 'public' s, c.relname t from pg_class c join pg_namespace ns on ns.oid=c.relnamespace where ns.nspname='public' and c.relkind in ('r','p') and c.relname not in ('security_settings', 'storage_trash')
           union all select 'storage','objects' order by 1,2 loop
    perform set_config('request.jwt.claims', p_claims, true);
    perform set_config('role', p_role, true);
    begin
      execute format('select count(*) from %I.%I', r.s, r.t) into v;
      tbl := r.s||'.'||r.t; n := v::text;
    exception when others then
      tbl := r.s||'.'||r.t; n := 'ERR';
    end;
    perform set_config('role', 'postgres', true);
    return next;
  end loop;
end $$;
-- factors: admin agency and the client have a second step
insert into auth.mfa_factors (user_id, status) values ('aaaaaaaa-0000-0000-0000-000000000001','verified'),('cccccccc-0000-0000-0000-000000000001','verified')
  on conflict do nothing;

-- Funzioni di supporto dei controlli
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

