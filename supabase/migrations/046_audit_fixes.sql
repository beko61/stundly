-- ============================================================
-- 046_audit_fixes.sql — Sicherheits-Korrekturen aus dem Audit (02.12.2026)
--
--  1. Deaktivierte/geloeschte Firmen-Admins verlieren auch den direkten DB-Zugriff (RLS)
--  2. Loeschantraege (deletion_requests) nur noch lesbar; Schreiben nur per Server
--  3. Monatssperre/Profil-Schutz blockieren die Konto-Loeschung (Cascade) nicht mehr
--  4. Notdienst-Fotos: Firma sieht sie nur im Zeitraum der Zugehoerigkeit;
--     in freigegebenen Monaten kein Hinzufuegen/Loeschen mehr
--  5. Einladungen nur als employee oder company_admin
--  6. Rate-Limit in einem Schritt (kein Ueberholen bei parallelen Anfragen)
--
-- Keine Daten werden geaendert. Idempotent.
-- ============================================================

-- ── 1. Aktiver Firmen-Admin ──────────────────────────────────
create or replace function public.is_active_company_admin(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.user_id = auth.uid()
      and p.role = 'company_admin'
      and p.company_id = cid
      and p.is_active is not false
      and p.deleted_at is null
  );
$$;
-- anon braucht das Recht auch: RLS ruft die Funktion fuer jede Rolle auf (ohne Login: immer false)
grant execute on function public.is_active_company_admin(uuid) to anon, authenticated;

create or replace function public.company_admin_sees(target_user uuid, d date)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.profiles p_admin
    join public.company_memberships m on m.company_id = p_admin.company_id
    where p_admin.user_id = auth.uid()
      and p_admin.role = 'company_admin'
      and p_admin.company_id is not null
      and p_admin.is_active is not false
      and p_admin.deleted_at is null
      and m.user_id = target_user
      and (d is null or m.visible_from is null or d >= m.visible_from)
      and (d is null or m.left_at is null or d <= m.left_at)
  );
$$;

create or replace function public.is_company_member_of_admin(target_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.profiles p_admin
    join public.profiles p_target on p_target.company_id = p_admin.company_id
    where p_admin.user_id = auth.uid()
      and p_admin.role = 'company_admin'
      and p_admin.company_id is not null
      and p_admin.is_active is not false
      and p_admin.deleted_at is null
      and p_target.user_id = target_user
  );
$$;

drop policy if exists "Company admin can view company memberships" on public.company_memberships;
create policy "Company admin can view company memberships"
  on public.company_memberships for select using (public.is_active_company_admin(company_id));

drop policy if exists "Company admin can read company audit log" on public.audit_log;
create policy "Company admin can read company audit log"
  on public.audit_log for select using (public.is_active_company_admin(company_id));

-- Nur ersetzen, wenn es die Policy in dieser Datenbank gibt (sonst entstuende ein neues Recht)
do $$
begin
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles'
             and policyname = 'Company admin can view company profiles') then
    execute 'drop policy "Company admin can view company profiles" on public.profiles';
    execute 'create policy "Company admin can view company profiles" on public.profiles for select using (public.is_active_company_admin(company_id))';
  end if;
end $$;

-- ── 5. Einladungen (gehoert zu 1: gleiche Policy) ────────────
drop policy if exists "Company admin can manage invitations" on public.invitations;
create policy "Company admin can manage invitations"
  on public.invitations for all
  using (public.is_active_company_admin(company_id))
  with check (
    public.is_active_company_admin(company_id)
    and role::text in ('employee', 'company_admin')
  );

-- ── 2. Loeschantraege: nur lesen ─────────────────────────────
drop policy if exists "Users can manage own deletion requests" on public.deletion_requests;
drop policy if exists "Users can view own deletion requests" on public.deletion_requests;
create policy "Users can view own deletion requests"
  on public.deletion_requests for select using (user_id = auth.uid());

-- ── 3. Trigger: nur Zugriffe aus der App pruefen ─────────────
-- Loescht Supabase Auth ein Konto, laeuft der Cascade ohne Rolle (auth.role() ist null).
create or replace function public.guard_locked_month()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  is_nd boolean := tg_table_name = 'notdienst_entries';
  d_old date; d_new date;
begin
  if coalesce(auth.role(), '') not in ('authenticated', 'anon') then
    return coalesce(new, old);
  end if;
  if tg_op in ('UPDATE', 'DELETE') then
    d_old := case when is_nd then public.notdienst_month_date(old.date) else old.date end;
    if public.month_is_approved(old.user_id, d_old) then
      raise exception 'Monat ist abgeschlossen — Änderungen nur durch die Firma';
    end if;
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    d_new := case when is_nd then public.notdienst_month_date(new.date) else new.date end;
    if public.month_is_approved(new.user_id, d_new) then
      raise exception 'Monat ist abgeschlossen — Änderungen nur durch die Firma';
    end if;
  end if;
  return coalesce(new, old);
end;
$$;

-- Wird ein Admin geloescht, setzt der Cascade deleted_by bei anderen Profilen auf null.
create or replace function public.enforce_profile_privileges()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') not in ('authenticated', 'anon') then
    return new;
  end if;

  if new.role is distinct from old.role then
    raise exception 'permission denied: role can only be changed by service role';
  end if;
  if new.company_id is distinct from old.company_id then
    raise exception 'permission denied: company_id can only be changed by service role';
  end if;
  if new.plan is distinct from old.plan then
    raise exception 'permission denied: plan can only be changed by service role';
  end if;
  if new.is_active is distinct from old.is_active then
    raise exception 'permission denied: is_active can only be changed by service role';
  end if;
  if new.deleted_at is distinct from old.deleted_at then
    raise exception 'permission denied: deleted_at can only be changed by service role';
  end if;
  if new.deleted_by is distinct from old.deleted_by then
    raise exception 'permission denied: deleted_by can only be changed by service role';
  end if;
  if new.must_change_password is distinct from old.must_change_password then
    raise exception 'permission denied: must_change_password can only be changed by service role';
  end if;
  return new;
end;
$$;

-- ── 4. Notdienst-Fotos ───────────────────────────────────────
drop policy if exists "Company admin can view team notdienst attachments" on public.notdienst_anhaenge;
create policy "Company admin can view team notdienst attachments"
  on public.notdienst_anhaenge for select using (
    exists (
      select 1 from public.notdienst_entries n
      where n.id = notdienst_id and public.company_admin_sees(n.user_id, n.date)
    )
  );

create or replace function public.guard_locked_month_anhang()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  nd_id uuid; nd_user uuid; nd_date date;
begin
  if coalesce(auth.role(), '') not in ('authenticated', 'anon') then
    return coalesce(new, old);
  end if;
  if tg_op = 'DELETE' then
    nd_id := old.notdienst_id;
  else
    nd_id := new.notdienst_id;
  end if;
  -- Beim Cascade ist der Einsatz schon weg: nichts gefunden, also erlaubt
  select n.user_id, n.date into nd_user, nd_date
  from public.notdienst_entries n where n.id = nd_id;
  if nd_date is not null and public.month_is_approved(nd_user, public.notdienst_month_date(nd_date)) then
    raise exception 'Monat ist abgeschlossen — Änderungen nur durch die Firma';
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists notdienst_anhaenge_guard_locked_month on public.notdienst_anhaenge;
create trigger notdienst_anhaenge_guard_locked_month
  before insert or delete on public.notdienst_anhaenge
  for each row execute function public.guard_locked_month_anhang();

-- ── 6. Rate-Limit atomar ─────────────────────────────────────
-- Gibt die Anzahl inkl. dieser Anfrage zurueck; -1 = Limit erreicht (nichts gezaehlt).
create or replace function public.rate_limit_hit(p_bucket text, p_limit int, p_window_sec int)
returns int language plpgsql security definer set search_path = public as $$
declare
  n int;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_bucket, 0));
  select count(*) into n from public.rate_limit_events
  where bucket = p_bucket and created_at >= now() - make_interval(secs => p_window_sec);
  if n >= p_limit then
    return -1;
  end if;
  insert into public.rate_limit_events (bucket) values (p_bucket);
  return n + 1;
end;
$$;
revoke all on function public.rate_limit_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, int, int) to service_role;

select 'Migration 046 erfolgreich: Audit-Korrekturen.' as result;
