-- 0117 — Scheda cliente: sesso e date di rilascio di passaporto e carta d'identità
--
-- Zefiro li legge dalla foto del documento (sul computer dell'agenzia, senza AI). Come gli altri dati del documento
-- arrivano già cifrati dal sito, quindi sono testo. Valgono le regole di accesso che la tabella ha già.
--
-- Da eseguire DOPO la pubblicazione del codice. Prima, il sito salva la scheda senza questi tre campi.

alter table public.clients
  add column if not exists passport_issue_date text,
  add column if not exists id_card_issue_date text,
  add column if not exists gender text;

-- Nel registro delle modifiche compaiono con il loro nome, come gli altri campi della scheda
do $$
declare
  f regprocedure := to_regprocedure('public.audit_row()');
  src text;
begin
  if f is null then return; end if;
  src := pg_get_functiondef(f);
  if position('passport_issue_date' in src) = 0 then
    execute replace(src, '"passport_expiry":"Scadenza passaporto"}',
      '"passport_expiry":"Scadenza passaporto","passport_issue_date":"Rilascio passaporto","id_card_issue_date":"Rilascio carta d''''identità","gender":"Sesso"}');
  end if;
end $$;
