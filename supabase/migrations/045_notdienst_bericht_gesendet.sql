-- 045_notdienst_bericht_gesendet.sql — Notdienst-Bericht "gesendet" merken (29.11.2026)
--
-- Nach "Bericht teilen" (Teilen-Menü → Mail/WhatsApp) bzw. "Als gesendet markieren" setzt die App
-- den Zeitpunkt. Anzeige: "✉️ Gesendet am …" im Notdienst-Fenster und ✉️ in der Tagesliste.
-- NULL = noch nicht gesendet.
--
-- Rückgängig: alter table public.notdienst_entries drop column if exists bericht_gesendet_am;

alter table public.notdienst_entries
  add column if not exists bericht_gesendet_am timestamptz;

comment on column public.notdienst_entries.bericht_gesendet_am is
  'Zeitpunkt, zu dem der Notdienst-Bericht (PDF) zuletzt geteilt/gesendet wurde. NULL = noch nicht.';

select 'Migration 045 erfolgreich: notdienst_entries.bericht_gesendet_am' as result;
