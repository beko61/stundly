import { describe, it, expect } from "vitest";
import { validateWorkTimes } from "../timeEntry";

describe("validateWorkTimes (Audit #1)", () => {
  it("normaler Tag ist gültig", () => {
    expect(validateWorkTimes("08:00", "16:30", 30)).toBeNull();
    expect(validateWorkTimes("08:00", "16:30", 0)).toBeNull();
  });

  it("Nachtschicht über Mitternacht bleibt gültig", () => {
    expect(validateWorkTimes("22:00", "06:00", 30)).toBeNull();
    expect(validateWorkTimes("22:00:00", "06:00:00", 479)).toBeNull();
  });

  it("negative Pause wird abgelehnt", () => {
    expect(validateWorkTimes("08:00", "16:00", -30)).toMatch(/nicht negativ/);
  });

  it("Pause ≥ Arbeitszeit wird abgelehnt", () => {
    expect(validateWorkTimes("08:00", "09:00", 60)).toMatch(/Pause/);
    expect(validateWorkTimes("08:00", "09:00", 90)).toMatch(/Pause/);
    expect(validateWorkTimes("22:00", "06:00", 480)).toMatch(/Pause/);
  });

  it("Beginn = Ende wird abgelehnt", () => {
    expect(validateWorkTimes("08:00", "08:00", 0)).toMatch(/gleich/);
  });

  it("fehlende Zeit wird abgelehnt", () => {
    expect(validateWorkTimes("", "16:00", 0)).toMatch(/Beginn und Ende/);
  });
});
