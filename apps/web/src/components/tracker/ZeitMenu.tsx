"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";

/** Ein Knopf unten rechts auf Zeit: klappt Scan und Kontakt auf (Nutzerwunsch 13.12; vorher zwei Knöpfe). */
export function ZeitMenu({ scanLabel, onScan }: { scanLabel: string; onScan: () => void }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onOutside(e: PointerEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onEsc(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    }
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="floating-scan">
      {open && (
        <div id="zeit-menu" className="zeit-menu">
          <button type="button" onClick={() => { setOpen(false); onScan(); }}>
            <Icon name="camera" size={22} /> {scanLabel}
          </button>
          <a href="/kontakt">
            <Icon name="chat" size={22} /> Kontakt aufnehmen
          </a>
        </div>
      )}
      <button
        ref={toggleRef}
        type="button"
        className="zeit-menu-toggle"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="zeit-menu"
        aria-label="Scannen und Kontakt"
        title="Scannen und Kontakt"
      >
        <Icon name={open ? "x" : "plus"} size={26} />
      </button>
    </div>
  );
}
