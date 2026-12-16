import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DayEntry } from "../DayEntry";

vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({}) }));
// Fenster selbst hat eigene Tests — hier nur Öffnen/Schließen
vi.mock("../NotdienstModal", () => ({
  NotdienstModal: ({ onClose }: { onClose: () => void }) => <button onClick={onClose}>Fenster schließen</button>,
}));

const noop = async () => ({ error: null });
function renderDay(props: Partial<Parameters<typeof DayEntry>[0]> = {}) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <DayEntry date="2026-11-20" entry={null} isToday={false} dayOfWeek={5} feiertag="" ndEntries={[]}
        onCreate={noop} onUpdate={noop} onDelete={async () => {}} {...props} />
    </QueryClientProvider>,
  );
}

describe("DayEntry — Notdienst", () => {
  it("Freitag ohne Arbeitszeit-Eintrag: Notdienst trotzdem eintragbar (Nutzerwunsch 19.11.2026)", () => {
    renderDay();
    expect(screen.getByRole("button", { name: /Notdienst hinzufügen/ })).toBeInTheDocument();
  });

  it("freigegebener Notdienst-Monat: kein Hinzufügen", () => {
    renderDay({ ndLocked: true });
    expect(screen.queryByRole("button", { name: /Notdienst hinzufügen/ })).not.toBeInTheDocument();
  });
});

describe("DayEntry — nach dem Notdienst-Fenster zurück zum Tag (Nutzer 11.12.2026)", () => {
  it("Schließen scrollt die eigene Tageszeile wieder ins Bild", () => {
    const scrolled: Element[] = [];
    Element.prototype.scrollIntoView = vi.fn(function (this: Element) { scrolled.push(this); });
    const { container } = renderDay();
    fireEvent.click(screen.getByRole("button", { name: /Notdienst hinzufügen/ }));
    fireEvent.click(screen.getByRole("button", { name: "Fenster schließen" }));
    expect(scrolled).toEqual([container.querySelector(".day-entry")]);
  });
});

describe("DayEntry — Rufbereitschaft", () => {
  it("Tag in einer Rufbereitschafts-Woche ist markiert", () => {
    const { container } = renderDay({ rufbereitschaft: true });
    expect(screen.getByText("Rufbereitschaft")).toBeInTheDocument();
    // Tageszahl farbig + Streifen links, nicht die ganze Zeile (Nutzerwunsch 11.12.2026)
    expect(screen.getByText("20").style.background).toBe("var(--orange)");
    const row = container.querySelector(".day-entry") as HTMLElement;
    expect(row.style.background).toBe("");
    expect(row.style.boxShadow).toContain("var(--orange)"); // Streifen links bleibt
  });
  it("sonst keine Markierung", () => {
    renderDay();
    expect(screen.queryByText("Rufbereitschaft")).toBeNull();
  });
});

describe("DayEntry — Tastatur und Kontrast (Audit 16.12.2026)", () => {
  it("Tageszeile ist fokussierbar und öffnet mit Enter bzw. Leertaste das Fenster", () => {
    renderDay();
    const row = screen.getByRole("button", { name: /Freitag/ });
    expect(row.tabIndex).toBe(0);
    fireEvent.keyDown(row, { key: "Enter" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("Leertaste öffnet ebenfalls", () => {
    renderDay();
    fireEvent.keyDown(screen.getByRole("button", { name: /Freitag/ }), { key: " " });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("gesperrter Monat: Zeile nicht als Knopf, kein Fenster", () => {
    const { container } = renderDay({ locked: true });
    expect(screen.queryByRole("button", { name: /Freitag/ })).toBeNull();
    const main = container.querySelector(".day-entry > div") as HTMLElement;
    fireEvent.keyDown(main, { key: "Enter" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("leeres Wochenende ohne Deckkraft-Abdunklung (Text bleibt lesbar)", () => {
    const { container } = renderDay({ date: "2026-11-21", dayOfWeek: 6 });
    const row = container.querySelector(".day-entry") as HTMLElement;
    expect(row.style.opacity).toBe("");
    expect(row.style.background).toBe("var(--bg)");
  });
});
