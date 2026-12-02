"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifyAdminSession } from "@/lib/dal";
import { sendContactReplyEmail } from "@/lib/mailer";

export type ReplyState = { error?: string; success?: boolean } | undefined;

export async function replyToContactMessage(
  _prevState: ReplyState,
  formData: FormData
): Promise<ReplyState> {
  await verifyAdminSession();

  const id = String(formData.get("id") ?? "");
  const reply = String(formData.get("reply") ?? "").trim();

  if (!id || !reply) {
    return { error: "Veuillez rédiger une réponse avant d'envoyer." };
  }

  const message = await prisma.contactMessage.findUnique({ where: { id } });

  if (!message) {
    return { error: "Message introuvable." };
  }

  await prisma.contactMessage.update({
    where: { id },
    data: { reply, status: "answered", repliedAt: new Date() },
  });

  try {
    await sendContactReplyEmail(message.email, message.name, message.subject, reply);
  } catch {
    return { error: "Réponse enregistrée, mais l'e-mail n'a pas pu être envoyé." };
  }

  revalidatePath("/admin/contact");
  return { success: true };
}

export async function deleteContactMessage(formData: FormData) {
  await verifyAdminSession();

  const id = String(formData.get("id") ?? "");
  if (!id) {
    return;
  }

  await prisma.contactMessage.deleteMany({ where: { id } });
  revalidatePath("/admin/contact");
  revalidatePath("/admin");
}

export async function deleteAnsweredContactMessages() {
  await verifyAdminSession();

  await prisma.contactMessage.deleteMany({ where: { status: "answered" } });
  revalidatePath("/admin/contact");
  revalidatePath("/admin");
}
