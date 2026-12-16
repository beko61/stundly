import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

vi.mock("@/hooks/usePlan", () => ({ usePlan: () => ({ tier: "plus", active: false, preview: false, can: () => true, ndLimit: Infinity }) }));

import { TimeEntryModal } from "../TimeEntryModal";

describe("TimeEntryModal — Tagestypen", () => {
  it("kein 'Notdienst' als Tagestyp (wurde nie gezählt) — Notdienste über '+ Notdienst hinzufügen'", () => {
    render(
      <TimeEntryModal
        date="2026-11-09" dayOfWeek={1}
        onCreate={vi.fn(async () => ({ error: null }))} onUpdate={vi.fn(async () => ({ error: null }))} onClose={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Arbeiten" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Urlaub" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Notdienst" })).toBeNull();
  });
});

describe("TimeEntryModal — Prüfung von Pause/Beginn/Ende (Audit #1)", () => {
  function setup() {
    const onCreate = vi.fn(async (_entry: unknown) => ({ error: null }));
    const onClose = vi.fn();
    render(
      <TimeEntryModal date="2026-11-09" dayOfWeek={1}
        onCreate={onCreate} onUpdate={vi.fn(async () => ({ error: null }))} onClose={onClose} />,
    );
    return { onCreate, onClose };
  }

  it("negative Pause wird nicht gespeichert, Fehler sichtbar", async () => {
    const { onCreate, onClose } = setup();
    fireEvent.change(screen.getByLabelText("Beginn"), { target: { value: "08:00" } });
    fireEvent.change(screen.getByLabelText("Ende"), { target: { value: "16:00" } });
    fireEvent.change(screen.getByLabelText("Pause (Minuten)"), { target: { value: "-30" } });
    fireEvent.click(screen.getByRole("button", { name: "Speichern" }));
    expect(await screen.findByText(/Pause darf nicht negativ/)).toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("Pause länger als Arbeitszeit wird nicht gespeichert", async () => {
    const { onCreate } = setup();
    fireEvent.change(screen.getByLabelText("Beginn"), { target: { value: "08:00" } });
    fireEvent.change(screen.getByLabelText("Ende"), { target: { value: "09:00" } });
    fireEvent.change(screen.getByLabelText("Pause (Minuten)"), { target: { value: "90" } });
    fireEvent.click(screen.getByRole("button", { name: "Speichern" }));
    expect(await screen.findByText(/so lang wie die Arbeitszeit/)).toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
  });

  it("Beginn = Ende wird nicht gespeichert", async () => {
    const { onCreate } = setup();
    fireEvent.change(screen.getByLabelText("Beginn"), { target: { value: "08:00" } });
    fireEvent.change(screen.getByLabelText("Ende"), { target: { value: "08:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Speichern" }));
    expect(await screen.findByText(/Beginn und Ende sind gleich/)).toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
  });

  it("Nachtschicht 22:00–06:00 mit 30 Min. Pause wird gespeichert", async () => {
    const { onCreate } = setup();
    fireEvent.change(screen.getByLabelText("Beginn"), { target: { value: "22:00" } });
    fireEvent.change(screen.getByLabelText("Ende"), { target: { value: "06:00" } });
    fireEvent.change(screen.getByLabelText("Pause (Minuten)"), { target: { value: "30" } });
    fireEvent.click(screen.getByRole("button", { name: "Speichern" }));
    await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(1));
    expect(onCreate.mock.calls[0]![0]).toMatchObject({ start_time: "22:00", end_time: "06:00", break_minutes: 30 });
  });

  it("Typ-Knöpfe melden den gewählten Typ (aria-pressed)", () => {
    setup();
    expect(screen.getByRole("button", { name: "Arbeiten" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Urlaub" }));
    expect(screen.getByRole("button", { name: "Urlaub" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Arbeiten" })).toHaveAttribute("aria-pressed", "false");
  });

  it("sperrt das Scrollen der Seite, solange offen", () => {
    const { unmount } = render(
      <TimeEntryModal date="2026-11-09" dayOfWeek={1}
        onCreate={vi.fn(async () => ({ error: null }))} onUpdate={vi.fn(async () => ({ error: null }))} onClose={vi.fn()} />,
    );
    expect(document.body.style.overflow).toBe("hidden");
    unmount();
    expect(document.body.style.overflow).toBe("");
  });
});
