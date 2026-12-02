import { createHmac } from "node:crypto";
import nodemailer from "nodemailer";

export type Notification = {
  kind: "booking" | "contact";
  subject: string;
  fields: [label: string, value: string][];
  replyTo?: { name: string; email: string };
  data: Record<string, unknown>;
};

export class DeliveryError extends Error {}

function smtpConfig() {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, MAIL_FROM, MAIL_TO } = process.env;
  if (!SMTP_HOST || !MAIL_FROM || !MAIL_TO) return null;
  return {
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: SMTP_SECURE === "true",
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS ?? "" } : undefined,
    from: MAIL_FROM,
    to: MAIL_TO,
  };
}

function webhookConfig() {
  const url = process.env.NOTIFY_WEBHOOK_URL;
  return url ? { url, secret: process.env.NOTIFY_WEBHOOK_SECRET } : null;
}

export function isDeliveryConfigured(): boolean {
  return Boolean(smtpConfig() || webhookConfig());
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function sendMail(notification: Notification) {
  const config = smtpConfig();
  if (!config) return;
  const transport = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: config.auth,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  const text = notification.fields.map(([label, value]) => `${label}: ${value}`).join("\n");
  const rows = notification.fields
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#7A4A22;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td>` +
        `<td style="padding:6px 0;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`,
    )
    .join("");

  await transport.sendMail({
    from: config.from,
    to: config.to,
    subject: notification.subject,
    replyTo: notification.replyTo
      ? { name: notification.replyTo.name, address: notification.replyTo.email }
      : undefined,
    text,
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;color:#0B0705"><h2 style="font-weight:normal">${escapeHtml(
      notification.subject,
    )}</h2><table style="border-collapse:collapse">${rows}</table></div>`,
  });
}

async function postWebhook(notification: Notification) {
  const config = webhookConfig();
  if (!config) return;
  const body = JSON.stringify({
    type: notification.kind,
    submittedAt: new Date().toISOString(),
    data: notification.data,
  });
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (config.secret) {
    headers["X-Signature"] = `sha256=${createHmac("sha256", config.secret).update(body).digest("hex")}`;
  }
  const response = await fetch(config.url, {
    method: "POST",
    headers,
    body,
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new DeliveryError(`Webhook antwoordde met status ${response.status}`);
}

// mail en/of webhook. Eén die lukt is genoeg.
export async function deliver(notification: Notification): Promise<void> {
  const channels: Promise<void>[] = [];
  if (smtpConfig()) channels.push(sendMail(notification));
  if (webhookConfig()) channels.push(postWebhook(notification));
  if (!channels.length) throw new DeliveryError("Geen bezorgkanaal geconfigureerd");

  const results = await Promise.allSettled(channels);
  const failures = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
  for (const failure of failures) console.error("[delivery] kanaal mislukt:", failure.reason);
  if (failures.length === results.length) throw new DeliveryError("Alle bezorgkanalen mislukt");
}
