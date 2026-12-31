\set ON_ERROR_STOP 1
-- Controlli sull'email del profilo, che segue quella di accesso (0121)
do $$
declare C uuid := 'cccccccc-0000-0000-0000-000000000001'; mail text; others text; r text;
begin
  select email into mail from auth.users where id = C;
  select jsonb_agg(email order by id)::text into others from public.profiles where id <> C;
  update auth.users set email = 'nuova@esempio.it' where id = C;
  perform ttest.expect((select email from public.profiles where id = C) = 'nuova@esempio.it', 'Cambiata l''email di accesso, il profilo la segue');
  perform ttest.expect((select jsonb_agg(email order by id)::text from public.profiles where id <> C) = others, 'Gli altri profili non cambiano');
  update auth.users set raw_user_meta_data = raw_user_meta_data where id = C;
  perform ttest.expect((select email from public.profiles where id = C) = 'nuova@esempio.it', 'Un altro aggiornamento dell''account non la tocca');
  r := ttest.as_user(C::text, 'aal2', format($q$update public.profiles set email = 'finta@esempio.it' where id = %L returning email$q$, C));
  perform ttest.expect(r = 'nuova@esempio.it', 'A mano non si cambia nemmeno adesso (' || r || ')');
  r := ttest.as_user(C::text, 'aal2', $q$select public.sync_profile_email()::text$q$);
  perform ttest.expect(r like 'ERR%', 'La funzione non si chiama da fuori (' || r || ')');
  update auth.users set email = mail where id = C;
  perform ttest.expect((select email from public.profiles where id = C) = mail, 'e tornando indietro torna quella di prima');
end $$;
