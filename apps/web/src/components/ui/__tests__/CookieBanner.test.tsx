import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CookieBanner } from "../CookieBanner";
import { ConsentAnalytics, stripUrl } from "../ConsentAnalytics";

vi.mock("@vercel/analytics/next", () => ({ Analytics: () => <i data-testid="analytics" /> }));
vi.mock("@vercel/speed-insights/next", () => ({ SpeedInsights: () => <i data-testid="speed" /> }));

const ui = () => render(<><CookieBanner /><ConsentAnalytics /></>);

describe("Cookie-Banner steuert die Analyse", () => {
  beforeEach(() => localStorage.clear());

  it("ohne Auswahl keine Analyse", () => {
    ui();
    expect(screen.queryByTestId("analytics")).toBeNull();
  });

  it("„Nur notwendige“ → keine Analyse, Banner weg", () => {
    ui();
    fireEvent.click(screen.getByRole("button", { name: "Nur notwendige" }));
    expect(screen.queryByTestId("analytics")).toBeNull();
    expect(screen.queryByTestId("speed")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("„Alle akzeptieren“ → Analyse sofort aktiv und beim nächsten Besuch auch", () => {
    const first = ui();
    fireEvent.click(screen.getByRole("button", { name: "Alle akzeptieren" }));
    expect(screen.getByTestId("analytics")).toBeTruthy();
    expect(screen.getByTestId("speed")).toBeTruthy();
    first.unmount();
    ui();
    expect(screen.getByTestId("analytics")).toBeTruthy();
  });

  it("schickt weder Parameter noch Anker noch Einladungs-Token mit", () => {
    expect(stripUrl("https://stundly.de/register?token=abc&email=x%40y.de")).toBe("https://stundly.de/register");
    expect(stripUrl("https://stundly.de/reset-password#access_token=geheim")).toBe("https://stundly.de/reset-password");
    expect(stripUrl("https://stundly.de/join/abc123")).toBe("https://stundly.de/join");
  });
});
