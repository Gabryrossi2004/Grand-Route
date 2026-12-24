\set ON_ERROR_STOP 1
-- Controlli su riconferme e risposte dei fornitori (0112)
do $$
declare A text := 'aaaaaaaa-0000-0000-0000-000000000001'; C text := 'cccccccc-0000-0000-0000-000000000001';
  D text := 'dddddddd-0000-0000-0000-000000000001'; E text := 'eeeeeeee-0000-0000-0000-000000000001';
  R1 uuid := '0b0b0b0b-0000-0000-0000-000000000001'; R2 uuid := '0b0b0b0b-0000-0000-0000-000000000002'; R3 uuid := '0b0b0b0b-0000-0000-0000-000000000003';
  r text; k text; tok text; tok2 text; st text; j jsonb;
  prep text := $q$select public.ops_reconfirm_prepare(array[%L]::uuid[], 'Transfer Roma', %L)::text$q$;
  recv text := $q$select public.ops_reconfirm_receive(%L, %L, %L, 'info@transfer.it', 'testo', %L)::text$q$;
begin
  select value into k from public.app_secrets where key = 'cron_secret';
  insert into public.ops_rows (id, owner_id, service_date, supplier, service, meeting_time, status) values
    (R1, A::uuid, current_date + 1, 'Transfer Roma', 'Transfer', '08:30', 'riconferma_inviata'),
    (R2, A::uuid, current_date + 1, 'Transfer Roma', 'Visita', '10:00', 'riconferma_inviata'),
    (R3, E::uuid, current_date + 1, 'Transfer Roma', 'Altro', '10:00', 'riconferma_inviata');

  -- chi può preparare un invio
  r := ttest.as_user(E, 'aal1', format(prep, R1, 'info@transfer.it'));
  perform ttest.expect(r like '%"rows"%', 'Un''altra agenzia non può chiedere riconferme per servizi non suoi (' || r || ')');
  r := ttest.as_user(D, 'aal1', format(prep, R1, 'info@transfer.it'));
  perform ttest.expect(r like 'ERR: not allowed%', 'Un viaggiatore non può mandare riconferme (' || r || ')');
  r := ttest.as_anon(format(prep, R1, 'info@transfer.it'));
  perform ttest.expect(r like 'ERR%', 'Un visitatore non può mandare riconferme');
  r := ttest.as_user(A, 'aal2', format(prep, R1, 'a@b.it, c@d.it'));
  perform ttest.expect(r like '%"email"%', 'Un solo destinatario valido per email (' || r || ')');
  perform ttest.expect(not exists (select 1 from public.ops_reconfirm_mails), 'e nessuno di questi tentativi ha lasciato una richiesta');

  j := ttest.as_user(A, 'aal2', format($q$select public.ops_reconfirm_prepare(array[%L, %L]::uuid[], 'Transfer Roma', 'Info@Transfer.it')::text$q$, R1, R2))::jsonb;
  tok := j ->> 'token';
  perform ttest.expect(char_length(tok) = 32, 'L''agenzia prepara un invio e riceve il codice per la risposta');
  perform ttest.as_user(E, 'aal1', format($q$select public.ops_reconfirm_sent(%L, true)::text$q$, j ->> 'id'));
  select status into st from public.ops_reconfirm_mails where token = tok;
  perform ttest.expect(st = 'in_corso', 'Un''altra agenzia non può segnare l''invio');
  perform ttest.as_user(A, 'aal2', format($q$select public.ops_reconfirm_sent(%L, true)::text$q$, j ->> 'id'));
  select status into st from public.ops_reconfirm_mails where token = tok;
  perform ttest.expect(st = 'inviata', 'L''agenzia segna l''invio come riuscito');
  r := ttest.as_user(A, 'aal2', 'select token from public.ops_reconfirm_mails');
  perform ttest.expect(r like 'ERR%', 'Il codice segreto non si legge dalla tabella (' || r || ')');

  -- risposte
  r := ttest.as_anon(format(recv, 'sbagliato', tok, 'e0', 'confermato'));
  perform ttest.expect(r like 'ERR: not allowed%', 'Senza il segreto del sito nessuno può far arrivare una risposta');
  r := ttest.as_user(A, 'aal2', format($q$select public.ops_reconfirm_lookup('x', %L)::text$q$, tok));
  perform ttest.expect(r like 'ERR: not allowed%', 'né sapere di chi è un codice');
  perform ttest.expect(coalesce(ttest.as_anon(format(recv, k, 'codice-inventato', 'e0', 'confermato')), '') not like '%outcome%', 'Un codice inventato non fa nulla');
  j := ttest.as_anon(format($q$select public.ops_reconfirm_lookup(%L, %L)::text$q$, k, tok))::jsonb;
  perform ttest.expect(j ->> 'asked_email' = 'info@transfer.it' and j ->> 'copy_id' = A and j ->> 'copy_to' like '%@%', 'Con il segreto: a chi si era scritto e a chi va la copia');

  update public.ops_rows set meeting_time = '11:00' where id = R2;
  j := ttest.as_anon(format(recv, k, tok, 'e1', 'confermato'))::jsonb;
  perform ttest.expect(j ->> 'applied' = '1' and j ->> 'outcome' = 'da_leggere', 'Un servizio cambiato dopo l''invio non viene segnato, e la risposta resta da leggere (' || j::text || ')');
  perform ttest.expect((select status from public.ops_rows where id = R1) = 'riconfermato' and (select status from public.ops_rows where id = R2) = 'riconferma_inviata', 'mentre quello rimasto uguale è riconfermato');
  perform ttest.expect(coalesce(ttest.as_anon(format(recv, k, tok, 'e1', 'confermato')), '') not like '%outcome%', 'Lo stesso avviso due volte conta una volta sola');

  j := ttest.as_user(A, 'aal2', format(prep, R2, 'info@transfer.it'))::jsonb;
  tok2 := j ->> 'token';
  j := ttest.as_anon(format(recv, k, tok2, 'e2', 'da_leggere'))::jsonb;
  perform ttest.expect(j ->> 'applied' = '0' and (select status from public.ops_rows where id = R2) = 'riconferma_inviata', 'Una risposta dubbia non segna niente');
  j := ttest.as_anon(format(recv, k, tok2, 'e3', 'confermato'))::jsonb;
  perform ttest.expect(j ->> 'outcome' = 'da_leggere' and (select status from public.ops_rows where id = R2) = 'riconferma_inviata', 'Un «ok» dopo una risposta dubbia resta da leggere');

  j := ttest.as_user(A, 'aal2', format(prep, R2, 'info@transfer.it'))::jsonb;
  j := ttest.as_anon(format(recv, k, j ->> 'token', 'e4', 'confermato'))::jsonb;
  perform ttest.expect(j ->> 'outcome' = 'confermato' and (select status from public.ops_rows where id = R2) = 'riconfermato'
    and (select read_at is not null from public.ops_reconfirm_replies where email_id = 'e4'), 'Una conferma chiara segna il servizio e non resta da leggere');
  perform ttest.expect((select status from public.ops_rows where id = R3) = 'riconferma_inviata', 'I servizi delle altre agenzie non cambiano');

  -- chi legge
  perform ttest.expect(ttest.as_user(A, 'aal2', 'select count(*)::text from public.ops_reconfirm_replies') = '4', 'L''agenzia legge le sue risposte');
  perform ttest.expect(ttest.as_user(A, 'aal1', 'select count(*)::text from public.ops_reconfirm_replies') = '0', 'ma non con la sola password, se ha il secondo passaggio');
  perform ttest.expect(ttest.as_user(E, 'aal1', 'select count(*)::text from public.ops_reconfirm_replies') = '0'
    and ttest.as_user(C, 'aal2', 'select count(*)::text from public.ops_reconfirm_mails') = '0', 'Altre agenzie e clienti non vedono niente');
  r := ttest.as_user(A, 'aal2', $q$with x as (update public.ops_reconfirm_replies set read_at = now() where email_id = 'e2' returning 1) select count(*)::text from x$q$);
  perform ttest.expect(r = '1', 'L''agenzia segna una risposta come letta (' || r || ')');
  r := ttest.as_user(A, 'aal2', $q$with x as (update public.ops_reconfirm_replies set body = 'altro' returning 1) select count(*)::text from x$q$);
  perform ttest.expect(r like 'ERR%', 'ma non può cambiarne il testo');

  -- limite del giorno, di tutto il sito
  insert into public.ops_reconfirm_mails (owner_id, to_email, services, status) select E::uuid, 'x@y.it', '[]', 'inviata' from generate_series(1, 17);
  r := ttest.as_user(A, 'aal2', format(prep, R2, 'info@transfer.it'));
  perform ttest.expect(r like '%"limit"%' and ttest.as_user(A, 'aal2', 'select public.ops_reconfirm_left()::text') = '0', 'Finiti i 20 invii del giorno si torna al programma di posta (' || r || ')');
  update public.ops_reconfirm_mails set status = 'fallita' where owner_id = E::uuid;
  perform ttest.expect(ttest.as_user(A, 'aal2', 'select public.ops_reconfirm_left()::text') = '17', 'Gli invii non riusciti non contano');

  delete from public.ops_reconfirm_mails;
  perform ttest.expect(not exists (select 1 from public.ops_reconfirm_replies), 'Cancellata la richiesta, spariscono anche le risposte');
  delete from public.ops_rows where id in (R1, R2, R3);
end $$;
