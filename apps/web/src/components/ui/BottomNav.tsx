"use client";

import { Icon } from "@/components/ui/Icon";
import { LogoMark } from "@/components/ui/LogoMark";
import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Mobile BottomNav — gleiche Tab-Leiste wie im Firmen-Panel (sa-bottom-nav):
 * alle Bereiche direkt erreichbar, keine Untermenüs.
 */
const ITEMS = [
  { href: "/dashboard", label: "Start",    icon: "logo" },
  { href: "/tracker",   label: "Zeit",     icon: "clock" },
  { href: "/vacation",  label: "Urlaub",   icon: "sun" },
  { href: "/salary",    label: "Gehalt",   icon: "euro" },
  { href: "/reports",   label: "Berichte", icon: "chart" },
  { href: "/settings",  label: "Profil",   icon: "gear" },
];

function isRouteActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(href + "/");
}

export function BottomNav() {
  const pathname = usePathname() ?? "";
  return (
    <nav className="sa-bottom-nav" aria-label="Navigation" style={{ zIndex: 100 }}>
      {ITEMS.map((it) => {
        const active = isRouteActive(pathname, it.href);
        return (
          <Link key={it.href} href={it.href} aria-current={active ? "page" : undefined} className={active ? "active" : undefined}>
            <span aria-hidden="true">{it.icon === "logo" ? <LogoMark size={22} /> : <Icon name={it.icon} />}</span>
            <span>{it.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
