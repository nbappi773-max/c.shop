import nodemailer from "nodemailer";
import { run } from "@/lib/db";
import { getSetting } from "@/lib/auth";

/**
 * One mail service for the whole product (FR-MAIL-01..03).
 * SMTP credentials live in the server environment (SMTP_PASS), never in code.
 */

function smtpConfigured(): boolean {
  return Boolean(
    getSetting("smtp_host") &&
      process.env.SMTP_PASS &&
      getSetting("smtp_from_email"),
  );
}

async function send(to: string, subject: string, html: string) {
  if (!smtpConfigured()) {
    run(
      "INSERT INTO email_log (recipient, subject, status, error) VALUES (?,?,?,?)",
      to,
      subject,
      "skipped",
      "SMTP not configured",
    );
    return { ok: false, skipped: true };
  }
  try {
    const transport = nodemailer.createTransport({
      host: getSetting("smtp_host"),
      port: Number(getSetting("smtp_port", "587")),
      secure: getSetting("smtp_secure", "0") === "1",
      auth: {
        user: getSetting("smtp_user"),
        pass: process.env.SMTP_PASS,
      },
    });
    await transport.sendMail({
      from: `${getSetting("smtp_from_name", "C.shop")} <${getSetting("smtp_from_email")}>`,
      to,
      subject,
      html,
    });
    run(
      "INSERT INTO email_log (recipient, subject, status) VALUES (?,?,?)",
      to,
      subject,
      "sent",
    );
    return { ok: true, skipped: false };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    run(
      "INSERT INTO email_log (recipient, subject, status, error) VALUES (?,?,?,?)",
      to,
      subject,
      "failed",
      message,
    );
    return { ok: false, skipped: false, error: message };
  }
}

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="font-family:Arial,sans-serif;background:#f6f7f9;padding:24px;color:#111">
  <div style="max-width:560px;margin:auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
    <div style="background:#111827;color:#fff;padding:16px 20px;font-weight:700">C.shop</div>
    <div style="padding:20px"><h2 style="margin-top:0;font-size:18px">${title}</h2>${body}</div>
    <div style="padding:12px 20px;background:#f9fafb;color:#6b7280;font-size:12px">Sent by C.shop</div>
  </div></body></html>`;
}

export const mailer = {
  welcome(to: string, shopName: string) {
    return send(
      to,
      `Welcome to C.shop, ${shopName}`,
      layout(
        "Welcome to C.shop",
        `<p>Your shop account <strong>${shopName}</strong> is active and your free trial has started. Open your dashboard to add customers and create jobs.</p>`,
      ),
    );
  },
  passwordReset(to: string, link: string) {
    return send(
      to,
      "Reset your C.shop password",
      layout(
        "Password reset",
        `<p>Use the link below to set a new password. It expires in 60 minutes.</p><p><a href="${link}">${link}</a></p>`,
      ),
    );
  },
  paymentReceived(to: string, amount: string) {
    return send(
      to,
      "We received your payment submission",
      layout(
        "Payment received",
        `<p>We received your payment submission of ${amount}. It is waiting for admin verification. You will get an email as soon as it is confirmed.</p>`,
      ),
    );
  },
  paymentVerified(to: string, expiry: string) {
    return send(
      to,
      "Your C.shop subscription is active",
      layout(
        "Payment verified",
        `<p>Your payment has been verified and your subscription is now active. The membership expires on <strong>${expiry}</strong>.</p>`,
      ),
    );
  },
  paymentRejected(to: string, reason: string) {
    return send(
      to,
      "Your C.shop payment could not be verified",
      layout(
        "Payment rejected",
        `<p>We could not verify your payment submission. Reason: <strong>${reason}</strong>. Please correct the details and submit again.</p>`,
      ),
    );
  },
  notice(to: string, title: string, reason: string) {
    return send(
      to,
      `C.shop: ${title}`,
      layout(title, `<p>Reason: ${reason}</p>`),
    );
  },
};
