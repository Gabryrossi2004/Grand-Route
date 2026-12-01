-- 0085: profili di prova per le nuove famiglie di fornitori (barche, cibo e vino, natura e sport, cultura,
-- guide, dove stare e mangiare, foto e assistenza). Si creano dal pulsante «Crea profili di prova» in Amministrazione
-- (dopo quelli di base) e si tolgono insieme agli altri: hanno la stessa email finale @demo.grandroute.invalid.
-- Serve aver eseguito prima 0084.

create or replace function public.admin_demo_add_families()
returns int
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  r record;
  v_id uuid;
  i int := 0;
begin
  if not public.is_platform_admin() then raise exception 'Non hai i permessi.'; end if;

  for r in
    select * from (values
      ('barca-sardegna', 'barche', 'Blu Charter Sardegna', 'Società a responsabilità limitata', 'IT', 'Olbia', 'SS', '07026', 'Molo Brin 1', '+39 0789 000 101',
       'Charter e gite in Costa Smeralda con skipper e marinaio, per gruppi e famiglie. Partenze da Olbia e La Maddalena, aperitivo al tramonto e soste per il bagno.',
       array['IT'], array['Italiano','Inglese','Francese'], array['Noleggio con skipper','Vela','Isole e arcipelaghi','Famiglie'],
       '{"service_type":"Noleggio con skipper","boat_types":["Barca a vela","Catamarano"],"boats_count":"4","max_guests":"10","cabins":"4","departure_port":"Porto di Olbia","crew":"Skipper e marinaio","rental_unit":["Giornata intera","Più giorni o settimana"],"season":"aprile – ottobre","weather":"Si rimanda o si cambia percorso, secondo contratto","suitable":["Famiglie con bambini","Gruppi numerosi"],"ins_company":"DEMO Assicurazioni","ins_policy":"DEMO-B1","ins_expiry":"2027-12-31","license_number":"DEMO"}'::jsonb),
      ('gulet-croazia', 'barche', 'Adriatic Gulet Charter', 'Società a responsabilità limitata', 'HR', 'Spalato', null, '21000', 'Obala Lazareta 10', '+385 21 000 102',
       'Crociere di una settimana tra le isole dalmate a bordo di caicchi in legno con equipaggio completo e cuoco di bordo. Per gruppi di amici, famiglie e incentive.',
       array['HR','ME'], array['Inglese','Italiano'], array['Charter di più giorni','Lusso','Isole e arcipelaghi','Gruppi'],
       '{"service_type":"Charter di più giorni","boat_types":["Caicco / gulet"],"boats_count":"3","max_guests":"12","cabins":"6","departure_port":"Porto di Spalato","crew":"Equipaggio completo (cuoco, hostess…)","rental_unit":["Più giorni o settimana"],"season":"maggio – settembre","weather":"Itinerario modificato in base al vento","suitable":["Gruppi numerosi"],"ins_company":"DEMO Assicurazioni","ins_policy":"DEMO-B2","ins_expiry":"2027-12-31"}'::jsonb),
      ('tartufo-langhe', 'cibo_vino', 'Tartufi e Colline di Alba', 'Ditta individuale', 'IT', 'Alba', 'CN', '12051', 'Strada Vecchia 7', '+39 0173 000 103',
       'Caccia al tartufo con cane e cavatore nei boschi delle Langhe e del Roero, seguita da un pranzo con piatti al tartufo e vini del territorio. Per piccoli gruppi.',
       array['IT'], array['Italiano','Inglese'], array['Caccia al tartufo (truffle hunt)','Tartufo','Vino','Cucina regionale'],
       '{"service_type":"Caccia al tartufo (truffle hunt)","activity_area":"Langhe e Roero","offer":"Caccia con cane e cavatore, pranzo con piatti al tartufo e vini locali","group_min":"2","group_max":"8","duration":"4 ore","season":"Tartufo bianco da ottobre a dicembre, nero tutto l''anno","diets":["Vegetariano","Senza glutine","Allergie gestite su richiesta"],"suitable":["Famiglie con bambini"],"hygiene":"DEMO"}'::jsonb),
      ('cantina-barolo', 'cibo_vino', 'Cantina del Barolo Rossi', 'Società a responsabilità limitata', 'IT', 'Barolo', 'CN', '12060', 'Via Roma 22', '+39 0173 000 104',
       'Cantina storica a conduzione familiare: visita ai vigneti e alla cantina, degustazione guidata di cinque vini con salumi e formaggi. Accogliamo anche gruppi di agenzia.',
       array['IT'], array['Italiano','Inglese','Tedesco'], array['Cantina (visita e degustazione)','Vino','Gruppi','Lusso'],
       '{"service_type":"Cantina (visita e degustazione)","activity_area":"Barolo (CN)","offer":"Visita ai vigneti e alla cantina, degustazione di 5 vini con salumi e formaggi","group_max":"25","duration":"2 ore","season":"Tutto l''anno, vendemmia a settembre","diets":["Vegetariano","Senza glutine"],"suitable":["Gruppi numerosi","Persone con mobilità ridotta"]}'::jsonb),
      ('cooking-bologna', 'cibo_vino', 'Cooking class da Nonna Rita', 'Ditta individuale', 'IT', 'Bologna', 'BO', '40121', 'Via Galliera 40', '+39 051 000 105',
       'Lezioni di pasta fresca all''uovo nella mia casa in centro: tortellini, tagliatelle e lasagne, poi pranzo insieme con quello che abbiamo preparato.',
       array['IT'], array['Italiano','Inglese'], array['Cooking class','Pasta fresca','Famiglie','Privato'],
       '{"service_type":"Cooking class","activity_area":"Bologna centro","venue":"Nel mio spazio","offer":"Pasta fresca all''uovo e pranzo con i piatti preparati","group_max":"10","duration":"3 ore","diets":["Vegetariano","Senza lattosio","Allergie gestite su richiesta"],"suitable":["Famiglie con bambini"]}'::jsonb),
      ('chef-roma', 'cibo_vino', 'Chef Luca a casa tua', 'Libero professionista', 'IT', 'Roma', 'RM', '00153', 'Via Marmorata 15', '+39 06 000 106',
       'Chef privato per cene e pranzi in villa o appartamento: cucina romana e di mare con spesa, preparazione e pulizia incluse. Menu su misura anche per diete speciali.',
       array['IT'], array['Italiano','Inglese'], array['Chef privato a casa','Cucina regionale','Lusso','Privato'],
       '{"service_type":"Chef privato a casa","activity_area":"Roma e dintorni","venue":"A casa del cliente o nella sua struttura","offer":"Menu su misura con spesa e pulizia incluse","group_max":"12","diets":["Vegetariano","Vegano","Senza glutine","Allergie gestite su richiesta"],"hygiene":"DEMO"}'::jsonb),
      ('trekking-dolomiti', 'natura_sport', 'Passi Alti Dolomiti', 'Società a responsabilità limitata', 'IT', 'Cortina d''Ampezzo', 'BL', '32043', 'Corso Italia 30', '+39 0436 000 107',
       'Escursioni a piedi nelle Dolomiti con guida ambientale: passeggiate facili per famiglie e giornate più impegnative, per piccoli gruppi.',
       array['IT'], array['Italiano','Inglese','Tedesco'], array['Escursioni a piedi e trekking','Trekking','Montagna','Fauna e natura'],
       '{"service_type":"Escursioni a piedi e trekking","activity_area":"Dolomiti, Cortina e Alta Badia","difficulty":["Facile","Medio","Impegnativo"],"group_max":"12","min_age":"8","duration":"Mezza giornata o giornata intera","season":"giugno – ottobre","equipment":["Da portare"],"suitable":["Famiglie con bambini"],"license_number":"DEMO","ins_company":"DEMO Assicurazioni","ins_policy":"DEMO-N1","ins_expiry":"2027-12-31"}'::jsonb),
      ('ebike-chianti', 'natura_sport', 'Chianti E-Bike Tours', 'Società a responsabilità limitata', 'IT', 'Greve in Chianti', 'FI', '50022', 'Piazza Matteotti 3', '+39 055 000 108',
       'Tour in e-bike tra vigneti e borghi del Chianti, con bici e casco inclusi e sosta in cantina. Percorsi facili anche per chi non è allenato.',
       array['IT'], array['Italiano','Inglese'], array['Bici ed e-bike (tour)','Bici ed e-bike','Famiglie','Gruppi'],
       '{"service_type":"Bici ed e-bike (tour)","activity_area":"Chianti, da Greve","difficulty":["Facile","Medio"],"group_max":"14","min_age":"12","duration":"Mezza giornata","season":"marzo – novembre","equipment":["Inclusa"],"ins_company":"DEMO Assicurazioni","ins_policy":"DEMO-N2","ins_expiry":"2027-12-31"}'::jsonb),
      ('vetro-murano', 'cultura', 'Vetreria Calle dei Maestri', 'Società a responsabilità limitata', 'IT', 'Venezia (Murano)', 'VE', '30141', 'Calle dei Maestri 5', '+39 041 000 109',
       'Bottega di vetro soffiato di Murano: dimostrazione dal vivo del maestro vetraio e visita al laboratorio, con possibilità di acquistare e spedire all''estero.',
       array['IT'], array['Italiano','Inglese','Francese'], array['Bottega artigiana','Vetro','Gruppi','Famiglie'],
       '{"service_type":"Bottega artigiana","craft":"Vetro soffiato di Murano","offers":["Visita della bottega","Dimostrazione dal vivo","Vendita di prodotti","Spedizione all''estero"],"hours":"Tutti i giorni 10–17, anche su prenotazione per gruppi","group_max":"30","duration":"45 minuti","suitable":["Famiglie con bambini","Persone con mobilità ridotta"]}'::jsonb),
      ('ceramica-deruta', 'cultura', 'Laboratorio Ceramica di Deruta', 'Ditta individuale', 'IT', 'Deruta', 'PG', '06053', 'Via Tiberina 12', '+39 075 000 110',
       'Laboratorio di ceramica dipinta a mano con lezione pratica: ogni partecipante decora un piatto o una piastrella che poi spediamo a casa.',
       array['IT'], array['Italiano','Inglese'], array['Laboratorio con lezione','Ceramica','Famiglie','Privato'],
       '{"service_type":"Laboratorio con lezione","craft":"Ceramica dipinta a mano","offers":["Lezione pratica","Visita della bottega","Prodotti personalizzati","Spedizione all''estero"],"hours":"Lun–sab 9–18, su prenotazione","group_max":"12","duration":"2 ore","suitable":["Famiglie con bambini"]}'::jsonb),
      ('tourleader-milano', 'guida', 'Paolo Rinaldi – Tour leader', 'Libero professionista', 'IT', 'Milano', 'MI', '20123', 'Via Torino 8', '+39 02 000 111',
       'Accompagnatore di gruppo con quindici anni di esperienza: gestisco partenze dall''Italia di 20-40 persone tra Europa e Asia, con puntualità e cura dei clienti.',
       array['IT','JP','IN','VN'], array['Italiano','Inglese','Francese'], array['Tour leader / accompagnatore di gruppo','Gruppi','Avventura'],
       '{"service_type":"Tour leader / accompagnatore di gruppo","group_max":"40","ins_company":"DEMO Assicurazioni","ins_policy":"DEMO-G1","ins_expiry":"2027-12-31"}'::jsonb),
      ('interprete-cinese', 'guida', 'Mei Chen – Interprete italiano-cinese', 'Libero professionista', 'IT', 'Prato', 'PO', '59100', 'Via Pistoiese 20', '+39 0574 000 112',
       'Interprete e traduttrice per delegazioni, fiere e visite aziendali: italiano, cinese e inglese, in presenza e a distanza.',
       array['IT','CN'], array['Italiano','Cinese','Inglese'], array['Interprete / traduttore','Gruppi'],
       '{"service_type":"Interprete / traduttore","language_pairs":"italiano ↔ cinese, italiano ↔ inglese"}'::jsonb),
      ('glamping-orcia', 'struttura', 'Glamping Val d''Orcia', 'Società a responsabilità limitata', 'IT', 'Pienza', 'SI', '53026', 'Strada Provinciale 146', '+39 0578 000 113',
       'Tende di lusso con bagno privato tra i cipressi della Val d''Orcia: colazione con prodotti locali, piscina e cene sotto le stelle.',
       array['IT'], array['Italiano','Inglese'], array['Charme','Natura','Famiglie'],
       '{"structure_type":"Glamping / campeggio","structure_location":"Pienza (SI), Italia","structure_code":"DEMO-CIN","category":"Glamping 4 stelle","rooms":"12"}'::jsonb),
      ('trattoria-torino', 'struttura', 'Trattoria Le Langhe – gruppi', 'Società a responsabilità limitata', 'IT', 'Torino', 'TO', '10122', 'Via Garibaldi 14', '+39 011 000 114',
       'Cucina piemontese tradizionale con menu fissi per gruppi di agenzia, sala privata fino a 40 persone e attenzione alle diete speciali.',
       array['IT'], array['Italiano','Inglese'], array['Cucina del territorio','Gruppi','Vino'],
       '{"structure_type":"Ristorante / trattoria (per gruppi)","structure_location":"Torino, Italia","seats":"80","cuisine":"Cucina piemontese","group_services":["Menu fisso per gruppi","Diete speciali su richiesta","Sala privata"],"venue_license":"DEMO"}'::jsonb),
      ('ebike-garda', 'autista', 'Noleggio E-Bike Lago di Garda', 'Società a responsabilità limitata', 'IT', 'Riva del Garda', 'TN', '38066', 'Viale Rovereto 5', '+39 0464 000 115',
       'Noleggio di e-bike e bici da strada sul Lago di Garda, con consegna in hotel e ritiro, caschi inclusi e mappe dei percorsi.',
       array['IT'], array['Italiano','Inglese','Tedesco'], array['Noleggio bici ed e-bike','Famiglie','Cicloturismo'],
       '{"auth_type":"Noleggio bici ed e-bike","vehicle_types":["Bici / e-bike"],"vehicles_count":"60","extras":["Seggiolini per bambini"],"license_number":"DEMO","ins_company":"DEMO Assicurazioni","ins_policy":"DEMO-T1","ins_expiry":"2027-12-31"}'::jsonb),
      ('foto-roma', 'servizi', 'Giulia Bianchi – Fotografa di viaggio', 'Libero professionista', 'IT', 'Roma', 'RM', '00186', 'Via Monserrato 30', '+39 06 000 116',
       'Servizi fotografici per coppie, viaggi di nozze e famiglie nei luoghi più belli di Roma: scatti naturali, senza pose, consegna in pochi giorni.',
       array['IT'], array['Italiano','Inglese','Spagnolo'], array['Fotografo / videomaker','Viaggi di nozze','Famiglie'],
       '{"service_type":"Fotografo / videomaker","portfolio":"https://www.fotodiviaggio.example/portfolio","photo_styles":["Coppie e viaggi di nozze","Famiglie","Reportage di viaggio"],"deliverables":"40 foto ritoccate in 7 giorni","shoot_duration":"1,5 ore"}'::jsonb),
      ('meet-fco', 'servizi', 'Fiumicino Meet & Greet', 'Società a responsabilità limitata', 'IT', 'Fiumicino', 'RM', '00054', 'Via dell''Aeroporto 100', '+39 06 000 117',
       'Accoglienza con cartello e assistenza ai bagagli per gruppi e famiglie all''aeroporto di Fiumicino, con personale che parla più lingue.',
       array['IT'], array['Italiano','Inglese','Francese'], array['Assistenza in aeroporto (meet & greet)','Famiglie','Gruppi'],
       '{"service_type":"Assistenza in aeroporto (meet & greet)","airports":"Roma Fiumicino (FCO), Roma Ciampino (CIA)","assist":["Accoglienza con cartello","Assistenza con i bagagli","Accompagnamento ai varchi e ai gate","Assistenza a persone con mobilità ridotta"],"hours":"Tutti i giorni 5–23","pax_max":"20","airport_pass":"DEMO"}'::jsonb)
    ) as t(slug, kind, business_name, legal_form, country, city, province, postal_code, address, phone, description, countries_served, languages, specialties, kind_data)
  loop
    -- niente doppioni se si preme due volte
    continue when exists (select 1 from auth.users where email = 'demo-' || r.slug || '@demo.grandroute.invalid');
    i := i + 1;
    v_id := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
      'demo-' || r.slug || '@demo.grandroute.invalid', '', now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('business_kind', r.kind, 'full_name', r.business_name),
      now() - ((i + 20) || ' days')::interval, now(),
      '', '', '', ''
    );
    update public.profiles set agency_name = r.business_name, is_professional = true, is_traveler = false, business_kind = r.kind where id = v_id;
    insert into public.network_profiles (
      user_id, kind, business_name, legal_form, country, vat_number, address, postal_code, city, province, phone,
      description, countries_served, languages, specialties, kind_data, status, verified_at, listed
    ) values (
      v_id, r.kind, r.business_name, r.legal_form, r.country, 'DEMO' || lpad((100 + i)::text, 7, '0'), r.address, r.postal_code, r.city, r.province, r.phone,
      r.description, r.countries_served, r.languages, r.specialties, r.kind_data, 'verificato', now(), true
    );
  end loop;

  -- valutazioni per i nuovi profili: da chi fa un mestiere diverso (mai dallo stesso tipo)
  insert into public.network_reviews (reviewed_user, reviewer_user, positive)
  select a.user_id, b.user_id, (abs(hashtext(a.business_name || b.business_name)) % 6) <> 0
  from public.network_profiles a
  join public.profiles pa on pa.id = a.user_id and pa.email like '%@demo.grandroute.invalid'
  join public.network_profiles b on b.kind <> a.kind
  join public.profiles pb on pb.id = b.user_id and pb.email like '%@demo.grandroute.invalid'
  where a.created_at > now() - interval '1 minute'
    and abs(hashtext(b.business_name || a.business_name)) % 3 <> 0
  on conflict do nothing;

  return i;
end;
$$;

revoke all on function public.admin_demo_add_families() from public, anon;
grant execute on function public.admin_demo_add_families() to authenticated;
