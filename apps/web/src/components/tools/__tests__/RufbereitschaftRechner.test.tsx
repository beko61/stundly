import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { RufbereitschaftRechner } from "../RufbereitschaftRechner";

describe("RufbereitschaftRechner", () => {
  it("führt direkt unter dem Ergebnis zur Registrierung, ohne eigene Herkunft (sonst geht die Werbekampagne verloren)", () => {
    render(<RufbereitschaftRechner />);
    const link = screen.getByRole("link", { name: /Kostenlos starten/ });
    expect(link.getAttribute("href")).toBe("/register");
  });
});
