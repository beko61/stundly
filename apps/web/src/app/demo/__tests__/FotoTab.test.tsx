import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { FotoTab } from "../FotoTab";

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
});
