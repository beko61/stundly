-- ============================================================
-- 047_time_entry_checks.sql — Zeiteintrag-Pruefung in der Datenbank (Audit 16.12.2026, #1)
--
-- Die App schreibt time_entries direkt (Supabase-Client, RLS). Die Pruefung im Fenster
-- (TimeEntryModal) kann umgangen werden — deshalb dieselben Regeln als CHECK:
--   1. Pause nie negativ
--   2. Wenn Beginn und Ende gesetzt: Beginn <> Ende und Pause < Arbeitsdauer
--      (Nachtschicht ueber Mitternacht, z. B. 22:00-06:00 = 480 Min., bleibt gueltig)
--
-- NOT VALID: bestehende Zeilen werden NICHT geprueft und NICHT geaendert; nur neue
-- Eintraege und Aenderungen muessen die Regeln erfuellen. Idempotent.
--
-- Vorher pruefen, ob es alte Problemzeilen gibt (nur lesen):
--   select id, user_id, date, start_time, end_time, break_minutes from public.time_entries
--   where break_minutes < 0
--      or (start_time is not null and end_time is not null and (
--            start_time = end_time
--         or break_minutes >= (case when end_time > start_time
--                then extract(epoch from (end_time - start_time)) / 60
--                else 1440 - extract(epoch from (start_time - end_time)) / 60 end)));
-- Solche Zeilen lassen sich erst wieder speichern, wenn die Zeiten korrigiert sind.
-- Danach optional: alter table public.time_entries validate constraint time_entries_break_nonneg;
--                  alter table public.time_entries validate constraint time_entries_break_lt_duration;
-- ============================================================

alter table public.time_entries drop constraint if exists time_entries_break_nonneg;
alter table public.time_entries
  add constraint time_entries_break_nonneg
  check (break_minutes >= 0) not valid;

alter table public.time_entries drop constraint if exists time_entries_break_lt_duration;
alter table public.time_entries
  add constraint time_entries_break_lt_duration
  check (
    start_time is null or end_time is null or (
      start_time <> end_time
      and break_minutes < (case when end_time > start_time
            then extract(epoch from (end_time - start_time)) / 60
            else 1440 - extract(epoch from (start_time - end_time)) / 60 end)
    )
  ) not valid;
