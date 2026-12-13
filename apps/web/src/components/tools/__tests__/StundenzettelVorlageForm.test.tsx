import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const h = vi.hoisted(() => ({ build: vi.fn(), save: vi.fn() }));
vi.mock("@/lib/pdf/stundenzettelVorlagePdf", async (orig) => {
  const real = await orig<typeof import("@/lib/pdf/stundenzettelVorlagePdf")>();
  return { ...real, buildStundenzettelVorlage: (...a: unknown[]) => { h.build(...a); return { save: h.save }; } };
});

import { StundenzettelVorlageForm } from "../StundenzettelVorlageForm";
import { aktuellerMonat } from "@/lib/utils/monat";

describe("StundenzettelVorlageForm", () => {
  it("lädt jsPDF vor, erstellt beim Klick das PDF mit den Eingaben und zeigt danach den Hinweis", async () => {
    render(<StundenzettelVorlageForm stand={aktuellerMonat()} />);
    // jsPDF-Vorladen dauert bei voller Testsuite länger als das Standard-Timeout (1 s)
    const btn = await screen.findByRole("button", { name: /herunterladen/ }, { timeout: 5000 });
    await waitFor(() => expect(btn).not.toBeDisabled());

    fireEvent.change(screen.getByLabelText("Monat"), { target: { value: "3" } });
    fireEvent.change(screen.getByLabelText("Feiertage (Bundesland)"), { target: { value: "BY" } });
    fireEvent.change(screen.getByLabelText("Name (optional)"), { target: { value: "Max" } });
    fireEvent.click(screen.getByRole("button", { name: /Stundenzettel März/ }));

    expect(h.build).toHaveBeenCalledTimes(1);
    expect(h.build.mock.calls[0]![1]).toMatchObject({ month: 3, bundesland: "BY", name: "Max" });
    expect(h.save).toHaveBeenCalledWith(expect.stringMatching(/^Stundenzettel_Maerz_\d{4}\.pdf$/));
    expect(screen.getByRole("status").textContent).toMatch(/Heruntergeladen/);
  });

  it("Monatsübersicht: dieses und nächstes Jahr, Klick wählt Monat und Jahr im Formular", () => {
    render(<StundenzettelVorlageForm stand={aktuellerMonat()} />);
    const y = new Date().getFullYear();
    expect(screen.getByRole("heading", { name: `Stundenzettel ${y} – alle Monate als PDF` })).toBeTruthy();
    expect(screen.getByRole("heading", { name: `Stundenzettel ${y + 1} – alle Monate als PDF` })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: `Juli ${y + 1}` }));
    expect((screen.getByLabelText("Monat") as HTMLSelectElement).value).toBe("7");
    expect((screen.getByLabelText("Jahr") as HTMLSelectElement).value).toBe(String(y + 1));
    expect(screen.getByRole("button", { name: `Juli ${y + 1}` }).getAttribute("aria-pressed")).toBe("true");
  });
});
