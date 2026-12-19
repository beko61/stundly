-- ============================================================
-- 050_notdienst_updated_at.sql — notdienst_entries.updated_at bei jeder Aenderung setzen
--
-- Wie 048 fuer time_entries: Die Spalte updated_at gibt es seit 004, sie blieb aber
-- auf dem Anlege-Zeitpunkt (kein Trigger). Der Offline-Sync vergleicht updated_at,
-- damit eine Offline-Aenderung keine neuere Server-Aenderung (z. B. "ueberwiesen"
-- durch die Firma) ueberschreibt.
--
-- Keine Daten werden geaendert. Idempotent.
-- ============================================================

-- Gleiche Funktion wie in 048 (create or replace, falls 048 noch nicht lief)
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_notdienst_entries_updated_at on public.notdienst_entries;
create trigger set_notdienst_entries_updated_at
  before update on public.notdienst_entries
  for each row execute function public.set_updated_at();

select 'Migration 050 erfolgreich: notdienst_entries.updated_at per Trigger.' as result;
