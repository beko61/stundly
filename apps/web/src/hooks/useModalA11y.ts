"use client";

import { useEffect, useRef } from "react";

// Offene Fenster (oberstes zuletzt) — nur das oberste reagiert auf Tasten.
const openStack: object[] = [];
let bodyOverflowBefore = "";

/**
 * Modal a11y baseline (WCAG 2.4.3 Focus Order + 2.1.2 No Keyboard Trap):
 *   - Modal açılınca ilk focusable elemente odaklan
 *   - Tab / Shift+Tab modal içinde döner (focus trap)
 *   - Escape → onClose
 *   - Modal kapanınca opener elemente focus geri döner
 *   - Hintergrund scrollt nicht, solange ein Fenster offen ist (body overflow hidden)
 *   - Verschachtelt (z. B. PDF-Vorschau über dem Urlaub-Panel): nur das oberste
 *     Fenster reagiert auf Escape/Tab
 *
 * Kullanım:
 *   const modalRef = useModalA11y({ onClose });
 *   <div ref={modalRef} role="dialog" aria-modal="true" aria-labelledby="...">
 *
 * `role="dialog"` + `aria-modal="true"` + `aria-labelledby` çağıran
 * component'in sorumluluğunda.
 */
export function useModalA11y<T extends HTMLElement = HTMLDivElement>({
  onClose,
  active = true,
}: { onClose: () => void; active?: boolean; }) {
  const containerRef = useRef<T | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  // onClose kommt meist inline (neue Funktion je Render) — über Ref lesen, sonst lief der Effekt
  // bei jedem Neu-Rendern erneut und setzte den Fokus ins erste Feld zurück (Fenster sprang nach oben).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!active) return;

    // Aç öncesi focus'u sakla
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const token = {};
    if (openStack.length === 0) {
      bodyOverflowBefore = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    openStack.push(token);

    // Modal içinde ilk focusable'a odaklan (delay: layout settle)
    const raf = requestAnimationFrame(() => {
      const el = containerRef.current;
      if (!el) return;
      const focusables = getFocusables(el);
      if (focusables.length > 0) focusables[0]!.focus();
      else el.focus();
    });

    function handleKey(e: KeyboardEvent) {
      const el = containerRef.current;
      if (!el) return;
      if (openStack[openStack.length - 1] !== token) return; // nur oberstes Fenster

      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key === "Tab") {
        const focusables = getFocusables(el);
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0]!;
        const last  = focusables[focusables.length - 1]!;
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", handleKey);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", handleKey);
      const i = openStack.indexOf(token);
      if (i >= 0) openStack.splice(i, 1);
      if (openStack.length === 0) document.body.style.overflow = bodyOverflowBefore;
      // Aç öncesi focus'u geri ver
      const prev = previousFocusRef.current;
      if (prev && typeof prev.focus === "function") {
        prev.focus();
      }
    };
  }, [active]);

  return containerRef;
}

/** Modal içindeki tüm focusable elementleri döndürür. */
function getFocusables(root: HTMLElement): HTMLElement[] {
  const selector = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled]):not([type=hidden])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[tabindex]:not([tabindex='-1'])",
  ].join(",");
  return Array.from(root.querySelectorAll<HTMLElement>(selector))
    .filter((el) => el.offsetParent !== null || el === document.activeElement);
}
