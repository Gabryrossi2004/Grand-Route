\set ON_ERROR_STOP 1
-- Controlli della pulizia dei file (0097)
do $$
declare A text := 'aaaaaaaa-0000-0000-0000-000000000001'; r text; n int;
begin
  -- si riparte puliti se il controllo è già stato eseguito
  delete from public.trips where id in ('99999999-0000-0000-0000-000000000001', '99999999-0000-0000-0000-000000000002');
  delete from public.activity_templates where title = 'Modello';
  delete from public.storage_trash;
end $$;
do $$
declare A text := 'aaaaaaaa-0000-0000-0000-000000000001'; r text; n int;
begin
  -- dati: viaggio con documento, foto e copertina; una variante con la stessa copertina; un modello che usa una foto
  insert into public.trips (id, owner_id, title, public_slug, cover_image_url) values
    ('99999999-0000-0000-0000-000000000001', A::uuid, 'Da eliminare', 'del-1', 'https://x.supabase.co/storage/v1/object/public/public-assets/' || A || '/trips/9/cover.jpg'),
    ('99999999-0000-0000-0000-000000000002', A::uuid, 'Variante', 'del-2', 'https://x.supabase.co/storage/v1/object/public/public-assets/' || A || '/trips/9/cover.jpg');
  insert into public.trip_days (id, trip_id, day_order) values ('99999999-0000-0000-0000-0000000000d1', '99999999-0000-0000-0000-000000000001', 1);
  insert into public.activities (id, trip_day_id, title) values
    ('99999999-0000-0000-0000-0000000000a1', '99999999-0000-0000-0000-0000000000d1', 'Con foto'),
    ('99999999-0000-0000-0000-0000000000a2', '99999999-0000-0000-0000-0000000000d1', 'Con foto usata da un modello');
  insert into public.activity_photos (activity_id, url, file_path) values
    ('99999999-0000-0000-0000-0000000000a1', 'https://x/storage/v1/object/public/public-assets/' || A || '/activities/a1/f.jpg', A || '/activities/a1/f.jpg'),
    ('99999999-0000-0000-0000-0000000000a2', 'https://x/storage/v1/object/public/public-assets/' || A || '/activities/a2/g.jpg', A || '/activities/a2/g.jpg');
  insert into public.documents (trip_id, file_name, file_path) values ('99999999-0000-0000-0000-000000000001', 'v.pdf', A || '/trips/9/voucher.pdf');
  insert into public.activity_templates (owner_id, title, cover_photo_url)
    values (A::uuid, 'Modello', 'https://x/storage/v1/object/public/public-assets/' || A || '/activities/a2/g.jpg');

  delete from public.trips where id = '99999999-0000-0000-0000-000000000001';
  select count(*) into n from public.storage_trash where owner_id = A::uuid;
  perform ttest.expect(n = 4, 'Eliminato un viaggio: documento, 2 foto e copertina in lista (' || n || ')');

  r := ttest.as_user(A, 'aal2', 'select string_agg(path, '','' order by path) from public.my_storage_trash(2, null)');
  perform ttest.expect(r = 'ok', 'Appena eliminati non si toccano (tempo per «Annulla»)');
  r := ttest.as_user(A, 'aal2', $q$select string_agg(path, ',' order by path) from public.my_storage_trash(2, array['$q$ || A || $q$/trips/9/voucher.pdf','$q$ || A || $q$/activities/a1/f.jpg','$q$ || A || $q$/activities/a2/g.jpg','$q$ || A || $q$/trips/9/cover.jpg'])$q$);
  perform ttest.expect(r = A || '/activities/a1/f.jpg,' || A || '/trips/9/voucher.pdf',
    'Da togliere solo documento e foto: la copertina serve alla variante, la foto al modello (' || r || ')');
  select count(*) into n from public.storage_trash where owner_id = A::uuid;
  perform ttest.expect(n = 2, 'I file ancora usati escono dalla lista senza essere toccati');
  r := ttest.as_user('eeeeeeee-0000-0000-0000-000000000001', 'aal1', 'select count(*)::text from public.my_storage_trash(0, null)');
  perform ttest.expect(r = '0', 'Un''altra agenzia non vede i file in lista di questa');
  r := ttest.as_user(A, 'aal2', 'select public.my_storage_trash_done(array[' || (select string_agg(id::text, ',') from public.storage_trash) || ']::bigint[])::text');
  perform ttest.expect(r = 'ok', 'L''agenzia segna i file tolti (' || r || ')');
  select count(*) into n from public.storage_trash where owner_id = A::uuid;
  perform ttest.expect(n = 0, 'Dopo la pulizia la lista è vuota');
  r := ttest.as_user(A, 'aal2', 'select count(*)::text from public.storage_trash');
  perform ttest.expect(r like 'ERR%' or r = '0', 'La lista non si legge direttamente dall''API');
  raise notice 'Controlli della pulizia dei file superati';
end $$;
