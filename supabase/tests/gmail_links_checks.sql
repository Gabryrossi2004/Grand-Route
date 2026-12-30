\set ON_ERROR_STOP 1
-- 0120: la casella collegata la vede e la cancella solo la persona, e la chiave entra solo cifrata
do $$
declare
  E constant text := 'eeeeeeee-0000-0000-0000-000000000001';
  other uuid;
  r text;
begin
  select id into other from auth.users where id <> E::uuid limit 1;
  r := ttest.as_user(E, 'aal1', $q$insert into public.gmail_links (address, token) values ('io@gmail.com', 'enc:a:b:c') returning address$q$);
  perform ttest.expect((select count(*) = 1 from public.gmail_links where user_id = E::uuid), 'La propria casella si collega');
  r := ttest.as_user(E, 'aal1', $q$update public.gmail_links set token = 'in chiaro' returning address$q$);
  perform ttest.expect((select token = 'enc:a:b:c' from public.gmail_links where user_id = E::uuid), 'Una chiave non cifrata non entra');
  r := ttest.as_user(other::text, 'aal1', $q$select count(*)::text from public.gmail_links$q$);
  perform ttest.expect(r = '0', 'Un''altra persona non la vede (' || coalesce(r, 'niente') || ')');
  r := ttest.as_user(E, 'aal1', format($q$insert into public.gmail_links (user_id, address, token) values (%L, 'x@gmail.com', 'enc:a:b:c') returning address$q$, other));
  perform ttest.expect(not exists (select 1 from public.gmail_links where user_id = other), 'Non si collega una casella a nome di altri');
  perform ttest.expect(not has_table_privilege('anon', 'public.gmail_links', 'select'), 'Visitatore: nessun permesso');
  r := ttest.as_user(E, 'aal1', $q$delete from public.gmail_links returning address$q$);
  perform ttest.expect(not exists (select 1 from public.gmail_links), 'e si scollega');
end $$;
