-- 0120 · La casella Gmail collegata, per inviare le email scritte da Zefiro
--
-- Una riga per persona: l'indirizzo della casella e la chiave data da Google, cifrata dal sito (nel database è illeggibile).
-- La chiave permette solo di INVIARE, non di leggere la posta. La riga la vede e la cancella solo la persona: né i colleghi né
-- il titolare. Se l'account si elimina, sparisce anche lei.
--
-- Da eseguire DOPO la pubblicazione del codice. Prima, «Collega Gmail» non riesce a salvare.

create table if not exists public.gmail_links (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  address text not null check (char_length(address) between 5 and 254 and address like '%@%'),
  token text not null check (token like 'enc:%' and char_length(token) < 4000),
  linked_at timestamptz not null default now()
);
alter table public.gmail_links enable row level security;
drop policy if exists gmail_links_own on public.gmail_links;
create policy gmail_links_own on public.gmail_links
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
revoke all on public.gmail_links from public, anon, authenticated;
grant select, insert, update, delete on public.gmail_links to authenticated;

-- regola della verifica in due passaggi (0097) anche sulla nuova tabella
select public.mfa_apply_rule();
