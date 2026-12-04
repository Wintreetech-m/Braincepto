import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

it("sends account email over HTTPS when Resend is configured", async () => {
  vi.stubEnv("RESEND_API_KEY", "test-only-key");
  vi.stubEnv("MAIL_FROM", "Braincepto <accounts@example.test>");
  const send = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", send);
  const { mailConfigured, sendAccountMail } =
    await import("../../backend/src/mail");

  expect(mailConfigured).toBe(true);
  await sendAccountMail(
    "player@example.test",
    "Verify your email",
    "Test mail",
  );
  expect(send).toHaveBeenCalledWith(
    "https://api.resend.com/emails",
    expect.objectContaining({
      method: "POST",
      redirect: "error",
      headers: {
        Authorization: "Bearer test-only-key",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Braincepto <accounts@example.test>",
        to: ["player@example.test"],
        subject: "Verify your email",
        text: "Test mail",
      }),
    }),
  );
});

it("returns a generic error when the email provider rejects a message", async () => {
  vi.stubEnv("RESEND_API_KEY", "test-only-key");
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response("private detail", { status: 422 })),
  );
  const { sendAccountMail } = await import("../../backend/src/mail");
  await expect(
    sendAccountMail("player@example.test", "Reset your password", "Test mail"),
  ).rejects.toThrow("The email provider rejected the message.");
});
