-- 0118 · Zefiro impara
--
-- Due tabelle, tutte e due senza dati personali:
--  · zefiro_learned: quello che Zefiro impara da una persona (le sue frasi, gli elenchi che chiede spesso, il saluto e la
--    chiusura delle sue email). La vede e la cancella solo lei. Al posto dei nomi c'è «…».
--  · zefiro_phrases: le frasi non capite, mandate solo da chi ha accettato. Non dicono chi le ha scritte né di quale
--    agenzia: contano soltanto quante volte sono arrivate. Quelle approvate dal team valgono per tutti.
-- Numeri e indirizzi email li rifiuta il database stesso.
--
-- Da eseguire DOPO la pubblicazione del codice. Prima, Zefiro funziona come sempre e non impara.

create table if not exists public.zefiro_learned (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('phrase', 'habit', 'mail')),
  say text not null check (char_length(say) between 1 and 120 and say !~ '[0-9@]'),
  means text not null check (char_length(means) between 1 and 120 and means !~ '[0-9@]'),
  uses integer not null default 1 check (uses > 0),
  used_at timestamptz not null default now(),
  unique (user_id, kind, say)
);
alter table public.zefiro_learned enable row level security;
drop policy if exists zefiro_learned_own on public.zefiro_learned;
create policy zefiro_learned_own on public.zefiro_learned
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
revoke all on public.zefiro_learned from public, anon, authenticated;
grant select, insert, update, delete on public.zefiro_learned to authenticated;

-- Salva una cosa imparata, o conta una volta in più quella che c'è già. Al massimo 200 per persona.
create or replace function public.zefiro_learn(p_kind text, p_say text, p_means text)
returns void
language sql
security invoker
set search_path = public
as $$
  insert into public.zefiro_learned (kind, say, means)
  select p_kind, p_say, p_means
   where (select count(*) from public.zefiro_learned where user_id = (select auth.uid())) < 200
      or exists (select 1 from public.zefiro_learned where user_id = (select auth.uid()) and kind = p_kind and say = p_say)
  on conflict (user_id, kind, say) do update
     set means = excluded.means, uses = zefiro_learned.uses + 1, used_at = now();
$$;
revoke all on function public.zefiro_learn(text, text, text) from public, anon;
grant execute on function public.zefiro_learn(text, text, text) to authenticated;

create table if not exists public.zefiro_phrases (
  say text primary key check (char_length(say) between 2 and 120 and say !~ '[0-9@]'),
  -- cosa vuol dire: lo propone chi l'ha insegnato al suo Zefiro, lo decide il team
  means text check (means is null or (char_length(means) between 1 and 120 and means !~ '[0-9@]')),
  status text not null default 'new' check (status in ('new', 'taught', 'ignored')),
  times integer not null default 1,
  last_seen date not null default current_date
);
alter table public.zefiro_phrases enable row level security;
drop policy if exists zefiro_phrases_taught on public.zefiro_phrases;
create policy zefiro_phrases_taught on public.zefiro_phrases
  for select to authenticated
  using (status = 'taught' or (select public.is_platform_admin()));
drop policy if exists zefiro_phrases_admin on public.zefiro_phrases;
create policy zefiro_phrases_admin on public.zefiro_phrases
  for update to authenticated
  using ((select public.is_platform_admin()))
  with check ((select public.is_platform_admin()));
revoke all on public.zefiro_phrases from public, anon, authenticated;
grant select, update on public.zefiro_phrases to authenticated;

-- Una frase non capita, già ripulita dal server. Vale solo se la persona ha acceso la condivisione; non si salva chi è.
create or replace function public.zefiro_share_phrase(p_say text, p_means text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and ai_preferences ->> 'zefiro_share' = 'on') then return; end if;
  if not exists (select 1 from public.zefiro_phrases where say = p_say) and (select count(*) from public.zefiro_phrases) >= 5000 then return; end if;
  insert into public.zefiro_phrases (say, means) values (p_say, p_means)
  on conflict (say) do update
     set times = zefiro_phrases.times + 1, last_seen = current_date,
         means = case when zefiro_phrases.status = 'new' then coalesce(zefiro_phrases.means, excluded.means) else zefiro_phrases.means end;
end;
$$;
revoke all on function public.zefiro_share_phrase(text, text) from public, anon;
grant execute on function public.zefiro_share_phrase(text, text) to authenticated;

-- regola della verifica in due passaggi (0097) anche sulle nuove tabelle
select public.mfa_apply_rule();
