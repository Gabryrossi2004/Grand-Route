\set ON_ERROR_STOP 1
-- Controlli sul collegamento cliente-account quando due schede hanno la stessa email (0107)
do $$
declare U text := 'cccccccc-0000-0000-0000-000000000001'; A uuid := 'eeeeeeee-0000-0000-0000-000000000001'; v_mail text; a1 uuid; a2 uuid; n int;
begin
  select email into v_mail from auth.users where id = U::uuid;
  insert into public.clients (owner_id, full_name, email, created_at) values (A, 'Moglie', upper(v_mail), now() - interval '2 days') returning id into a1;
  insert into public.clients (owner_id, full_name, email) values (A, 'Marito', v_mail) returning id into a2;
  perform set_config('request.jwt.claims', json_build_object('sub', U, 'email', v_mail, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  perform set_config('request.jwt.claim.sub', U, true);
  perform public.claim_client_profiles();
  select count(*) into n from public.clients where owner_id = A and user_id = U::uuid;
  perform ttest.expect(n = 1 and (select user_id from public.clients where id = a1) = U::uuid, 'Due schede con la stessa email: si collega la più vecchia, senza errori');
  perform public.claim_client_profiles();
  select count(*) into n from public.clients where owner_id = A and user_id = U::uuid;
  perform ttest.expect(n = 1, 'Al secondo accesso non cambia nulla');
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
  delete from public.clients where id in (a1, a2);
end $$;
