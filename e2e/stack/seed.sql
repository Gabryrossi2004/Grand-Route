-- Dati in più per la copia di prova del sito (dopo supabase/tests/seed_mfa.sql): tutto inventato.
-- Nessun giro guidato all'apertura: coprirebbe le pagine (lo vede solo chi si registra durante le prove).
update public.profiles set onboarding_seen = true;
update public.profiles set agency_name='Viaggi Alfa', full_name='Giulia Verdi', terms_and_conditions='Condizioni di prova' where id='aaaaaaaa-0000-0000-0000-000000000001';
update public.profiles set full_name='Mario Rossi' where id='cccccccc-0000-0000-0000-000000000001';
update public.profiles set full_name='Lia Neri' where id='dddddddd-0000-0000-0000-000000000001';
insert into public.trip_days (id,trip_id,day_order,day_date,title) select ('d2d2d2d2-0000-0000-0000-00000000000'||g)::uuid,'71717171-0000-0000-0000-000000000001',g,current_date+30+g-1,(array['Tokyo','Tokyo e Asakusa','Verso Kyoto','Kyoto, templi e giardini','Nara e rientro a Kyoto'])[g] from generate_series(2,5) g;
insert into public.activities (trip_day_id,title,description,location,activity_order,activity_type,start_time,details) 
select ('d2d2d2d2-0000-0000-0000-00000000000'||g)::uuid, t, '<p>Descrizione di prova abbastanza lunga da occupare più righe, con <strong>grassetto</strong> e un elenco di cose da vedere lungo il percorso della giornata.</p>', l, o, ty, st::time, '{}'::jsonb from generate_series(2,5) g, (values ('Volo ITA Airways Roma Fiumicino – Tokyo Haneda con scalo a Francoforte','Tokyo',0,'volo','09:30'),('Visita guidata al tempio','Asakusa, Tokyo',1,'attivita','11:00'),('Hotel Gracery Shinjuku','Shinjuku, Tokyo',2,'alloggio','15:00'),('Cena kaiseki','Gion, Kyoto',3,'ristorante','20:00')) v(t,l,o,ty,st);
insert into public.trip_payments (trip_id,direction,amount,due_date) values ('71717171-0000-0000-0000-000000000001','incasso',1250.50,current_date+3) ;
insert into public.trip_services (trip_id,title,status,net_cost,sell_price) values ('71717171-0000-0000-0000-000000000001','Hotel Gracery Shinjuku','da_prenotare',800,1100);
insert into public.trip_checklist_items (trip_id,label) values ('71717171-0000-0000-0000-000000000001','Chiedere al cliente le preferenze sul posto in aereo e il numero della carta frequent flyer');
insert into public.trips (id,owner_id,public_slug,title,destination,start_date,end_date) values ('71717171-0000-0000-0000-000000000009','dddddddd-0000-0000-0000-000000000001','lisbona-test','Weekend a Lisbona','Portogallo',current_date+20,current_date+23);
insert into public.trip_days (trip_id,day_order,day_date,title) select '71717171-0000-0000-0000-000000000009',g,current_date+19+g,'Lisbona '||g from generate_series(1,3) g;
-- un viaggio dell'agenzia senza cliente, così nella scheda del cliente compare «Collega un viaggio»
insert into public.trips (owner_id,public_slug,title,destination) values ('aaaaaaaa-0000-0000-0000-000000000001','islanda-test','Islanda da assegnare','Islanda');
-- preventivi: uno inviato e fermo da 9 giorni (seconda agenzia), uno che il cliente approva durante le prove (prima agenzia)
insert into public.trips (id,owner_id,client_id,public_slug,title,destination,start_date,end_date,created_at,client_notified_at,price_mode,price_amount) values
 ('71717171-0000-0000-0000-000000000003','eeeeeeee-0000-0000-0000-000000000001','c1c1c1c1-0000-0000-0000-000000000002','norvegia-test','Norvegia in inverno','Norvegia',current_date+90,current_date+97,now()-interval '20 days',now()-interval '9 days','lordo',2400);
insert into public.trips (id,owner_id,client_id,public_slug,title,destination,start_date,end_date,price_mode,price_amount) values
 ('71717171-0000-0000-0000-000000000004','aaaaaaaa-0000-0000-0000-000000000001','c1c1c1c1-0000-0000-0000-000000000001','grecia-test','Isole greche','Grecia',current_date+150,current_date+160,'lordo',3100);
insert into public.trip_days (id,trip_id,day_order,day_date,title) select ('d4d4d4d4-0000-0000-0000-00000000000'||g)::uuid,'71717171-0000-0000-0000-000000000004',g,current_date+149+g,'Isole greche '||g from generate_series(1,3) g;
insert into public.activities (trip_day_id,title,location,activity_order) select ('d4d4d4d4-0000-0000-0000-00000000000'||g)::uuid,'Mare e taverne '||g,'Naxos',1 from generate_series(1,3) g;
-- la scheda paese del Giappone condivisa con un link
insert into public.sheet_shares (owner_id,country_code,token) values ('aaaaaaaa-0000-0000-0000-000000000001','JP','scheda-giappone-di-prova');
-- e quella di un paese sconsigliato, con l'avviso in cima
insert into public.sheet_shares (owner_id,country_code,token) values ('aaaaaaaa-0000-0000-0000-000000000001','SY','scheda-siria-di-prova');
-- e quella di un paese con solo alcune zone sconsigliate
insert into public.sheet_shares (owner_id,country_code,token) values ('aaaaaaaa-0000-0000-0000-000000000001','TH','scheda-thailandia-di-prova');
-- il link «presenta un amico» di un cliente
update public.clients set referral_code='a1b2c3d4e5f6' where id='c1c1c1c1-0000-0000-0000-000000000001';
-- servizi da riconfermare (seconda agenzia), in un giorno che nessun'altra prova guarda
insert into public.ops_rows (id,owner_id,service_date,client,supplier,pax,service,meeting_time,status) values
 ('0a0a0a0a-0000-4000-8000-000000000001','eeeeeeee-0000-0000-0000-000000000001','2027-03-10','Anna Bianchi','Transfer Oslo','2','Transfer aeroporto','08:30','confermato'),
 ('0a0a0a0a-0000-4000-8000-000000000002','eeeeeeee-0000-0000-0000-000000000001','2027-03-10','Anna Bianchi','Guide Bergen','2','Visita guidata','10:00','confermato');
-- lo stesso segreto dei lavori automatici che ha il sito (e2e/stack/env.sh)
update public.app_secrets set value='solo-per-le-prove' where key='cron_secret';
notify pgrst,'reload schema';

-- Preventivo rapido (tabella interna) dell'agenzia «Viaggi Alfa»
insert into public.quick_quotes (id, owner_id, title, client_name, notes, lines, rev) values
  ('71717171-0000-4000-8000-000000000113', 'aaaaaaaa-0000-0000-0000-000000000001', 'Weekend a Parigi', 'Mario Rossi', 'Chiedere la tassa di soggiorno',
   '[{"id":"a","label":"Hotel 2 notti","net":320,"gross":400,"pct":20,"calc":"pct"},{"id":"b","label":"Treno","net":180,"gross":200,"pct":10,"calc":"net"}]', '71717171-0000-4000-8000-0000000001a3');

-- Carta intestata: l'agenzia «Viaggi Alfa» ha già scritto i suoi contatti
update public.profiles set ai_preferences = coalesce(ai_preferences, '{}'::jsonb) || jsonb_build_object('print_contacts', E'Via di Esempio 12, 20100 Milano\n02 0000 0000')
where id = 'aaaaaaaa-0000-0000-0000-000000000001';

-- Una fattura emessa dalla guida di prova alla stessa agenzia
insert into public.network_invoices (id, seller_id, buyer_id, status, number, issue_date, due_date, imponibile, totale, netto, emitted_at, doc)
select '71717171-0000-4000-8000-000000000115', p.id, 'aaaaaaaa-0000-0000-0000-000000000001', 'emessa', '1/2026', '2026-12-01', '2027-12-31', 200, 200, 200, now(),
  '{"version":1,"regime":"RF19","bollo":false,"notes":null,"ritenuta":{"enabled":false,"rate":20,"type":"RT01","causale":"A"},"payment":{"method":"MP05","iban":null,"bank":null},
    "seller":{"name":"Marta Ferri","vat":"00000000000","address":"Via dei Fori Imperiali 10","postal_code":"00184","city":"Roma","province":"RM","country":"IT"},
    "buyer":{"name":"Viaggi Alfa","vat":"00000000000","address":"Via di Esempio 12","postal_code":"20100","city":"Milano","province":"MI","country":"IT"},
    "lines":[{"id":"a","kind":"servizio","description":"Visita guidata ai Musei Vaticani","quantity":1,"unit_price":200,"vat_rate":0,"natura":"N2.2","ritenuta":false}]}'::jsonb
from public.profiles p where p.email = 'demo-guida-roma@demo.grandroute.invalid';
