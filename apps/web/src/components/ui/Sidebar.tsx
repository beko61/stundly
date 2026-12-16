"use client";

import { confirmSignOut } from "@/lib/offline/outbox";
import { Icon } from "@/components/ui/Icon";
import { LogoMark } from "@/components/ui/LogoMark";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import { STUNDLY_VERSION_LABEL } from "@/lib/version";
import { useTheme } from "@/hooks/useTheme";

type NavItem = { href: string; label: string; icon: string };
type NavGroup = { title: string; items: NavItem[] };

const BASE_GROUPS: NavGroup[] = [
  {
    title: "Übersicht",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: "home" },
    ],
  },
  {
    title: "Erfassung",
    items: [
      { href: "/tracker",  label: "Zeiterfassung", icon: "clock" },
      { href: "/vacation", label: "Urlaub",        icon: "sun" },
    ],
  },
  {
    title: "Auswertung",
    items: [
      { href: "/salary",  label: "Gehalt",   icon: "euro" },
      { href: "/reports", label: "Berichte", icon: "chart" },
    ],
  },
  {
    title: "Konto",
    items: [
      { href: "/settings", label: "Profil", icon: "gear" },
    ],
  },
];

type Role = "individual" | "employee" | "company_admin" | null;

export function Sidebar() {
  const pathname = usePathname();
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [role, setRole] = useState<Role>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const { theme, toggle: toggleTheme } = useTheme();

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;
      const name = session.user.user_metadata?.["full_name"] as string | undefined;
      setUserName(name ?? session.user.email ?? "");
      setUserEmail(session.user.email ?? "");

      const { data: profile } = await supabase
        .from("profiles").select("role, vorname, is_super_admin").eq("user_id", session.user.id).single();
      setRole((profile?.role as Role) ?? "individual");
      setIsSuperAdmin(profile?.is_super_admin === true);
      if (profile?.vorname) setUserName(profile.vorname as string);
    }
    void load();
  }, []);

  async function handleLogout() {
    if (!confirmSignOut()) return; // ungesendete Offline-Einträge: erst warnen
    await createClient().auth.signOut();
    window.location.href = "/login";
  }

  // Kişisel modda company_admin için Firma-Panel CTA en üstte
  // gösterilir (Super Admin badge de kalır). Nav gruplarına dokunulmaz —
  // patron kendisi de çalışıyorsa kişisel /tracker/salary yine erişilebilir.
  const groups: NavGroup[] = BASE_GROUPS;

  return (
    <aside className="sidebar">
      {/* Brand */}
      <div className="sidebar-brand">
        <LogoMark />
        <span className="sidebar-title">Stundly</span>
      </div>

      {/* Firma-Panel CTA — company_admin için */}
      {role === "company_admin" && (
        <div style={{ padding: "10px 12px 0" }}>
          <Link
            href="/company/dashboard"
            style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "12px 14px", borderRadius: 10, textDecoration: "none",
              background: "color-mix(in srgb, var(--accent2) 14%, transparent)",
              border: "1px solid color-mix(in srgb, var(--accent2) 35%, transparent)",
              color: "var(--accent2)", fontSize: 14, fontWeight: 600,
            }}
          >
            <span style={{ fontSize: 16 }}><Icon name="building" /></span> Firma-Panel
          </Link>
        </div>
      )}

      {/* Super admin badge (nur Super-Admin — Firma-Panel altında) */}
      {isSuperAdmin && (
        <div style={{ padding: "8px 12px 0" }}>
          <Link
            href="/superadmin"
            style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "10px 12px", borderRadius: 6, textDecoration: "none",
              background: "color-mix(in srgb, var(--red) 12%, transparent)",
              border: "1px solid color-mix(in srgb, var(--red) 25%, transparent)",
              color: "var(--red)", fontSize: 12, fontWeight: 600,
            }}
          >
            <span><Icon name="shield" /></span> Admin Panel
          </Link>
        </div>
      )}

      {/* Navigation */}
      <nav className="sidebar-nav">
        {groups.map((group) => (
          <div key={group.title} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <div className="sidebar-group-label">{group.title}</div>
            {group.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`sidebar-link ${active ? "active" : ""}`}
                >
                  <span className="sidebar-icon"><Icon name={item.icon} /></span>
                  <span className="sidebar-label">{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        {userName && (
          <div className="sidebar-user">
            <div className="sidebar-avatar">{userName.charAt(0).toUpperCase()}</div>
            <div style={{ display: "flex", flexDirection: "column", overflow: "hidden", flex: 1 }}>
              <span className="sidebar-user-name">{userName}</span>
              {userEmail && (
                <span style={{ fontSize: 12, color: "var(--muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {userEmail}
                </span>
              )}
            </div>
          </div>
        )}
        {(isSuperAdmin || role === "company_admin") && (
          <div style={{ padding: "0 2px" }}>
            <span style={{
              fontSize: 12, fontWeight: 600,
              color: isSuperAdmin ? "var(--red)" : "var(--accent2)",
            }}>
              {isSuperAdmin ? "Super Admin" : "Firma Admin"}
            </span>
          </div>
        )}
        <div style={{ display: "flex", gap: 6 }}>
          <button
            onClick={handleLogout}
            className="sidebar-logout"
            style={{ flex: 1 }}
          >
            Abmelden
          </button>
          <button
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Light Mode aktivieren" : "Dark Mode aktivieren"}
            title={theme === "dark" ? "Light Mode" : "Dark Mode"}
            style={{
              width: 40,
              padding: "8px 0",
              background: "var(--surface2)",
              border: "1px solid var(--border)",
              borderRadius: 6,
              color: "var(--muted)",
              cursor: "pointer",
              fontSize: 14,
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Icon name={theme === "dark" ? "sun" : "moon"} />
          </button>
        </div>
        <div className="sidebar-version">{STUNDLY_VERSION_LABEL}</div>
      </div>
    </aside>
  );
}
