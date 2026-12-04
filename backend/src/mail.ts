import nodemailer from "nodemailer";
import { fail } from "./core";

const resendKey = process.env.RESEND_API_KEY?.trim();
const smtp = process.env.SMTP_URL
  ? nodemailer.createTransport(process.env.SMTP_URL)
  : null;

export const mailConfigured = Boolean(resendKey || smtp);

export async function sendAccountMail(
  to: string,
  subject: string,
  body: string,
) {
  const from = process.env.MAIL_FROM ?? "Braincepto <noreply@braincepto.test>";
  if (resendKey) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, text: body }),
      signal: AbortSignal.timeout(10000),
      redirect: "error",
    });
    await response.body?.cancel();
    if (!response.ok) fail(502, "The email provider rejected the message.");
    return;
  }

  if (!smtp) throw new Error("Email delivery is not configured.");
  await smtp.sendMail({ from, to, subject, text: body });
}
