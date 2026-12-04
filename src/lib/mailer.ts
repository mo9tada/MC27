import "server-only";
import { Resend } from "resend";

import { absoluteUrl } from "@/lib/site";

// Transactional email is sent through Resend (https://resend.com).
//
//   RESEND_API_KEY      API key from resend.com/api-keys ("Sending access").
//   MAIL_FROM           Sender, on a domain verified in Resend, e.g.
//                       "MC27 Coffee <reservations@mail.clubmc27.tn>".
//   ADMIN_NOTIFY_EMAIL  Staff inbox: admin alerts go here, and customers who
//                       hit "Reply" on an email reach it too.
//   MAIL_REPLY_TO       Optional: a different reply address for customers.

const MAIL_FROM = process.env.MAIL_FROM;
const ADMIN_EMAIL = process.env.ADMIN_NOTIFY_EMAIL;
const REPLY_TO = process.env.MAIL_REPLY_TO || ADMIN_EMAIL;

// Created on first send, not at import: a missing key must not break the build.
let client: Resend | null = null;

function getClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  client ??= new Resend(apiKey);
  return client;
}

type Email = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Shown in the Resend dashboard to filter emails by kind. */
  category: "reservation-code" | "reservation-confirmed" | "contact-received" | "contact-reply" | "admin-alert";
  /** Defaults to MAIL_REPLY_TO / ADMIN_NOTIFY_EMAIL; null sends without one. */
  replyTo?: string | null;
  headers?: Record<string, string>;
};

/**
 * Sends one email. Throws on any failure, because callers rely on it to tell
 * the visitor "the code couldn't be sent" (the Resend SDK returns errors
 * instead of throwing, so they are turned back into exceptions here).
 */
async function send({ to, subject, html, text, category, replyTo = REPLY_TO, headers }: Email) {
  const resend = getClient();

  if (!resend || !MAIL_FROM) {
    if (process.env.NODE_ENV === "development") {
      // Local development without Resend: print the email instead of failing.
      console.info(`[mailer] ${!resend ? "RESEND_API_KEY" : "MAIL_FROM"} not set — email not sent.\n` +
        `To: ${to}\nSubject: ${subject}\n\n${text}`);
      return;
    }
    throw new Error(`Email is not configured: set ${!resend ? "RESEND_API_KEY" : "MAIL_FROM"}.`);
  }

  const { data, error } = await resend.emails.send({
    from: MAIL_FROM,
    to,
    subject,
    html,
    text,
    ...(replyTo ? { replyTo } : {}),
    ...(headers ? { headers } : {}),
    tags: [{ name: "category", value: category }],
  });

  if (error) {
    console.error(`[mailer] Resend rejected "${category}" email:`, error);
    throw new Error(`Resend error (${error.name}): ${error.message}`);
  }

  return data;
}

/** Escapes text typed by visitors or staff before it goes into HTML. */
function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Shared layout so every email looks like it comes from the same café. */
function layout(content: string) {
  return `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 480px; margin: 0 auto; color: #1f2937; line-height: 1.5;">
      <h2 style="color:#163b66; margin-bottom: 4px;">MC27 Coffee</h2>
      <p style="color:#c58d5a; margin-top: 0; font-size: 13px;">Club MC27 · Menzel Temime</p>
      ${content}
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0 12px;" />
      <p style="color:#6b7280; font-size: 12px;">
        <a href="${absoluteUrl("/")}" style="color:#6b7280;">clubmc27.tn</a>
      </p>
    </div>
  `;
}

export async function sendOtpEmail(to: string, name: string, code: string) {
  await send({
    to,
    category: "reservation-code",
    subject: `${code} – votre code de réservation MC27 Coffee`,
    html: layout(`
      <p>Bonjour ${escapeHtml(name)},</p>
      <p>Utilisez ce code pour confirmer votre réservation de table :</p>
      <p style="font-size: 32px; font-weight: 700; letter-spacing: 6px; color:#163b66;">${escapeHtml(code)}</p>
      <p>Ce code expire dans 10 minutes.</p>
      <p style="color:#6b7280; font-size: 13px;">Vous n'avez rien demandé ? Ignorez simplement cet e-mail.</p>
    `),
    text:
      `Bonjour ${name},\n\nVotre code de réservation MC27 Coffee : ${code}\n` +
      `Ce code expire dans 10 minutes.\n\nVous n'avez rien demandé ? Ignorez simplement cet e-mail.`,
  });
}

export async function sendReservationConfirmedEmail(
  to: string,
  name: string,
  details: { date: string; time: string; partySize: number }
) {
  await send({
    to,
    category: "reservation-confirmed",
    subject: "Votre table MC27 Coffee est confirmée",
    html: layout(`
      <p>Bonjour ${escapeHtml(name)}, votre table est confirmée !</p>
      <p><strong>Date :</strong> ${escapeHtml(details.date)}</p>
      <p><strong>Heure :</strong> ${escapeHtml(details.time)}</p>
      <p><strong>Nombre de personnes :</strong> ${details.partySize}</p>
      <p>Nous avons hâte de vous accueillir.</p>
    `),
    text:
      `Bonjour ${name}, votre table est confirmée !\n\n` +
      `Date : ${details.date}\nHeure : ${details.time}\nNombre de personnes : ${details.partySize}\n\n` +
      `Nous avons hâte de vous accueillir.`,
  });
}

/**
 * Acknowledges a contact-form message. It deliberately doesn't repeat the
 * visitor's subject or message: anyone can type any address into the form, so
 * echoing their text would let strangers send arbitrary content from our domain.
 */
export async function sendContactReceivedEmail(to: string, name: string) {
  const shortName = name.slice(0, 60);

  await send({
    to,
    category: "contact-received",
    subject: "Nous avons bien reçu votre message – MC27 Coffee",
    html: layout(`
      <p>Bonjour ${escapeHtml(shortName)},</p>
      <p>Merci d'avoir écrit au Club MC27 ! Nous avons bien reçu votre message et notre équipe vous répondra
      par e-mail, généralement sous 24 h.</p>
      <p>À très bientôt à Menzel Temime,<br/>— L'équipe MC27 Coffee</p>
      <p style="color:#6b7280; font-size: 13px;">Vous n'avez rien envoyé ? Ignorez simplement cet e-mail.</p>
    `),
    text:
      `Bonjour ${shortName},\n\nMerci d'avoir écrit au Club MC27 ! Nous avons bien reçu votre message et ` +
      `notre équipe vous répondra par e-mail, généralement sous 24 h.\n\nÀ très bientôt à Menzel Temime,\n` +
      `— L'équipe MC27 Coffee\n\nVous n'avez rien envoyé ? Ignorez simplement cet e-mail.`,
  });
}

export async function sendContactReplyEmail(to: string, name: string, subject: string, reply: string) {
  await send({
    to,
    category: "contact-reply",
    subject: `Re : ${subject}`,
    html: layout(`
      <p>Bonjour ${escapeHtml(name)},</p>
      <p>${escapeHtml(reply).replace(/\n/g, "<br/>")}</p>
      <p>— L'équipe MC27 Coffee</p>
    `),
    text: `Bonjour ${name},\n\n${reply}\n\n— L'équipe MC27 Coffee`,
  });
}

// Fallback for admin push notifications when no phone could be reached.
export async function sendAdminAlertEmail(alert: { title: string; body: string; url?: string }) {
  if (!ADMIN_EMAIL) return;

  const link = absoluteUrl(alert.url ?? "/admin");

  await send({
    to: ADMIN_EMAIL,
    category: "admin-alert",
    subject: `[MC27 Admin] ${alert.title}`,
    // Replies to an alert have nowhere useful to go.
    replyTo: null,
    headers: { "X-Priority": "1", Importance: "high" },
    html: `
      <div style="font-family: Arial, Helvetica, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color:#163b66;">${escapeHtml(alert.title)}</h2>
        <p style="font-size: 16px;">${escapeHtml(alert.body)}</p>
        <p><a href="${link}" style="color:#163b66; font-weight: 600;">Ouvrir le tableau de bord</a></p>
        <p style="color:#888; font-size: 12px;">Envoyé par e-mail car aucune notification mobile n'a pu être délivrée.</p>
      </div>
    `,
    text: `${alert.title}\n\n${alert.body}\n\nOuvrir le tableau de bord : ${link}`,
  });
}
