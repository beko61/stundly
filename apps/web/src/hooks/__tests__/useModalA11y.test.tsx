import { describe, it, expect, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { useModalA11y } from "../useModalA11y";

function Modal({ onClose }: { onClose: () => void }) {
  const ref = useModalA11y<HTMLDivElement>({ onClose });
  return (
    <div ref={ref} role="dialog">
      <input aria-label="erstes" />
      <button>Speichern</button>
    </div>
  );
}

// jsdom kennt kein Layout (offsetParent immer null) → wie im Browser: sichtbar = hat Eltern
Object.defineProperty(HTMLElement.prototype, "offsetParent", {
  configurable: true, get() { return (this as HTMLElement).parentNode; },
});

describe("useModalA11y", () => {
  // Eltern übergeben onClose meist inline (neue Funktion je Render). Nach dem Speichern
  // rendert die Tageszeile neu → Fokus sprang zurück ins erste Feld, Fenster scrollte nach oben.
  it("neues onClose beim Neu-Rendern setzt den Fokus nicht zurück", async () => {
    const { rerender } = render(<Modal onClose={() => {}} />);
    await act(() => new Promise((r) => requestAnimationFrame(() => r(null))));
    screen.getByRole("button", { name: "Speichern" }).focus();
    rerender(<Modal onClose={() => {}} />);
    await act(() => new Promise((r) => requestAnimationFrame(() => r(null))));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Speichern" }));
  });

  it("Escape ruft das aktuelle onClose", () => {
    const first = vi.fn();
    const latest = vi.fn();
    const { rerender } = render(<Modal onClose={first} />);
    rerender(<Modal onClose={latest} />);
    act(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); });
    expect(latest).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });

  // Denetim 16.12 #7/#15: Hintergrund scrollte hinter Gehalt-/Zeit-Fenstern weiter
  it("sperrt das Scrollen des Hintergrunds und gibt es beim Schließen frei", () => {
    document.body.style.overflow = "";
    const { unmount } = render(<Modal onClose={() => {}} />);
    expect(document.body.style.overflow).toBe("hidden");
    unmount();
    expect(document.body.style.overflow).toBe("");
  });

  it("verschachtelt: Escape schließt nur das oberste Fenster, Sperre bleibt bis zum letzten", () => {
    document.body.style.overflow = "";
    const unten = vi.fn();
    const oben = vi.fn();
    const a = render(<Modal onClose={unten} />);
    const b = render(<Modal onClose={oben} />);
    act(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); });
    expect(oben).toHaveBeenCalledTimes(1);
    expect(unten).not.toHaveBeenCalled();
    b.unmount();
    expect(document.body.style.overflow).toBe("hidden");
    act(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); });
    expect(unten).toHaveBeenCalledTimes(1);
    a.unmount();
    expect(document.body.style.overflow).toBe("");
  });
});
