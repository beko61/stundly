-- ============================================================
-- 048_time_entries_updated_at.sql — time_entries.updated_at bei jeder Aenderung setzen
--
-- Bisher blieb updated_at auf dem Anlege-Zeitpunkt (kein Trigger). Der Offline-Sync
-- vergleicht updated_at, damit eine Offline-Aenderung keine neuere Server-Aenderung
-- (z. B. Korrektur durch den Chef) ueberschreibt.
--
-- Keine Daten werden geaendert. Idempotent.
-- ============================================================

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_time_entries_updated_at on public.time_entries;
create trigger set_time_entries_updated_at
  before update on public.time_entries
  for each row execute function public.set_updated_at();
