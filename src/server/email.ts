import "server-only";
import { createTransport, type Transporter } from "nodemailer";
import { env } from "@/server/env";

let transporter: Transporter | undefined;

/** Sends one plain-text email from the Civix Gmail account. Throws if it fails. */
export async function sendEmail({ to, subject, text }: { to: string; subject: string; text: string }) {
  if (!env.EMAIL_ENABLED) throw new Error("Email is not set up: see GMAIL_USER in .env.example.");
  transporter ??= createTransport({
    service: "gmail",
    auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD },
  });
  await transporter.sendMail({ from: { name: "Civix", address: env.GMAIL_USER! }, to, subject, text });
}
