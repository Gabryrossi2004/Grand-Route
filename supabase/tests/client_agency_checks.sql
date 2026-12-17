\set ON_ERROR_STOP 1
-- Controlli del profilo dell'agenzia visto dal cliente (0104)
do $$
declare A text := 'aaaaaaaa-0000-0000-0000-000000000001'; C text := 'cccccccc-0000-0000-0000-000000000001';
  E text := 'eeeeeeee-0000-0000-0000-000000000001'; D text := 'dddddddd-0000-0000-0000-000000000001'; r text;
begin
  update public.profiles set agency_name = 'Viaggi Alfa', emergency_phone = '+39 333 1111111', brand_color = '#123456',
    terms_and_conditions = 'Condizioni Alfa', ai_rules = 'regola interna',
    ai_preferences = '{"client_topics":"paese,consigli","client_guide":"Guida per i clienti","avatar_style":"classico","tone":"cordiale","ops_auto":"on","subject":"oggetto interno"}'::jsonb
  where id = A::uuid;

  r := ttest.as_user(C, 'aal2', format($q$select count(*)::text from public.profiles where id = %L$q$, A));
  perform ttest.expect(r = '0', 'Cliente: la riga intera del profilo dell''agenzia non si legge più (' || r || ')');
  r := ttest.as_user(C, 'aal2', format($q$select concat_ws('|', agency_name, emergency_phone, brand_color, terms_and_conditions) from public.my_agency_profiles() where id = %L$q$, A));
  perform ttest.expect(r = 'Viaggi Alfa|+39 333 1111111|#123456|Condizioni Alfa', 'Cliente: legge nome, telefono d''emergenza, colore e condizioni (' || r || ')');
  r := ttest.as_user(C, 'aal2', format($q$select concat_ws('|', coalesce(email, '-'), coalesce(ai_rules, '-'), coalesce(referral_code, '-'), coalesce(ai_plan, '-')) from public.my_agency_profiles() where id = %L$q$, A));
  perform ttest.expect(r = '-|-|-|-', 'Cliente: email, regole di Zefiro, codice invito e pacchetto restano vuoti (' || r || ')');
  r := ttest.as_user(C, 'aal2', format($q$select string_agg(k, ',' order by k) from public.my_agency_profiles() p, jsonb_object_keys(p.ai_preferences) k where p.id = %L$q$, A));
  perform ttest.expect(r = 'avatar_style,client_guide,client_topics,tone', 'Cliente: delle preferenze di Zefiro solo quelle per lo Zefiro del cliente (' || r || ')');
  r := ttest.as_user(C, 'aal2', format($q$select count(*)::text from public.my_agency_profiles() where id <> %L$q$, A));
  perform ttest.expect(r = '0', 'Cliente: nessun''altra agenzia (' || r || ')');
  r := ttest.as_user(C, 'aal1', $q$select count(*)::text from public.my_agency_profiles()$q$);
  perform ttest.expect(r = '0', 'Cliente con secondo passaggio ma solo password: niente (' || r || ')');
  r := ttest.as_user(D, 'aal1', $q$select count(*)::text from public.my_agency_profiles()$q$);
  perform ttest.expect(r = '0', 'Chi non è cliente: niente (' || r || ')');
  r := ttest.as_user(E, 'aal1', $q$select count(*)::text from public.my_agency_profiles()$q$);
  perform ttest.expect(r = '0', 'Un''altra agenzia: niente (' || r || ')');
  r := ttest.as_user(A, 'aal2', format($q$select ai_rules from public.profiles where id = %L$q$, A));
  perform ttest.expect(r = 'regola interna', 'Agenzia: legge il proprio profilo intero come prima (' || r || ')');

  update public.profiles set ai_rules = null, ai_preferences = '{}'::jsonb, terms_and_conditions = null where id = A::uuid;
end $$;
