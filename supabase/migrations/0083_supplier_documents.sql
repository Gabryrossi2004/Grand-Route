-- 0083: documenti con scadenza dei fornitori (patente, assicurazione, licenza, revisione, certificati)
-- Sono privati: li vede solo chi li carica. Il file (facoltativo) sta nella cartella personale del bucket «network-files».
-- Un promemoria automatico (notifica sul telefono + email) arriva 30 giorni prima, 7 giorni prima e il giorno della scadenza.

create table if not exists public.network_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null default 'altro' check (kind in ('patente', 'assicurazione', 'licenza', 'revisione', 'certificato', 'altro')),
  title text not null check (char_length(title) between 2 and 80),
  expires_on date,
  note text check (note is null or char_length(note) <= 300),
  path text check (path is null or (char_length(path) <= 300 and path not like '%..%')),
  size_bytes integer,
  mime text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists network_documents_user_idx on public.network_documents (user_id, expires_on);
create index if not exists network_documents_expiry_idx on public.network_documents (expires_on) where expires_on is not null;
alter table public.network_documents enable row level security;
revoke all on public.network_documents from anon;
grant select, insert, update, delete on public.network_documents to authenticated;
drop policy if exists "ndocs_own" on public.network_documents;
create policy "ndocs_own" on public.network_documents for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (path is null or path like (select auth.uid())::text || '/%'));

-- Al massimo 40 documenti a testa
create or replace function public.network_documents_limit()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from public.network_documents where user_id = new.user_id) >= 40 then
    raise exception 'Puoi tenere al massimo 40 documenti.';
  end if;
  return new;
end;
$$;
drop trigger if exists network_documents_limit_trg on public.network_documents;
create trigger network_documents_limit_trg before insert on public.network_documents
  for each row execute function public.network_documents_limit();

-- Promemoria già mandati: se il documento viene rinnovato (nuova data) i promemoria ripartono
create table if not exists public.network_document_reminders (
  document_id uuid not null references public.network_documents (id) on delete cascade,
  expires_on date not null,
  stage text not null check (stage in ('30', '7', '0')),
  sent_at timestamptz not null default now(),
  primary key (document_id, expires_on, stage)
);
alter table public.network_document_reminders enable row level security;
revoke all on public.network_document_reminders from anon, authenticated;

-- Quanti documenti sono scaduti o stanno per scadere (per la Home)
create or replace function public.network_documents_summary()
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select jsonb_build_object(
    'expired', count(*) filter (where expires_on < public.network_today()),
    'soon', count(*) filter (where expires_on >= public.network_today() and expires_on <= public.network_today() + 30),
    'total', count(*)
  )
  from public.network_documents where user_id = auth.uid();
$$;

-- Per l'attività programmata di ogni mattina (protetta dal segreto): i promemoria da mandare adesso.
-- Ogni promemoria viene «prenotato» qui e non si ripete.
create or replace function public.network_document_reminder_targets(p_secret text)
returns table (document_id uuid, user_id uuid, email text, title text, kind text, expires_on date, days_left integer, stage text, push jsonb)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_secret is null or p_secret <> (select value from public.app_secrets where key = 'cron_secret') then
    raise exception 'not allowed';
  end if;
  return query
  with due as (
    select d.id, d.user_id, d.title, d.kind, d.expires_on,
           (d.expires_on - public.network_today()) as left_days,
           case when d.expires_on - public.network_today() <= 0 then '0'
                when d.expires_on - public.network_today() <= 7 then '7'
                else '30' end as st
    from public.network_documents d
    where d.expires_on is not null
      and d.expires_on - public.network_today() between -14 and 30
  ), claimed as (
    insert into public.network_document_reminders (document_id, expires_on, stage)
    select due.id, due.expires_on, due.st from due
    on conflict do nothing
    returning network_document_reminders.document_id as cid, network_document_reminders.stage as cst
  )
  select due.id, due.user_id, p.email, due.title, due.kind, due.expires_on, due.left_days::integer, due.st,
         coalesce((
           select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth_key', s.auth))
           from public.push_subscriptions s where s.profile_id = due.user_id
         ), '[]'::jsonb)
  from due
  join claimed c on c.cid = due.id and c.cst = due.st
  join public.profiles p on p.id = due.user_id
  where p.email not like '%@demo.grandroute.invalid';
end;
$$;

revoke all on function public.network_documents_summary() from public, anon;
revoke all on function public.network_document_reminder_targets(text) from public;
grant execute on function public.network_documents_summary() to authenticated;
-- le attività programmate chiamano senza accesso utente (protette dal segreto)
grant execute on function public.network_document_reminder_targets(text) to anon, authenticated;
