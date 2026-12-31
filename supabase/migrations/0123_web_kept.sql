-- 0123 · Le risposte approvate restano per sempre
--
-- Una risposta trovata su internet scade dopo 30 giorni (0119). Quando l'agente la approva, Zefiro la tiene senza scadenza:
--  · web_kept: la copia dell'agenzia, con la domanda e le eventuali correzioni. La vedono e la cambiano solo i colleghi.
--  · web_finds.kept: se approvata così com'è, non scade nemmeno nella memoria comune. Lì non c'è la domanda né chi l'ha approvata.
--
-- Da eseguire DOPO la pubblicazione del codice e dopo la 0122. Prima, il pulsante per approvare risponde «non salvata».

create table if not exists public.web_kept (
  owner_id uuid not null default public.my_company() references public.profiles (id) on delete cascade,
  ask_key text not null check (ask_key ~ '^[0-9a-f]{64}$'),
  lang text not null check (lang in ('it', 'en')),
  question text not null check (char_length(question) between 3 and 300),
  -- firmata dal sito, come in web_finds: una riga scritta in altro modo non si mostra
  result text not null check (char_length(result) between 2 and 60000),
  sign text not null check (char_length(sign) between 20 and 100),
  edited boolean not null default false,
  -- ricontrollata dopo 30 giorni e trovata diversa: la proposta nuova, finché l'agente non sceglie
  news text check (news is null or char_length(news) <= 60000),
  news_sign text,
  -- ultimo ricontrollo pagato, riuscito o no: al massimo uno ogni 30 giorni
  checked_on date,
  kept_at timestamptz not null default now(),
  primary key (owner_id, ask_key)
);
alter table public.web_kept enable row level security;
drop policy if exists web_kept_company on public.web_kept;
create policy web_kept_company on public.web_kept
  for all to authenticated
  using (owner_id = (select public.my_company()))
  with check (owner_id = (select public.my_company()));
revoke all on public.web_kept from public, anon, authenticated;
grant select, insert, update, delete on public.web_kept to authenticated;

alter table public.web_finds add column if not exists kept boolean not null default false;

-- come in 0119, e in più dice se è approvata
drop function if exists public.web_find(text);
create function public.web_find(p_key text)
returns table (result text, sign text, kept boolean)
language sql
stable
security definer
set search_path = public
as $$
  select w.result, w.sign, w.kept from public.web_finds w
   where w.ask_key = p_key and (w.kept or w.found_at > now() - interval '30 days') and (select auth.uid()) is not null;
$$;
revoke all on function public.web_find(text) from public, anon;
grant execute on function public.web_find(text) to authenticated;

-- come in 0122: le approvate non scadono. Una ricerca rifatta prende il posto della vecchia e va approvata di nuovo
create or replace function public.web_find_save(p_key text, p_found text, p_sign text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then return; end if;
  delete from public.web_asks where found_on <= current_date - 30;
  delete from public.web_finds where found_at < now() - interval '30 days' and not kept;
  if (select count(*) from public.web_finds where not kept) >= 20000 and not exists (select 1 from public.web_finds where ask_key = p_key) then return; end if;
  insert into public.web_finds (ask_key, result, sign) values (p_key, p_found, p_sign)
  on conflict (ask_key) do update set result = excluded.result, sign = excluded.sign, found_at = now(), kept = false;
end;
$$;
revoke all on function public.web_find_save(text, text, text) from public, anon;
grant execute on function public.web_find_save(text, text, text) to authenticated;

-- Approvata così com'è: non scade più. Il testo non si può cambiare da qui.
create or replace function public.web_find_keep(p_key text)
returns void
language sql
security definer
set search_path = public
as $$
  update public.web_finds set kept = true where ask_key = p_key and (select auth.uid()) is not null;
$$;
revoke all on function public.web_find_keep(text) from public, anon;
grant execute on function public.web_find_keep(text) to authenticated;

-- regola della verifica in due passaggi (0097) anche sulla nuova tabella
select public.mfa_apply_rule();
