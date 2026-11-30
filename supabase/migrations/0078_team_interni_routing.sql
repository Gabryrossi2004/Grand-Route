-- Team, fase 2c: interni, reparti, sostituto in ferie e Smistamento.
--  * Ogni persona del team ha un «interno»: ruolo (es. «Responsabile booking»), reparto, numero breve e la scelta
--    «contattabile dai partner».
--  * I partner, scrivendo a un'agenzia, possono scegliere una persona o un reparto invece di scrivere a tutti.
--  * Una conversazione può stare in un reparto (la vedono i suoi membri e i titolari) finché qualcuno la prende in carico.
--  * Chi è in ferie indica un sostituto: le conversazioni nuove e le notifiche vanno a lui, e vede quelle di chi sostituisce.
--  * Smistamento: dove vanno le riconferme, le richieste di servizio, le fatture e i messaggi generali.
-- Richiede la 0075, la 0076 e la 0077.

-- 1) Interni ----------------------------------------------------------------------------------------------
create table if not exists public.team_interni (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  company_id uuid not null references public.profiles (id) on delete cascade,
  job_title text check (job_title is null or char_length(job_title) <= 80),
  department text check (department is null or department in ('direzione', 'booking', 'operativo', 'contabilita')),
  extension text check (extension is null or char_length(extension) <= 12),
  partner_visible boolean not null default false,
  away_from date,
  away_until date,
  substitute_id uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  check (away_from is null or away_until is null or away_until >= away_from)
);
create index if not exists team_interni_company_idx on public.team_interni (company_id);
alter table public.team_interni enable row level security;
drop policy if exists team_interni_select on public.team_interni;
create policy team_interni_select on public.team_interni for select to authenticated using (public.in_my_company(user_id));

-- 2) Smistamento ------------------------------------------------------------------------------------------
-- Le «destinazioni» sono testi: 'general' (posta generale, la vedono i titolari), 'dept:<reparto>' o 'person:<id>'.
create table if not exists public.team_routing (
  company_id uuid primary key references public.profiles (id) on delete cascade,
  reconfirm_mode text not null default 'own' check (reconfirm_mode in ('own', 'person')),
  reconfirm_person uuid references public.profiles (id) on delete set null,
  reconfirm_copy boolean not null default false,
  orders_target text not null default 'general',
  invoices_target text not null default 'dept:contabilita',
  general_target text not null default 'general',
  updated_at timestamptz not null default now()
);
alter table public.team_routing enable row level security;
drop policy if exists team_routing_select on public.team_routing;
create policy team_routing_select on public.team_routing for select to authenticated using (company_id = public.my_company());

alter table public.mail_assignments add column if not exists department text
  check (department is null or department in ('direzione', 'booking', 'operativo', 'contabilita'));

-- 3) Funzioni di appoggio ---------------------------------------------------------------------------------
create or replace function public.team_company_of(p_user uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select case when p_user is null then null else coalesce((select m.company_id from public.team_members m where m.user_id = p_user), p_user) end;
$$;

-- Reparto di una persona: quello scelto, altrimenti quello che corrisponde al ruolo (i titolari sono la «direzione»)
create or replace function public.team_department(p_user uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select i.department from public.team_interni i where i.user_id = p_user),
    (select case m.role when 'titolare' then 'direzione' else m.role end from public.team_members m where m.user_id = p_user),
    'direzione');
$$;

create or replace function public.team_is_away(p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.team_interni i
    where i.user_id = p_user and i.substitute_id is not null and i.away_from is not null and i.away_until is not null
      and public.network_today() between i.away_from and i.away_until);
$$;

-- Chi riceve davvero: se la persona è in ferie, il suo sostituto
create or replace function public.team_effective_person(p_person uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select coalesce(
    (select i.substitute_id from public.team_interni i
      where i.user_id = p_person and public.team_is_away(p_person) and public.team_company_of(i.substitute_id) = i.company_id),
    p_person);
$$;

create or replace function public.team_titolari(p_company uuid)
returns uuid[] language sql stable security definer set search_path = public as $$
  select array(select p_company union select m.user_id from public.team_members m where m.company_id = p_company and m.role = 'titolare');
$$;

create or replace function public.team_has_members(p_company uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team_members m where m.company_id = p_company);
$$;

-- Persone che sto sostituendo oggi
create or replace function public.team_covered_by_me()
returns uuid[] language sql stable security definer set search_path = public as $$
  select coalesce(array(
    select i.user_id from public.team_interni i
    where i.substitute_id = auth.uid() and i.company_id = public.my_company() and public.team_is_away(i.user_id)), '{}'::uuid[]);
$$;

-- Da una destinazione alle persone che la ricevono (con i sostituti); se non c'è nessuno, i titolari
create or replace function public.team_target_people(p_company uuid, p_target text)
returns uuid[] language plpgsql stable security definer set search_path = public as $$
declare
  v text := coalesce(p_target, 'general');
  v_person uuid;
  res uuid[];
begin
  if not public.team_has_members(p_company) then return array[p_company]; end if;
  if v ~ '^person:[0-9a-f-]{36}$' then
    v_person := substr(v, 8)::uuid;
    if public.team_company_of(v_person) = p_company then return array[public.team_effective_person(v_person)]; end if;
  elsif v ~ '^dept:[a-z]+$' then
    res := array(
      select distinct public.team_effective_person(u)
      from (select p_company as u union select m.user_id from public.team_members m where m.company_id = p_company) x
      where public.team_department(u) = substr(v, 6));
    if coalesce(cardinality(res), 0) > 0 then return res; end if;
  end if;
  return array(select distinct public.team_effective_person(x) from unnest(public.team_titolari(p_company)) x);
end;
$$;

-- Chi segue il viaggio a cui è legato un ordine (lato di chi compra), se è del team
create or replace function public.team_order_follower(p_order uuid, p_company uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select case when public.team_company_of(t.assigned_to) = p_company then public.team_effective_person(t.assigned_to) end
  from public.network_orders o
  join public.trip_services s on s.id = o.buyer_service_id
  join public.trips t on t.id = s.trip_id
  where o.id = p_order and o.buyer_id = p_company;
$$;

-- Chi viene avvisato di un ordine o di una fattura
create or replace function public.team_notify_people(p_company uuid, p_kind text, p_order uuid)
returns uuid[] language plpgsql stable security definer set search_path = public as $$
declare
  r public.team_routing%rowtype;
  v_person uuid;
begin
  if p_company is null then return '{}'::uuid[]; end if;
  if not public.team_has_members(p_company) then return array[p_company]; end if;
  select * into r from public.team_routing where company_id = p_company;
  if p_kind = 'orders' then
    v_person := public.team_order_follower(p_order, p_company);
    if v_person is not null then return array[v_person]; end if;
    return public.team_target_people(p_company, coalesce(r.orders_target, 'general'));
  end if;
  return public.team_target_people(p_company, coalesce(r.invoices_target, 'dept:contabilita'));
end;
$$;

-- Una destinazione che un partner può scegliere: una persona «contattabile» o un reparto con almeno un membro
create or replace function public.team_target_public(p_company uuid, p_target text)
returns boolean language sql stable security definer set search_path = public as $$
  select case
    when p_target ~ '^person:[0-9a-f-]{36}$' then exists (
      select 1 from public.team_interni i where i.user_id = substr(p_target, 8)::uuid and i.company_id = p_company and i.partner_visible)
    when p_target ~ '^dept:[a-z]+$' then exists (
      select 1 from (select p_company as u union select m.user_id from public.team_members m where m.company_id = p_company) x
      where public.team_department(u) = substr(p_target, 6))
    else false end;
$$;

-- Assegna una conversazione a una destinazione, senza toccare quelle già assegnate
create or replace function public.team_apply_target(p_thread uuid, p_company uuid, p_target text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_person uuid;
begin
  if p_target ~ '^person:[0-9a-f-]{36}$' then
    v_person := substr(p_target, 8)::uuid;
    if public.team_company_of(v_person) = p_company then
      insert into public.mail_assignments (thread_id, company_id, assignee_id)
      values (p_thread, p_company, public.team_effective_person(v_person))
      on conflict (thread_id, company_id) do nothing;
    end if;
  elsif p_target ~ '^dept:(direzione|booking|operativo|contabilita)$' then
    insert into public.mail_assignments (thread_id, company_id, department)
    values (p_thread, p_company, substr(p_target, 6))
    on conflict (thread_id, company_id) do nothing;
  end if;
end;
$$;

-- 4) Chi vede cosa: ora anche i reparti e chi sostituisce ----------------------------------------------------
create or replace function public.mail_can_see(p_thread uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mail_participants p where p.thread_id = p_thread and p.user_id = public.my_company())
    and case
      when public.my_team_role() = 'titolare' then
        not exists (select 1 from public.mail_assignments a
                    where a.thread_id = p_thread and a.company_id = public.my_company()
                      and a.private and a.assignee_id is distinct from auth.uid())
      else
        exists (select 1 from public.mail_assignments a
                where a.thread_id = p_thread and a.company_id = public.my_company()
                  and (a.assignee_id = auth.uid()
                       or a.assignee_id = any (public.team_covered_by_me())
                       or (a.assignee_id is null and a.department is not null and a.department = public.team_department(auth.uid()))))
    end;
$$;

-- 5) Chi segue una conversazione appena nasce ------------------------------------------------------------------
--  * chi la crea, dal suo lato
--  * dal lato di chi riceve: chi segue il viaggio (richieste di servizio), oppure la persona o il reparto scelti dal
--    partner, oppure la destinazione impostata nello Smistamento, oppure la posta generale
create or replace function public.mail_assign_on_join()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_thread public.mail_threads%rowtype;
  r public.team_routing%rowtype;
  v_person uuid;
  v_target text;
  v_explicit text;
begin
  if auth.uid() is not null and new.user_id = public.my_company() then
    insert into public.mail_assignments (thread_id, company_id, assignee_id)
    values (new.thread_id, new.user_id, auth.uid())
    on conflict (thread_id, company_id) do nothing;
    return new;
  end if;
  if not public.team_has_members(new.user_id) then return new; end if;
  select * into v_thread from public.mail_threads where id = new.thread_id;
  select * into r from public.team_routing where company_id = new.user_id;
  if v_thread.order_id is not null then
    v_person := public.team_order_follower(v_thread.order_id, new.user_id);
    if v_person is not null then
      insert into public.mail_assignments (thread_id, company_id, assignee_id)
      values (new.thread_id, new.user_id, v_person)
      on conflict (thread_id, company_id) do nothing;
      return new;
    end if;
    v_target := coalesce(r.orders_target, 'general');
  else
    v_explicit := nullif(nullif(current_setting('gr.mail_targets', true), '')::jsonb ->> new.user_id::text, '');
    if v_explicit is not null and public.team_target_public(new.user_id, v_explicit) then
      v_target := v_explicit;
    else
      v_target := coalesce(r.general_target, 'general');
    end if;
  end if;
  perform public.team_apply_target(new.thread_id, new.user_id, v_target);
  return new;
end;
$$;

-- 6) Posta: scrivere (con la scelta di persona o reparto), prendere in carico, passare ------------------------------
drop function if exists public.mail_start(uuid, text, uuid[], text);
create or replace function public.mail_start(p_thread uuid, p_subject text, p_recipients uuid[], p_body text, p_targets jsonb default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := public.my_company();
  v_thread uuid := p_thread;
  v_msg uuid;
  r uuid;
begin
  if v_uid is null or not public.network_has_access(v_uid) then raise exception 'Serve un accesso attivo alla Rete.'; end if;
  if char_length(coalesce(p_body, '')) > 50000 then raise exception 'Il messaggio è troppo lungo.'; end if;
  if (select count(*) from public.mail_messages where author_id = v_uid and created_at > now() - interval '1 hour') >= 200 then
    raise exception 'Troppi messaggi in un''ora: riprova più tardi.';
  end if;
  if v_thread is null then
    if coalesce(array_length(p_recipients, 1), 0) = 0 then raise exception 'Scegli almeno un destinatario.'; end if;
    if array_length(p_recipients, 1) > 20 then raise exception 'Al massimo 20 destinatari.'; end if;
    foreach r in array p_recipients loop
      if r = v_uid or not public.network_are_partners(v_uid, r) then raise exception 'Puoi scrivere solo ai tuoi partner.'; end if;
    end loop;
    insert into public.mail_threads (subject, created_by) values (left(trim(coalesce(nullif(p_subject, ''), '(senza oggetto)')), 200), v_uid)
    returning id into v_thread;
    -- la scelta del partner (persona o reparto) viaggia fino all'assegnazione automatica
    perform set_config('gr.mail_targets', coalesce(p_targets::text, ''), true);
    insert into public.mail_participants (thread_id, user_id, last_read_at) values (v_thread, v_uid, now());
    insert into public.mail_participants (thread_id, user_id)
    select v_thread, x from (select distinct unnest(p_recipients) as x) s where x <> v_uid;
    perform set_config('gr.mail_targets', '', true);
  elsif not public.mail_can_see(v_thread) then
    raise exception 'Conversazione non trovata.';
  end if;
  insert into public.mail_messages (thread_id, author_id, author_person, body, draft)
  values (v_thread, v_uid, auth.uid(), coalesce(p_body, ''), true)
  returning id into v_msg;
  return jsonb_build_object('thread_id', v_thread, 'message_id', v_msg);
end;
$$;

create or replace function public.mail_finish(p_message uuid, p_files jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  m public.mail_messages%rowtype;
  f jsonb;
begin
  select * into m from public.mail_messages
  where id = p_message and author_id = public.my_company() and coalesce(author_person, author_id) = auth.uid() and draft for update;
  if not found then raise exception 'Messaggio non trovato.'; end if;
  if jsonb_typeof(coalesce(p_files, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_files, '[]'::jsonb)) > 20 then raise exception 'Troppi allegati (massimo 20).'; end if;
  if char_length(trim(m.body)) = 0 and jsonb_array_length(coalesce(p_files, '[]'::jsonb)) = 0 then raise exception 'Scrivi un messaggio o allega un file.'; end if;
  for f in select * from jsonb_array_elements(coalesce(p_files, '[]'::jsonb)) loop
    if (f ->> 'path') not like m.thread_id::text || '/%' then raise exception 'Allegato non valido.'; end if;
    insert into public.mail_attachments (message_id, thread_id, path, name, size_bytes, mime)
    values (m.id, m.thread_id, f ->> 'path', left(coalesce(nullif(f ->> 'name', ''), 'allegato'), 200), nullif(f ->> 'size', '')::int, left(f ->> 'mime', 100));
  end loop;
  update public.mail_messages set draft = false, created_at = now() where id = m.id;
  update public.mail_threads set last_message_at = now() where id = m.thread_id;
  update public.mail_participants set archived = false where thread_id = m.thread_id;
  update public.mail_person_state set archived = false where thread_id = m.thread_id;
  update public.mail_participants set last_read_at = now() where thread_id = m.thread_id and user_id = public.my_company();
  insert into public.mail_person_state (thread_id, user_id, last_read_at) values (m.thread_id, auth.uid(), now())
  on conflict (thread_id, user_id) do update set last_read_at = now();
  -- chi risponde a una conversazione senza responsabile (posta generale o reparto) la prende in carico
  insert into public.mail_assignments (thread_id, company_id, assignee_id)
  values (m.thread_id, public.my_company(), auth.uid())
  on conflict (thread_id, company_id) do update set assignee_id = excluded.assignee_id, department = null, updated_at = now()
  where public.mail_assignments.assignee_id is null;
  return m.thread_id;
end;
$$;

create or replace function public.mail_assign(p_thread uuid, p_person uuid, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_company uuid := public.my_company();
begin
  if auth.uid() is null or not public.mail_can_see(p_thread) then raise exception 'Conversazione non trovata.'; end if;
  if p_person is not null and not public.in_my_company(p_person) then raise exception 'Puoi passarla solo a un collega del tuo team.'; end if;
  insert into public.mail_assignments (thread_id, company_id, assignee_id, private, department, handoff_note, handoff_by, handoff_at, updated_at)
  values (p_thread, v_company, p_person, false, null,
          case when p_person is not null and p_person <> auth.uid() then nullif(left(trim(coalesce(p_note, '')), 1000), '') end,
          case when p_person is not null and p_person <> auth.uid() then auth.uid() end,
          case when p_person is not null and p_person <> auth.uid() then now() end,
          now())
  on conflict (thread_id, company_id) do update set
    assignee_id = excluded.assignee_id, private = false, department = null,
    handoff_note = excluded.handoff_note, handoff_by = excluded.handoff_by, handoff_at = excluded.handoff_at,
    updated_at = now();
  if p_person is not null then
    update public.mail_person_state set archived = false where thread_id = p_thread and user_id = p_person;
  end if;
end;
$$;

-- Passa la conversazione a un reparto: la vedono i suoi membri e i titolari, finché qualcuno la prende in carico
create or replace function public.mail_assign_dept(p_thread uuid, p_dept text, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_company uuid := public.my_company();
begin
  if auth.uid() is null or not public.mail_can_see(p_thread) then raise exception 'Conversazione non trovata.'; end if;
  if p_dept is null or p_dept not in ('direzione', 'booking', 'operativo', 'contabilita') then raise exception 'Reparto non valido.'; end if;
  insert into public.mail_assignments (thread_id, company_id, assignee_id, private, department, handoff_note, handoff_by, handoff_at, updated_at)
  values (p_thread, v_company, null, false, p_dept, nullif(left(trim(coalesce(p_note, '')), 1000), ''), auth.uid(), now(), now())
  on conflict (thread_id, company_id) do update set
    assignee_id = null, private = false, department = p_dept,
    handoff_note = excluded.handoff_note, handoff_by = excluded.handoff_by, handoff_at = excluded.handoff_at,
    updated_at = now();
end;
$$;

-- Non letta: messaggi arrivati dopo l'ultima lettura, oppure una conversazione passata a me o al mio reparto
create or replace function public.mail_is_unread(p_thread uuid)
returns boolean language sql stable security definer set search_path = public as $$
  with st as (
    select coalesce(
      (select s.last_read_at from public.mail_person_state s where s.thread_id = p_thread and s.user_id = auth.uid()),
      (select m.created_at from public.team_members m where m.user_id = auth.uid()),
      '-infinity'::timestamptz) as seen
  )
  select exists (
    select 1 from public.mail_messages x, st
    where x.thread_id = p_thread and not x.draft and x.created_at > st.seen
      and (x.author_id is distinct from public.my_company()
           or (x.kind = 'messaggio' and coalesce(x.author_person, x.author_id) is distinct from auth.uid()))
  ) or exists (
    select 1 from public.mail_assignments a, st
    where a.thread_id = p_thread and a.company_id = public.my_company()
      and (a.assignee_id = auth.uid() or (a.assignee_id is null and a.department is not null and a.department = public.team_department(auth.uid())))
      and a.handoff_by is distinct from auth.uid() and a.handoff_at > st.seen
  );
$$;

drop function if exists public.mail_list(text, text, integer, integer);
create or replace function public.mail_list(p_folder text, p_query text, p_limit integer, p_offset integer)
returns table(thread_id uuid, subject text, kind text, order_id uuid, last_message_at timestamptz, unread boolean, starred boolean, archived boolean,
              participants jsonb, last_author text, last_snippet text, has_attachments boolean, messages_count integer,
              assignee_id uuid, assignee_name text, is_private boolean, handed_to_me boolean, department text)
language sql stable security definer set search_path = public as $$
  with mine as (
    select t.*, coalesce(s.starred, false) as p_starred, coalesce(s.archived, false) as p_archived,
           a.assignee_id as a_assignee, coalesce(a.private, false) as a_private, a.department as a_dept,
           ((a.assignee_id = auth.uid() or (a.assignee_id is null and a.department is not null and a.department = public.team_department(auth.uid())))
             and a.handoff_by is not null and a.handoff_by <> auth.uid()) as a_handed
    from public.mail_threads t
    join public.mail_participants p on p.thread_id = t.id and p.user_id = public.my_company()
    left join public.mail_person_state s on s.thread_id = t.id and s.user_id = auth.uid()
    left join public.mail_assignments a on a.thread_id = t.id and a.company_id = public.my_company()
    where public.mail_can_see(t.id)
  )
  select m.id, m.subject, m.kind, m.order_id, m.last_message_at,
         public.mail_is_unread(m.id),
         m.p_starred, m.p_archived,
         (select jsonb_agg(jsonb_build_object('id', pp.user_id, 'name', coalesce(np.business_name, pr.agency_name, pr.full_name, 'Professionista')) order by pp.added_at)
            from public.mail_participants pp join public.profiles pr on pr.id = pp.user_id left join public.network_profiles np on np.user_id = pp.user_id
            where pp.thread_id = m.id and pp.user_id <> public.my_company()),
         (select case when x.author_id = public.my_company()
                      then case when coalesce(x.author_person, x.author_id) = auth.uid() then 'Tu'
                                else coalesce(nullif(split_part(trim(pa.full_name), ' ', 1), ''), 'Un collega') end
                      else coalesce(np.business_name, pr.agency_name, pr.full_name, '') end
            from public.mail_messages x
            left join public.profiles pr on pr.id = x.author_id left join public.network_profiles np on np.user_id = x.author_id
            left join public.profiles pa on pa.id = x.author_person
            where x.thread_id = m.id and not x.draft order by x.created_at desc limit 1),
         (select left(regexp_replace(x.body, '\s+', ' ', 'g'), 160) from public.mail_messages x
            where x.thread_id = m.id and not x.draft order by x.created_at desc limit 1),
         exists (select 1 from public.mail_attachments a join public.mail_messages x on x.id = a.message_id where a.thread_id = m.id and not x.draft),
         (select count(*)::int from public.mail_messages x where x.thread_id = m.id and not x.draft),
         m.a_assignee,
         (select coalesce(nullif(trim(pr.full_name), ''), pr.email) from public.profiles pr where pr.id = m.a_assignee),
         m.a_private,
         coalesce(m.a_handed, false),
         m.a_dept
  from mine m
  where (
      (p_folder = 'inbox' and not m.p_archived and (
         exists (select 1 from public.mail_messages x where x.thread_id = m.id and not x.draft and x.author_id is distinct from public.my_company())
         or coalesce(m.a_handed, false)))
   or (p_folder = 'sent' and exists (select 1 from public.mail_messages x where x.thread_id = m.id and not x.draft and x.kind = 'messaggio'
                                       and x.author_id = public.my_company() and coalesce(x.author_person, x.author_id) = auth.uid()))
   or (p_folder = 'starred' and m.p_starred)
   or (p_folder = 'archived' and m.p_archived)
   or (p_folder = 'orders' and m.order_id is not null and not m.p_archived)
   or (p_folder = 'mine' and m.a_assignee = auth.uid() and not m.p_archived)
   or (p_folder = 'general' and m.a_assignee is null and m.a_dept is null and not m.p_archived)
   or (p_folder = 'dept' and m.a_assignee is null and m.a_dept is not null and not m.p_archived)
   or (p_folder = 'private' and m.a_private)
   or (p_folder = 'all')
  )
  and (
    p_query is null or p_query = ''
    or m.subject ilike '%' || p_query || '%'
    or exists (select 1 from public.mail_messages x where x.thread_id = m.id and not x.draft and x.body ilike '%' || p_query || '%')
    or exists (select 1 from public.mail_attachments a where a.thread_id = m.id and a.name ilike '%' || p_query || '%')
    or exists (select 1 from public.mail_participants pp join public.profiles pr on pr.id = pp.user_id left join public.network_profiles np on np.user_id = pp.user_id
               where pp.thread_id = m.id and pp.user_id <> public.my_company() and coalesce(np.business_name, pr.agency_name, pr.full_name, '') ilike '%' || p_query || '%')
  )
  and exists (select 1 from public.mail_messages x where x.thread_id = m.id and not x.draft)
  order by m.last_message_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 100) offset greatest(coalesce(p_offset, 0), 0);
$$;

-- Notifiche: a chi segue la conversazione (o al suo sostituto), ai membri del reparto, altrimenti ai titolari
create or replace function public.mail_notify_targets(p_message uuid)
returns table(user_id uuid, email text, send_email boolean, endpoint text, p256dh text, auth_key text)
language plpgsql security definer set search_path = public as $$
declare
  m public.mail_messages%rowtype;
begin
  select * into m from public.mail_messages where id = p_message and author_id = public.my_company() and not draft;
  if not found then return; end if;
  return query
  with recipients as (
    select p.user_id, (p.last_notified_at is null or p.last_notified_at < now() - interval '10 minutes') as mail_ok
    from public.mail_participants p
    where p.thread_id = m.thread_id and p.user_id <> public.my_company()
  ), upd as (
    update public.mail_participants p set last_notified_at = now()
    from recipients r where p.thread_id = m.thread_id and p.user_id = r.user_id and r.mail_ok
    returning p.user_id
  ), people as (
    select r.user_id as company_id, pid as person_id, (r.mail_ok and pid = r.user_id) as mail_ok
    from recipients r
    left join public.mail_assignments a on a.thread_id = m.thread_id and a.company_id = r.user_id
    cross join lateral unnest(
      case
        when a.assignee_id is not null then array[public.team_effective_person(a.assignee_id)]
        when a.department is not null then public.team_target_people(r.user_id, 'dept:' || a.department)
        else public.team_titolari(r.user_id)
      end) as pid
  )
  select pe.company_id, pr.email, pe.mail_ok and pr.email not like '%@demo.grandroute.invalid', ps.endpoint, ps.p256dh, ps.auth
  from people pe
  join public.profiles pr on pr.id = pe.person_id
  left join public.push_subscriptions ps on ps.profile_id = pe.person_id;
end;
$$;

-- 7) Notifiche di ordini e fatture: a chi spetta, non solo a chi ha aperto l'account ------------------------------
create or replace function public.network_party_push_targets(p_order uuid, p_invoice uuid)
returns table(endpoint text, p256dh text, auth_key text)
language sql stable security definer set search_path = public as $$
  select ps.endpoint, ps.p256dh, ps.auth
  from public.push_subscriptions ps
  where ps.profile_id = any (public.team_notify_people(
    public.network_counterpart_of(p_order, p_invoice), case when p_invoice is not null and p_order is null then 'invoices' else 'orders' end, p_order));
$$;

create or replace function public.network_user_push_targets(p_secret text, p_user uuid)
returns table(endpoint text, p256dh text, auth_key text)
language plpgsql security definer set search_path = public as $$
begin
  if p_secret is null or p_secret <> (select value from public.app_secrets where key = 'cron_secret') then
    raise exception 'not allowed';
  end if;
  return query select ps.endpoint, ps.p256dh, ps.auth from public.push_subscriptions ps
    where ps.profile_id = any (public.team_target_people(p_user, 'general'));
end;
$$;

-- Notifiche a una persona (per le riconferme smistate)
create or replace function public.team_person_push_targets(p_secret text, p_person uuid)
returns table(endpoint text, p256dh text, auth_key text)
language plpgsql security definer set search_path = public as $$
begin
  if p_secret is null or p_secret <> (select value from public.app_secrets where key = 'cron_secret') then
    raise exception 'not allowed';
  end if;
  return query select ps.endpoint, ps.p256dh, ps.auth from public.push_subscriptions ps where ps.profile_id = p_person;
end;
$$;

-- 8) Riconferme: a chi vanno le email dei fornitori ---------------------------------------------------------------
-- «Ognuno le proprie pratiche» (chi segue il viaggio) oppure «una persona le riceve tutte»; la copia aggiunge l'altra
-- strada; se non c'è nessuno, il ripiego è l'addetto, poi i titolari. Chiamata dall'attività programmata (con il segreto)
-- o dal fornitore che invia la bozza (deve essere il fornitore di quegli ordini).
create or replace function public.team_reconfirm_recipients(p_secret text, p_buyer uuid, p_orders uuid[])
returns table(person_id uuid, email text, order_ids uuid[])
language plpgsql security definer set search_path = public as $$
declare
  r public.team_routing%rowtype;
  v_addetto uuid;
begin
  if p_secret is not null then
    if p_secret <> (select value from public.app_secrets where key = 'cron_secret') then raise exception 'not allowed'; end if;
  elsif auth.uid() is null or exists (
    select 1 from public.network_orders o
    where o.id = any (p_orders) and (o.seller_id <> public.my_company() or o.buyer_id <> p_buyer)) then
    raise exception 'not allowed';
  end if;

  if not public.team_has_members(p_buyer) then
    return query select p_buyer, (select pr.email from public.profiles pr where pr.id = p_buyer), p_orders;
    return;
  end if;

  select * into r from public.team_routing where company_id = p_buyer;
  v_addetto := case when r.reconfirm_person is not null and public.team_company_of(r.reconfirm_person) = p_buyer
                    then public.team_effective_person(r.reconfirm_person) end;
  return query
  with per_order as (
    select o.id as oid, public.team_order_follower(o.id, p_buyer) as follower
    from public.network_orders o where o.id = any (p_orders) and o.buyer_id = p_buyer
  ), picks as (
    select po.oid,
           unnest(case
             when coalesce(r.reconfirm_mode, 'own') = 'person' and v_addetto is not null then
               array[v_addetto] || case when coalesce(r.reconfirm_copy, false) and po.follower is not null then array[po.follower] else '{}'::uuid[] end
             when po.follower is not null then
               array[po.follower] || case when coalesce(r.reconfirm_copy, false) and v_addetto is not null then array[v_addetto] else '{}'::uuid[] end
             when v_addetto is not null then array[v_addetto]
             else public.team_target_people(p_buyer, 'general')
           end) as pid
    from per_order po
  )
  select k.pid, pr.email, array_agg(distinct k.oid)
  from picks k join public.profiles pr on pr.id = k.pid
  where pr.email not like '%@demo.grandroute.invalid'
  group by k.pid, pr.email;
end;
$$;

-- 9) Interni e Smistamento: salvataggi controllati --------------------------------------------------------------
create or replace function public.team_interno_save(p_user uuid, p_job_title text, p_department text, p_extension text, p_visible boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_company uuid := public.team_company_of(p_user);
begin
  if auth.uid() is null or v_company is distinct from public.my_company() then raise exception 'non_autorizzato'; end if;
  if p_user <> auth.uid() and public.my_team_role() <> 'titolare' then raise exception 'non_autorizzato'; end if;
  if p_department is not null and p_department not in ('direzione', 'booking', 'operativo', 'contabilita') then raise exception 'reparto'; end if;
  insert into public.team_interni (user_id, company_id, job_title, department, extension, partner_visible, updated_at)
  values (p_user, v_company, nullif(left(trim(coalesce(p_job_title, '')), 80), ''), p_department,
          nullif(left(trim(coalesce(p_extension, '')), 12), ''), coalesce(p_visible, false), now())
  on conflict (user_id) do update set
    job_title = excluded.job_title, department = excluded.department, extension = excluded.extension,
    partner_visible = excluded.partner_visible, updated_at = now();
end;
$$;

create or replace function public.team_away_save(p_user uuid, p_from date, p_until date, p_substitute uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_company uuid := public.team_company_of(p_user);
begin
  if auth.uid() is null or v_company is distinct from public.my_company() then raise exception 'non_autorizzato'; end if;
  if p_user <> auth.uid() and public.my_team_role() <> 'titolare' then raise exception 'non_autorizzato'; end if;
  if p_from is null and p_until is null then
    update public.team_interni set away_from = null, away_until = null, substitute_id = null, updated_at = now() where user_id = p_user;
    return;
  end if;
  if p_from is null or p_until is null or p_until < p_from then raise exception 'date'; end if;
  if p_substitute is null or p_substitute = p_user or public.team_company_of(p_substitute) is distinct from v_company then raise exception 'sostituto'; end if;
  insert into public.team_interni (user_id, company_id, away_from, away_until, substitute_id, updated_at)
  values (p_user, v_company, p_from, p_until, p_substitute, now())
  on conflict (user_id) do update set away_from = p_from, away_until = p_until, substitute_id = p_substitute, updated_at = now();
end;
$$;

create or replace function public.team_routing_save(
  p_mode text, p_person uuid, p_copy boolean, p_orders text, p_invoices text, p_general text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_company uuid := public.my_company();
  t text;
begin
  if auth.uid() is null or public.my_team_role() <> 'titolare' then raise exception 'non_autorizzato'; end if;
  if p_mode not in ('own', 'person') then raise exception 'modo'; end if;
  if p_person is not null and public.team_company_of(p_person) is distinct from v_company then raise exception 'persona'; end if;
  if p_mode = 'person' and p_person is null then raise exception 'persona'; end if;
  foreach t in array array[p_orders, p_invoices, p_general] loop
    if t is null or not (t = 'general' or t ~ '^dept:(direzione|booking|operativo|contabilita)$'
                         or (t ~ '^person:[0-9a-f-]{36}$' and public.team_company_of(substr(t, 8)::uuid) = v_company)) then
      raise exception 'destinazione';
    end if;
  end loop;
  insert into public.team_routing (company_id, reconfirm_mode, reconfirm_person, reconfirm_copy, orders_target, invoices_target, general_target, updated_at)
  values (v_company, p_mode, p_person, coalesce(p_copy, false), p_orders, p_invoices, p_general, now())
  on conflict (company_id) do update set
    reconfirm_mode = excluded.reconfirm_mode, reconfirm_person = excluded.reconfirm_person, reconfirm_copy = excluded.reconfirm_copy,
    orders_target = excluded.orders_target, invoices_target = excluded.invoices_target, general_target = excluded.general_target,
    updated_at = now();
end;
$$;

-- Cosa vede un partner quando scrive a un'agenzia: le persone contattabili e i reparti
create or replace function public.team_contacts(p_company uuid)
returns table(kind text, ref text, name text, job_title text, department text, extension text)
language sql stable security definer set search_path = public as $$
  select * from (
    select 'person'::text as kind, 'person:' || i.user_id::text as ref,
           coalesce(nullif(trim(pr.full_name), ''), 'Collega') as name, i.job_title, public.team_department(i.user_id) as department, i.extension
    from public.team_interni i join public.profiles pr on pr.id = i.user_id
    where i.company_id = p_company and i.partner_visible
    union all
    select 'dept', 'dept:' || d, case d when 'booking' then 'Booking' when 'operativo' then 'Operativo' when 'contabilita' then 'Contabilità' else 'Direzione' end, null, d, null
    from unnest(array['booking', 'operativo', 'contabilita', 'direzione']) d
    where exists (select 1 from (select p_company as u union select m.user_id from public.team_members m where m.company_id = p_company) x
                  where public.team_department(u) = d)
  ) c
  where auth.uid() is not null and public.team_has_members(p_company)
    and (p_company = public.my_company() or public.network_are_partners(public.my_company(), p_company));
$$;

-- Cosa può chiamare il browser
grant execute on function
  public.team_contacts(uuid), public.team_interno_save(uuid, text, text, text, boolean), public.team_away_save(uuid, date, date, uuid),
  public.team_routing_save(text, uuid, boolean, text, text, text), public.mail_assign_dept(uuid, text, text),
  public.mail_start(uuid, text, uuid[], text, jsonb), public.mail_list(text, text, integer, integer) to authenticated;
-- Gli appoggi interni li usano solo le funzioni sicure qui sopra: il browser non può chiamarli
revoke execute on function
  public.team_company_of(uuid), public.team_department(uuid), public.team_is_away(uuid), public.team_effective_person(uuid),
  public.team_titolari(uuid), public.team_has_members(uuid), public.team_covered_by_me(), public.team_target_people(uuid, text),
  public.team_order_follower(uuid, uuid), public.team_notify_people(uuid, text, uuid), public.team_target_public(uuid, text),
  public.team_apply_target(uuid, uuid, text), public.mail_assign_on_join()
from public, anon, authenticated;
-- Riconferme smistate: l'attività programmata (con il segreto) o il fornitore che invia la bozza
revoke execute on function public.team_reconfirm_recipients(text, uuid, uuid[]), public.team_person_push_targets(text, uuid) from public;
grant execute on function public.team_reconfirm_recipients(text, uuid, uuid[]), public.team_person_push_targets(text, uuid) to anon, authenticated;
