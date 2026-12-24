-- 0112 · Riconferme inviate dal sito e risposte dei fornitori
--
-- L'agenzia manda la riconferma al fornitore dal sito; il fornitore risponde all'email e la risposta torna qui:
-- se è una conferma chiara (la legge il sito, senza AI) i servizi diventano «Riconfermato», altrimenti resta da leggere.
--
-- Ogni email ha un codice segreto suo (è nell'indirizzo a cui il fornitore risponde): da quello si capisce di quale
-- richiesta si parla. Il codice non esce mai dal database verso il browser.
--
-- Da eseguire DOPO la pubblicazione del codice. Prima, o senza le impostazioni su Vercel, il pulsante «Email»
-- continua ad aprire il programma di posta come sempre.

create table if not exists public.ops_reconfirm_mails (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  supplier text not null default '' check (char_length(supplier) <= 500),
  to_email text not null check (char_length(to_email) between 3 and 320),
  -- i servizi com'erano quando è partita la richiesta: se poi cambiano, un «confermato» non vale per quelli nuovi
  services jsonb not null,
  status text not null default 'in_corso' check (status in ('in_corso', 'inviata', 'fallita')),
  sent_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists ops_reconfirm_mails_owner_idx on public.ops_reconfirm_mails (owner_id, created_at desc);
create index if not exists ops_reconfirm_mails_sent_by_idx on public.ops_reconfirm_mails (sent_by) where sent_by is not null;
create index if not exists ops_reconfirm_mails_created_idx on public.ops_reconfirm_mails (created_at);

create table if not exists public.ops_reconfirm_replies (
  id uuid primary key default gen_random_uuid(),
  mail_id uuid not null references public.ops_reconfirm_mails (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  email_id text not null unique, -- numero dell'email ricevuta: lo stesso avviso può arrivare due volte
  from_email text not null default '',
  body text not null default '' check (char_length(body) <= 6000),
  outcome text not null check (outcome in ('confermato', 'da_leggere', 'automatica')),
  applied integer not null default 0, -- quanti servizi sono diventati «Riconfermato»
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists ops_reconfirm_replies_mail_idx on public.ops_reconfirm_replies (mail_id, created_at);
create index if not exists ops_reconfirm_replies_owner_idx on public.ops_reconfirm_replies (owner_id);

alter table public.ops_reconfirm_mails enable row level security;
alter table public.ops_reconfirm_replies enable row level security;

-- L'agenzia legge le sue; può solo segnare una risposta come letta. Tutto il resto passa dalle funzioni qui sotto.
drop policy if exists ops_reconfirm_mails_read on public.ops_reconfirm_mails;
create policy ops_reconfirm_mails_read on public.ops_reconfirm_mails
  for select to authenticated using (owner_id = (select public.my_company()));
drop policy if exists ops_reconfirm_replies_read on public.ops_reconfirm_replies;
create policy ops_reconfirm_replies_read on public.ops_reconfirm_replies
  for select to authenticated using (owner_id = (select public.my_company()));
drop policy if exists ops_reconfirm_replies_mark on public.ops_reconfirm_replies;
create policy ops_reconfirm_replies_mark on public.ops_reconfirm_replies
  for update to authenticated using (owner_id = (select public.my_company())) with check (owner_id = (select public.my_company()));

revoke all on public.ops_reconfirm_mails, public.ops_reconfirm_replies from public, anon, authenticated;
grant select (id, owner_id, supplier, to_email, services, status, sent_by, created_at) on public.ops_reconfirm_mails to authenticated; -- senza il codice
grant select on public.ops_reconfirm_replies to authenticated;
grant update (read_at) on public.ops_reconfirm_replies to authenticated;

-- Quante riconferme si possono ancora mandare oggi. Il limite è di tutto il sito, non della singola agenzia: il piano
-- gratuito di Resend ha 100 email al giorno (in ora UTC) fra inviate e ricevute, e servono anche per le registrazioni.
create or replace function public.ops_reconfirm_left()
returns integer language sql stable security definer set search_path = public as $$
  select greatest(0, 20 - count(*))::integer from public.ops_reconfirm_mails
  where status <> 'fallita' and created_at >= date_trunc('day', now() at time zone 'UTC') at time zone 'UTC';
$$;
revoke all on function public.ops_reconfirm_left() from public, anon;
grant execute on function public.ops_reconfirm_left() to authenticated;

-- Prepara un invio: controlla che i servizi siano dell'agenzia, che ci sia posto oggi, e dà il codice per la risposta.
create or replace function public.ops_reconfirm_prepare(p_rows uuid[], p_supplier text, p_email text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_company uuid := public.my_company();
  v_services jsonb;
  v_mail public.ops_reconfirm_mails%rowtype;
begin
  if auth.uid() is null or v_company is null or not public.is_current_user_professional() then raise exception 'not allowed'; end if;
  if coalesce(cardinality(p_rows), 0) not between 1 and 200 then return jsonb_build_object('error', 'rows'); end if;
  if p_email !~ '^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$' or char_length(p_email) > 320 then return jsonb_build_object('error', 'email'); end if;

  select jsonb_agg(jsonb_build_object('id', o.id, 'service_date', o.service_date, 'meeting_time', o.meeting_time, 'meeting_point', o.meeting_point, 'pax', o.pax, 'service', o.service))
    into v_services
  from public.ops_rows o where o.id = any (p_rows) and o.owner_id = v_company and o.status <> 'cancellato';
  if coalesce(jsonb_array_length(v_services), 0) <> (select count(distinct x) from unnest(p_rows) x) then return jsonb_build_object('error', 'rows'); end if;

  -- due invii nello stesso istante non superano il limite
  perform pg_advisory_xact_lock(hashtext('ops_reconfirm_mails'));
  if public.ops_reconfirm_left() < 1 then return jsonb_build_object('error', 'limit'); end if;

  -- richieste e risposte di tutti si tengono un anno
  delete from public.ops_reconfirm_mails where created_at < now() - interval '12 months';

  insert into public.ops_reconfirm_mails (owner_id, supplier, to_email, services, sent_by)
  values (v_company, left(coalesce(p_supplier, ''), 500), lower(p_email), v_services, auth.uid())
  returning * into v_mail;
  return jsonb_build_object('id', v_mail.id, 'token', v_mail.token);
end;
$$;
revoke all on function public.ops_reconfirm_prepare(uuid[], text, text) from public, anon;
grant execute on function public.ops_reconfirm_prepare(uuid[], text, text) to authenticated;

-- Com'è andato l'invio
create or replace function public.ops_reconfirm_sent(p_id uuid, p_ok boolean)
returns void language sql security definer set search_path = public as $$
  update public.ops_reconfirm_mails set status = case when p_ok then 'inviata' else 'fallita' end
  where id = p_id and owner_id = public.my_company() and status = 'in_corso';
$$;
revoke all on function public.ops_reconfirm_sent(uuid, boolean) from public, anon;
grant execute on function public.ops_reconfirm_sent(uuid, boolean) to authenticated;

-- ── Risposte in arrivo: le chiama solo il server del sito, con il segreto dei lavori automatici ──

-- Di chi è la richiesta con questo codice (nulla se il codice non esiste o ha già troppe risposte)
create or replace function public.ops_reconfirm_lookup(p_secret text, p_token text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if p_secret is null or p_secret is distinct from (select value from public.app_secrets where key = 'cron_secret') then
    raise exception 'not allowed';
  end if;
  return (
    select jsonb_build_object('owner_id', m.owner_id, 'supplier', m.supplier, 'asked_email', m.to_email,
      'agency', coalesce(nullif(trim(a.agency_name), ''), a.full_name, ''),
      'copy_id', coalesce(s.id, a.id), 'copy_to', coalesce(s.email, a.email))
    from public.ops_reconfirm_mails m
    join public.profiles a on a.id = m.owner_id
    -- la copia va a chi ha mandato la richiesta, se lavora ancora per l'agenzia; altrimenti all'agenzia
    left join public.profiles s on s.id = m.sent_by and (s.id = m.owner_id or public.team_company_of(s.id) = m.owner_id)
    where m.token = p_token and m.created_at > now() - interval '60 days'
      and (select count(*) from public.ops_reconfirm_replies r where r.mail_id = m.id) < 20
  );
end;
$$;
revoke all on function public.ops_reconfirm_lookup(text, text) from public;
grant execute on function public.ops_reconfirm_lookup(text, text) to anon, authenticated;

-- Salva la risposta e, se è una conferma chiara, segna i servizi. Risponde nulla se era già arrivata.
create or replace function public.ops_reconfirm_receive(p_secret text, p_token text, p_email_id text, p_from text, p_body text, p_outcome text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_mail public.ops_reconfirm_mails%rowtype;
  v_outcome text := p_outcome;
  v_reply uuid;
  v_applied integer := 0;
begin
  if p_secret is null or p_secret is distinct from (select value from public.app_secrets where key = 'cron_secret') then
    raise exception 'not allowed';
  end if;
  select * into v_mail from public.ops_reconfirm_mails where token = p_token for update;
  if not found then return null; end if;

  -- c'è già una risposta da leggere sulla stessa richiesta: un «ok» dopo potrebbe riferirsi a quella
  if v_outcome = 'confermato' and exists (select 1 from public.ops_reconfirm_replies r where r.mail_id = v_mail.id and r.outcome = 'da_leggere') then
    v_outcome := 'da_leggere';
  end if;

  insert into public.ops_reconfirm_replies (mail_id, owner_id, email_id, from_email, body, outcome)
  values (v_mail.id, v_mail.owner_id, p_email_id, left(coalesce(p_from, ''), 320), left(coalesce(p_body, ''), 6000), v_outcome)
  on conflict (email_id) do nothing
  returning id into v_reply;
  if v_reply is null then return null; end if;

  if v_outcome = 'confermato' then
    update public.ops_rows o set status = 'riconfermato', updated_at = now()
    from jsonb_to_recordset(v_mail.services) as s(id uuid, service_date date, meeting_time text, meeting_point text, pax text, service text)
    where o.id = s.id and o.owner_id = v_mail.owner_id and o.status = 'riconferma_inviata'
      and (o.service_date, o.meeting_time, o.meeting_point, o.pax, o.service) = (s.service_date, s.meeting_time, s.meeting_point, s.pax, s.service);
    get diagnostics v_applied = row_count;
    -- niente da segnare (servizi cambiati o già segnati a mano in altro modo): meglio che l'agenzia la legga
    if v_applied < jsonb_array_length(v_mail.services)
       and exists (select 1 from jsonb_to_recordset(v_mail.services) as s(id uuid) left join public.ops_rows o on o.id = s.id
                   where o.id is not null and o.status not in ('riconfermato', 'cancellato')) then
      v_outcome := 'da_leggere';
    end if;
    update public.ops_reconfirm_replies set applied = v_applied, outcome = v_outcome,
      read_at = case when v_outcome = 'confermato' then now() end where id = v_reply;
  end if;
  return jsonb_build_object('outcome', v_outcome, 'applied', v_applied, 'total', jsonb_array_length(v_mail.services));
end;
$$;
revoke all on function public.ops_reconfirm_receive(text, text, text, text, text, text) from public;
grant execute on function public.ops_reconfirm_receive(text, text, text, text, text, text) to anon, authenticated;

-- regola della verifica in due passaggi (0097) anche sulle nuove tabelle
select public.mfa_apply_rule();
