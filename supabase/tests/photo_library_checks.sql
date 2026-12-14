\set ON_ERROR_STOP 1
-- Controlli dell'archivio Grand Route delle foto (0101)
do $$
declare A text := 'aaaaaaaa-0000-0000-0000-000000000001'; C text := 'cccccccc-0000-0000-0000-000000000001';
  E text := 'eeeeeeee-0000-0000-0000-000000000001'; D text := 'dddddddd-0000-0000-0000-000000000001'; r text; n int;
  ph text := $j${"url":"https://images.unsplash.com/photo-1?ixid=x&w=1920","file":"unsplash:1","credit":"Mario · Unsplash","license":"Unsplash","source":"https://unsplash.com/@mario?utm_source=grand_route","track":"https://api.unsplash.com/photos/1/download"}$j$;
begin
  delete from public.photo_library;

  r := ttest.as_user(A, 'aal2', format($q$select public.photo_library_add(array['jordan petra','petra treasury'], %L::jsonb, 8)::text$q$, ph));
  perform ttest.expect(r = '2', 'Agenzia con viaggi: la foto entra sotto 2 posti (' || r || ')');
  r := ttest.as_user(A, 'aal2', format($q$select public.photo_library_add(array['jordan petra'], %L::jsonb, 6)::text$q$, ph));
  select chosen_count into n from public.photo_library where place = 'jordan petra';
  perform ttest.expect(n = 1, 'La stessa agenzia conta una volta sola (' || n || ')');
  select score into n from public.photo_library where place = 'jordan petra';
  perform ttest.expect(n = 8, 'Resta il voto più alto (' || n || ')');

  r := ttest.as_user(D, 'aal1', format($q$select public.photo_library_add(array['jordan petra'], %L::jsonb, 9)::text$q$, ph));
  perform ttest.expect(r = '0', 'Viaggiatore senza viaggi di agenzia: non scrive (' || r || ')');
  r := ttest.as_user(C, 'aal2', format($q$select public.photo_library_add(array['jordan petra'], %L::jsonb, 9)::text$q$, ph));
  perform ttest.expect(r = '0', 'Cliente: non scrive (' || r || ')');

  r := ttest.as_user(E, 'aal1', format($q$select public.photo_library_add(array['jordan petra'], %L::jsonb, null)::text$q$, ph));
  select chosen_count into n from public.photo_library where place = 'jordan petra';
  perform ttest.expect(n = 2, 'Un''altra agenzia con viaggi: la foto conta 2 (' || n || ')');

  r := ttest.as_user(A, 'aal2', $q$select public.photo_library_add(array['rome'], '{"url":"https://evil.example/x.jpg","file":"x"}'::jsonb, 9)::text$q$);
  select count(*) into n from public.photo_library where place = 'rome';
  perform ttest.expect(n = 0, 'Indirizzo non ammesso: non entra (' || r || ')');

  r := ttest.as_user(A, 'aal2', $q$insert into public.photo_library (place, file, url) values ('x', 'y', 'https://images.unsplash.com/z') returning 'scritta'$q$);
  perform ttest.expect(r like 'ERR%', 'Scrittura diretta dall''API rifiutata (' || r || ')');
  r := ttest.as_user(A, 'aal2', $q$select chosen_by::text from public.photo_library limit 1$q$);
  perform ttest.expect(r like 'ERR%', 'Quali agenzie l''hanno scelta non si legge (' || r || ')');
  r := ttest.as_user(E, 'aal1', $q$select count(*)::text from public.photo_library where place = 'petra treasury'$q$);
  perform ttest.expect(r = '1', 'Le foto dell''archivio si leggono da tutte le agenzie (' || r || ')');

  delete from public.photo_library;
end $$;
