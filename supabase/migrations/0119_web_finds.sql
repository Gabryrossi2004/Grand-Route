-- 0119 · Ricerche su internet di Zefiro: la memoria di quelle già fatte
--
-- Una ricerca costa qualche centesimo di AI: per 30 giorni la stessa domanda si risponde con quello che si è già trovato, per
-- tutte le agenzie (hotel, ristoranti, orari: sono informazioni pubbliche).
-- Nessun dato personale: della domanda resta solo un'impronta illeggibile, e non si salva chi l'ha fatta.
-- La tabella non si legge né si scrive direttamente. Il sito firma ogni ricerca e mostra solo quelle con la sua firma.
--
-- Da eseguire DOPO la pubblicazione del codice. Prima, le ricerche funzionano ma ogni volta si rifanno.

create table if not exists public.web_finds (
  ask_key text primary key check (ask_key ~ '^[0-9a-f]{64}$'),
  result text not null check (char_length(result) between 2 and 60000),
  sign text not null check (char_length(sign) between 20 and 100),
  found_at timestamptz not null default now()
);
create index if not exists web_finds_found_at_idx on public.web_finds (found_at);
alter table public.web_finds enable row level security;
revoke all on public.web_finds from public, anon, authenticated;

create or replace function public.web_find(p_key text)
returns table (result text, sign text)
language sql
stable
security definer
set search_path = public
as $$
  select w.result, w.sign from public.web_finds w
   where w.ask_key = p_key and w.found_at > now() - interval '30 days' and (select auth.uid()) is not null;
$$;
revoke all on function public.web_find(text) from public, anon;
grant execute on function public.web_find(text) to authenticated;

-- Salva una ricerca e butta quelle vecchie. Al massimo 20.000 righe.
create or replace function public.web_find_save(p_key text, p_found text, p_sign text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then return; end if;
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
