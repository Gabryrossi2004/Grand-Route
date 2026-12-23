\set ON_ERROR_STOP 1
-- Controlli sul tipo di account, che non si cambia da soli (0106)
do $$
declare C text := 'cccccccc-0000-0000-0000-000000000001'; E text := 'eeeeeeee-0000-0000-0000-000000000001'; r text; v_before text;
begin
  select concat_ws('|', email, created_at, is_professional, is_traveler, account_mode, referral_code) into v_before from public.profiles where id = C::uuid;
  r := ttest.as_user(C, 'aal2', format($q$update public.profiles set is_professional = true, is_traveler = true, account_mode = 'azienda',
    created_at = '2099-01-01', email = 'altra@example.com', referral_code = 'ffffffff', full_name = 'Nome Nuovo' where id = %L returning full_name$q$, C));
  perform ttest.expect(r = 'Nome Nuovo', 'Cliente: aggiorna il proprio nome come prima (' || r || ')');
  select concat_ws('|', email, created_at, is_professional, is_traveler, account_mode, referral_code) into r from public.profiles where id = C::uuid;
  perform ttest.expect(r = v_before, 'Cliente: tipo di account, email, data di iscrizione e codice invito restano quelli di prima');
  r := ttest.as_user(E, 'aal1', format($q$update public.profiles set agency_name = 'Agenzia Epsilon', is_professional = false where id = %L returning agency_name || '|' || is_professional$q$, E));
  perform ttest.expect(r = 'Agenzia Epsilon|true', 'Agenzia: salva i suoi dati, il tipo di account non cambia (' || r || ')');
  -- le funzioni del database continuano a cambiarlo
  r := ttest.as_user(E, 'aal1', $q$select public.set_account_mode('azienda')$q$);
  perform ttest.expect(r = 'ok' and (select account_mode from public.profiles where id = E::uuid) = 'azienda', 'Agenzia: passa ad azienda dalle Impostazioni (' || r || ')');
  perform ttest.as_user(E, 'aal1', $q$select public.set_account_mode('individuale')$q$);
  perform ttest.as_user(E, 'aal1', $q$select public.mark_current_user_as_client()::text$q$);
  perform ttest.expect((select not is_professional from public.profiles where id = E::uuid), 'Registrazione come cliente: funziona come prima');
  update public.profiles set is_professional = true, agency_name = null where id = E::uuid;
end $$;
