import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { FotoTab } from "../FotoTab";
import { csvDownload } from "@/lib/export/csvExport";

vi.mock("@/lib/export/csvExport", async (orig) => ({ ...(await orig<typeof import("@/lib/export/csvExport")>()), csvDownload: vi.fn() }));
beforeEach(() => { vi.mocked(csvDownload).mockClear(); });

const saveButton = () => screen.getByRole("button", { name: /Bei allen speichern/ }) as HTMLButtonElement;

function readSample() {
  render(<FotoTab />);
  fireEvent.click(screen.getByRole("button", { name: "Beispiel auslesen" }));
}

describe("Demo: FotoTab", () => {
  it("sperrt das Speichern, bis der unklare Name zugeordnet ist, und zeigt dann die Summen", () => {
    readSample();
    expect(saveButton().disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Mitarbeiter T. S. Mo"), { target: { value: "Tim Sander" } });
    expect(saveButton().disabled).toBe(false);
    fireEvent.click(saveButton());
    const result = screen.getByRole("status").textContent ?? "";
    expect(result).toContain("Max Mustermann16:30 Std");
    expect(result).toContain("Jonas Klein8:30 Std · 1 Tag Urlaub");
    expect(result).toContain("Tim Sander8:00 Std");
  });

  it("rechnet mit geänderten Zeiten und meldet leere Zeiten", () => {
    readSample();
    fireEvent.change(screen.getByLabelText("Mitarbeiter T. S. Mo"), { target: { value: "Tim Sander" } });
    fireEvent.change(screen.getByLabelText("Ende T. S. Mo"), { target: { value: "" } });
    expect(screen.getByText(/Zeiten prüfen/)).toBeTruthy();
    expect(saveButton().disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Ende T. S. Mo"), { target: { value: "17:30" } });
    fireEvent.click(saveButton());
    expect(screen.getByRole("status").textContent).toContain("Tim Sander9:00 Std");
  });

  it("CSV enthält dieselben Summen wie die Anzeige", () => {
    readSample();
    fireEvent.change(screen.getByLabelText("Mitarbeiter T. S. Mo"), { target: { value: "Tim Sander" } });
    fireEvent.click(saveButton());
    fireEvent.click(screen.getByRole("button", { name: "Als CSV herunterladen" }));
    const [csv, name] = vi.mocked(csvDownload).mock.calls[0]!;
    expect(name).toBe("Beispiel_Monatsuebersicht.csv");
    // Mitarbeiter;Email;Personal-Nr;HH:MM;Min;Arbeitstage;Urlaubstage
    expect(csv).toContain("Max Mustermann;;;16:30;990;2;0;");
    expect(csv).toContain("Jonas Klein;;;08:30;510;1;1;");
    expect(csv).toContain("Tim Sander;;;08:00;480;1;0;");
  });

  it("eingebettet ohne eigene Hauptüberschrift (die Seite hat schon eine h1)", () => {
    render(<FotoTab embedded />);
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });
});
