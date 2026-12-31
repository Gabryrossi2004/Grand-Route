-- 0122 · «Le tue ricerche»: la cronologia delle ricerche su internet di Zefiro
--
-- Ogni persona ritrova le ricerche che ha fatto finché rivederle è gratis (30 giorni, 0119). Le vede e le cancella solo lei: né i
-- colleghi né il titolare. Qui c'è la domanda; la risposta resta in web_finds, che non sa chi l'ha chiesta.
--
-- Da eseguire DOPO la pubblicazione del codice. Prima, le ricerche funzionano ma la cronologia resta vuota.

create table if not exists public.web_asks (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ask_key text not null check (ask_key ~ '^[0-9a-f]{64}$'),
  lang text not null check (lang in ('it', 'en')),
  question text not null check (char_length(question) between 3 and 300),
  found_on date not null,
  asked_at timestamptz not null default now(),
  primary key (user_id, ask_key)
);
create index if not exists web_asks_found_on_idx on public.web_asks (found_on);
alter table public.web_asks enable row level security;
drop policy if exists web_asks_own on public.web_asks;
create policy web_asks_own on public.web_asks
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
revoke all on public.web_asks from public, anon, authenticated;
grant select, insert, update, delete on public.web_asks to authenticated;

-- come in 0119, e in più butta le domande scadute di tutti
create or replace function public.web_find_save(p_key text, p_found text, p_sign text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then return; end if;
  delete from public.web_asks where found_on <= current_date - 30;
  delete from public.web_finds where found_at < now() - interval '30 days';
  if (select count(*) from public.web_finds) >= 20000 and not exists (select 1 from public.web_finds where ask_key = p_key) then return; end if;
  insert into public.web_finds (ask_key, result, sign) values (p_key, p_found, p_sign)
  on conflict (ask_key) do update set result = excluded.result, sign = excluded.sign, found_at = now();
end;
$$;
revoke all on function public.web_find_save(text, text, text) from public, anon;
grant execute on function public.web_find_save(text, text, text) to authenticated;

-- regola della verifica in due passaggi (0097) anche sulla nuova tabella
select public.mfa_apply_rule();
