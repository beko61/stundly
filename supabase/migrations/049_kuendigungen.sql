-- ============================================================
-- 049_kuendigungen.sql — Kuendigungen ueber "Vertraege hier kuendigen" (Paragraph 312k BGB)
--
-- Jede Kuendigung aus /kuendigen wird hier mit Eingangszeitpunkt gespeichert.
-- Nur der Server (Service-Role, /api/kuendigung) schreibt und liest:
-- RLS ist an, es gibt bewusst KEINE Policy (anon/authenticated sehen nichts).
--
-- Keine bestehenden Daten werden geaendert. Idempotent.
-- ============================================================

create table if not exists public.kuendigungen (
  id                  uuid primary key default gen_random_uuid(),
  created_at          timestamptz not null default now(),          -- Eingang der Kuendigung
  name                text not null,
  email               text not null,                                -- E-Mail des Stundly-Kontos
  bestaetigung_email  text,                                         -- Adresse fuer die Bestaetigung
  contract            text not null check (contract in ('individual', 'team', 'business')),
  firma               text,
  art                 text not null check (art in ('ordentlich', 'ausserordentlich')),
  grund               text,
  wirksam_zum         date,                                         -- null = zum fruehestmoeglichen Zeitpunkt
  vertragsende        timestamptz,                                  -- berechnetes/gewuenschtes Vertragsende
  user_id             uuid references auth.users(id) on delete set null,
  subscription_id     uuid references public.subscriptions(id) on delete set null,
  status              text not null default 'eingegangen'
);

create index if not exists kuendigungen_created_idx on public.kuendigungen (created_at desc);
create index if not exists kuendigungen_email_idx on public.kuendigungen (lower(email));

alter table public.kuendigungen enable row level security;
