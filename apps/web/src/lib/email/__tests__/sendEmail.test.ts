// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const send = vi.fn();
vi.mock("resend", () => ({ Resend: class { emails = { send }; } }));

import { sendEmail, EmailSendError } from "../resend";

const mail = { from: "a@b.de", to: "c@d.de", subject: "s", html: "<p>x</p>" };

describe("sendEmail (resend v6 wirft nicht, liefert { error })", () => {
  beforeEach(() => {
    send.mockReset();
    vi.stubEnv("RESEND_API_KEY", "re_test");
  });

  it("Erfolg → id", async () => {
    send.mockResolvedValue({ data: { id: "m1" }, error: null, headers: null });
    await expect(sendEmail(mail)).resolves.toEqual({ id: "m1" });
  });

  it("Fehlerobjekt → EmailSendError (gilt nicht als gesendet)", async () => {
    send.mockResolvedValue({ data: null, error: { name: "validation_error", message: "Invalid `to` field", statusCode: 422 }, headers: null });
    const err = await sendEmail(mail).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(EmailSendError);
    expect(err).toMatchObject({ message: "Invalid `to` field", code: "validation_error", statusCode: 422 });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("429 → nach 1 s genau einmal erneut", async () => {
    vi.useFakeTimers();
    const limited = { data: null, error: { name: "rate_limit_exceeded", message: "Too many requests", statusCode: 429 }, headers: null };
    send.mockResolvedValueOnce(limited).mockResolvedValueOnce({ data: { id: "m2" }, error: null, headers: null });
    const p = sendEmail(mail);
    await vi.advanceTimersByTimeAsync(1000);
    await expect(p).resolves.toEqual({ id: "m2" });
    expect(send).toHaveBeenCalledTimes(2);

    send.mockReset().mockResolvedValue(limited);
    const p2 = sendEmail(mail).catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(1000);
    expect(await p2).toBeInstanceOf(EmailSendError);
    expect(send).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });
});
