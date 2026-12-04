"use server";

import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { notifyAdmins } from "@/lib/push";
import { sendContactReceivedEmail } from "@/lib/mailer";
import { contactSchema } from "@/lib/validation";

export type ContactState =
  | {
      error?: string;
      fieldErrors?: Record<string, string[]>;
      success?: boolean;
    }
  | undefined;

/**
 * Acknowledgement emails per address per 24 h. Anyone can type any address into
 * the form, so this stops one person from flooding a stranger's inbox — or from
 * using up Resend's daily quota (100/day on the free plan) that reservation codes
 * also depend on. Messages beyond the limit are still saved and still notified.
 */
const MAX_ACK_EMAILS_PER_DAY = 2;

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export async function submitContactMessage(
  _prevState: ContactState,
  formData: FormData
): Promise<ContactState> {
  const parsed = contactSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    subject: formData.get("subject"),
    message: formData.get("message"),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
  }

  const { name, email, subject } = parsed.data;

  try {
    await prisma.contactMessage.create({ data: parsed.data });
  } catch {
    return { error: "Une erreur est survenue lors de l'envoi de votre message. Veuillez réessayer." };
  }

  // The message is saved: everything below runs after the response is sent, so
  // the visitor sees "message envoyé" immediately and a slow or failing email
  // never turns a saved message into an error.
  after(async () => {
    await notifyAdmins({
      title: "✉️ Nouveau message",
      body: `${truncate(name, 40)} · ${truncate(subject, 80)}`,
      url: "/admin/contact",
    });

    try {
      const sentToday = await prisma.contactMessage.count({
        where: {
          email: { equals: email, mode: "insensitive" },
          createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
      });

      if (sentToday <= MAX_ACK_EMAILS_PER_DAY) {
        await sendContactReceivedEmail(email, name);
      }
    } catch (error) {
      console.error("Contact acknowledgement email failed:", error);
    }
  });

  return { success: true };
}
