-- 0099 — Autore e licenza delle foto delle attività
--
-- Zefiro può aggiungere alle attività foto libere di Wikimedia Commons. Quasi tutte hanno una licenza Creative Commons
-- che chiede di citare l'autore: lo salviamo qui e il sito lo mostra in piccolo solo quando la foto è aperta a
-- schermo intero. Le foto di pubblico dominio o CC0 non hanno autore da citare (credit vuoto).
-- Per queste foto file_path vale «wikimedia:<nome del file>»: non sono nel nostro archivio e la pulizia dei file
-- (0096) le ignora perché il percorso non inizia con la cartella dell'agenzia.

alter table public.activity_photos add column if not exists credit text;
alter table public.activity_photos add column if not exists source_url text;
