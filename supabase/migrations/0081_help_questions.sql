-- 0081: «Chiedi a Zefiro come funziona»
-- Chi usa Grand Route fa una domanda sul funzionamento (dal giro guidato o da Zefiro in ogni pagina).
-- Zefiro risponde dalle risposte già date dal team (gratis) o con l'AI; se non sa, la domanda
-- passa al team di Grand Route, che risponde e può «insegnare» la risposta a Zefiro.
-- Le domande dicono anche quali pagine creano più dubbi: servono a migliorare il sito.

-- Risposte del team, valide per tutti: Zefiro le usa per primo
create table if not exists public.help_faq (
  id uuid primary key default gen_random_uuid(),
  question text not null check (char_length(question) between 3 and 300),
  answer text not null check (char_length(answer) between 1 and 3000),
  page text,
  uses integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.help_faq enable row level security;
revoke all on public.help_faq from anon;
grant select, insert, update, delete on public.help_faq to authenticated;
drop policy if exists "help_faq_read" on public.help_faq;
create policy "help_faq_read" on public.help_faq for select to authenticated using (true);
drop policy if exists "help_faq_admin" on public.help_faq;
create policy "help_faq_admin" on public.help_faq for all to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());

-- Le domande
create table if not exists public.help_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  asker_name text,
  page text check (page is null or char_length(page) <= 200),
  context text check (context is null or char_length(context) <= 120),
  -- domanda: dubbio sul funzionamento; idea: proposta o cosa manca (va dritta al team)
  kind text not null default 'domanda' check (kind in ('domanda', 'idea')),
  question text not null check (char_length(question) between 3 and 800),
  zefiro_answer text check (zefiro_answer is null or char_length(zefiro_answer) <= 3000),
  zefiro_source text check (zefiro_source is null or zefiro_source in ('faq', 'ai')),
  -- zefiro: ha risposto Zefiro; in_attesa: tocca al team; risposta: il team ha risposto; chiusa: archiviata
  status text not null default 'zefiro' check (status in ('zefiro', 'in_attesa', 'risposta', 'chiusa')),
  helpful boolean,
  admin_answer text check (admin_answer is null or char_length(admin_answer) <= 3000),
  answered_at timestamptz,
  seen_at timestamptz,
  ai_cost_eur numeric(10, 5) not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists help_questions_user_idx on public.help_questions (user_id, created_at desc);
create index if not exists help_questions_status_idx on public.help_questions (status, created_at desc);
alter table public.help_questions enable row level security;
revoke all on public.help_questions from anon;
grant select, insert on public.help_questions to authenticated;
grant update on public.help_questions to authenticated;

drop policy if exists "help_q_select" on public.help_questions;
create policy "help_q_select" on public.help_questions for select to authenticated
  using (user_id = (select auth.uid()) or public.is_platform_admin());
-- si scrive solo a nome proprio, e si parte sempre da «zefiro» o «in_attesa» senza risposte del team
drop policy if exists "help_q_insert" on public.help_questions;
create policy "help_q_insert" on public.help_questions for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status in ('zefiro', 'in_attesa')
    and admin_answer is null and answered_at is null and helpful is null
  );
-- le modifiche dirette solo per il team; chi chiede usa le funzioni qui sotto
drop policy if exists "help_q_admin_update" on public.help_questions;
create policy "help_q_admin_update" on public.help_questions for update to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());

-- Il server salva la risposta di Zefiro sulla domanda appena fatta (solo sulle proprie, solo se non c'è già)
create or replace function public.help_set_zefiro_answer(p_id uuid, p_answer text, p_source text, p_known boolean, p_cost numeric)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_source not in ('faq', 'ai') then raise exception 'fonte non valida'; end if;
  update public.help_questions
     set zefiro_answer = left(p_answer, 3000),
         zefiro_source = p_source,
         status = case when p_known then 'zefiro' else 'in_attesa' end,
         ai_cost_eur = greatest(0, least(coalesce(p_cost, 0), 1))
   where id = p_id and user_id = auth.uid() and zefiro_answer is null and status in ('zefiro', 'in_attesa');
  if p_source = 'faq' then
    update public.help_faq set uses = uses + 1 where id in (
      select f.id from public.help_faq f where f.answer = left(p_answer, 3000) limit 1
    );
  end if;
end;
$$;
revoke all on function public.help_set_zefiro_answer(uuid, text, text, boolean, numeric) from public, anon;
grant execute on function public.help_set_zefiro_answer(uuid, text, text, boolean, numeric) to authenticated;

-- «Mi è stato utile» / «Non basta: chiedi al team»
create or replace function public.help_feedback(p_id uuid, p_helpful boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.help_questions
     set helpful = p_helpful,
         status = case when not p_helpful and status = 'zefiro' then 'in_attesa' else status end
   where id = p_id and user_id = auth.uid();
end;
$$;
revoke all on function public.help_feedback(uuid, boolean) from public, anon;
grant execute on function public.help_feedback(uuid, boolean) to authenticated;

-- Le risposte del team sono state lette
create or replace function public.help_mark_seen()
returns void
language sql
security definer
set search_path = public
as $$
  update public.help_questions set seen_at = now()
   where user_id = auth.uid() and status = 'risposta' and seen_at is null;
$$;
revoke all on function public.help_mark_seen() from public, anon;
grant execute on function public.help_mark_seen() to authenticated;

-- Quante risposte del team non ho ancora letto; e (per il team) quante domande aspettano
create or replace function public.help_counts()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'unseen', (select count(*) from public.help_questions where user_id = auth.uid() and status = 'risposta' and seen_at is null),
    'waiting', case when public.is_platform_admin() then (select count(*) from public.help_questions where status = 'in_attesa') else 0 end
  );
$$;
revoke all on function public.help_counts() from public, anon;
grant execute on function public.help_counts() to authenticated;

-- Il team risponde; se vuole, la risposta diventa una di quelle che Zefiro usa per tutti.
-- Restituisce email e notifiche di chi ha chiesto, per avvisarlo.
create or replace function public.admin_help_answer(p_id uuid, p_answer text, p_teach boolean, p_faq_question text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_page text;
begin
  if not public.is_platform_admin() then raise exception 'solo il team di Grand Route'; end if;
  if coalesce(btrim(p_answer), '') = '' then raise exception 'risposta vuota'; end if;
  update public.help_questions
     set admin_answer = left(btrim(p_answer), 3000), status = 'risposta', answered_at = now(), seen_at = null
   where id = p_id
   returning user_id, page into v_user, v_page;
  if v_user is null then raise exception 'domanda non trovata'; end if;
  if p_teach and coalesce(btrim(p_faq_question), '') <> '' then
    insert into public.help_faq (question, answer, page)
    values (left(btrim(p_faq_question), 300), left(btrim(p_answer), 3000), v_page);
  end if;
  return jsonb_build_object(
    'email', (select email from auth.users where id = v_user),
    'push', coalesce((
      select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth_key', s.auth))
      from public.push_subscriptions s where s.profile_id = v_user
    ), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.admin_help_answer(uuid, text, boolean, text) from public, anon;
grant execute on function public.admin_help_answer(uuid, text, boolean, text) to authenticated;
