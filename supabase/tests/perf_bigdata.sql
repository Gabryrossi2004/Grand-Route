-- Tanti dati per misurare i tempi: -- 30 agenzie x 40 viaggi x 10 giorni x 6 attività, 1 foto ogni 3 attività
do $$
declare ag uuid; tr uuid; cl uuid; dy uuid; ac uuid; i int; j int; k int; m int;
begin
  for i in 1..30 loop
    ag := gen_random_uuid();
    insert into auth.users (instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
    values ('00000000-0000-0000-0000-000000000000',ag,'authenticated','authenticated','big'||i||'@test.it','',now(),'{}','{"business_kind":"agenzia"}',now(),now());
    update public.profiles set is_professional=true, is_traveler=false, business_kind='agenzia' where id=ag;
    for j in 1..40 loop
      cl := gen_random_uuid();
      insert into public.clients (id, owner_id, full_name) values (cl, ag, 'Cliente '||i||'-'||j);
      tr := gen_random_uuid();
      insert into public.trips (id, owner_id, client_id, title, public_slug, is_published) values (tr, ag, cl, 'Viaggio '||j, 'big-'||i||'-'||j, j % 3 = 0);
      for k in 1..10 loop
        dy := gen_random_uuid();
        insert into public.trip_days (id, trip_id, day_order, title) values (dy, tr, k, 'Giorno '||k);
        for m in 1..6 loop
          ac := gen_random_uuid();
          insert into public.activities (id, trip_day_id, title, activity_order) values (ac, dy, 'Attività '||m, m);
          if m % 3 = 0 then insert into public.activity_photos (activity_id, url, file_path) values (ac, 'https://x/'||ac, 'x/'||ac||'.jpg'); end if;
        end loop;
      end loop;
    end loop;
  end loop;
end $$;
-- the test agency A gets 40 more trips like the others (its first trip is the Giappone one)
analyze;
