"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifyAdminSession } from "@/lib/dal";

export async function toggleRedeemed(formData: FormData) {
  await verifyAdminSession();

  const id = String(formData.get("id") ?? "");
  const redeemed = formData.get("redeemed") === "true";

  if (!id) {
    return;
  }

  await prisma.wheelSpin.update({ where: { id }, data: { redeemed: !redeemed } });
  revalidatePath("/admin/wheel");
}

export async function deleteWheelSpin(formData: FormData) {
  await verifyAdminSession();

  const id = String(formData.get("id") ?? "");
  if (!id) {
    return;
  }

  await prisma.wheelSpin.deleteMany({ where: { id } });
  revalidatePath("/admin/wheel");
  revalidatePath("/admin");
}

export async function deleteRedeemedWheelSpins() {
  await verifyAdminSession();

  await prisma.wheelSpin.deleteMany({ where: { redeemed: true } });
  revalidatePath("/admin/wheel");
  revalidatePath("/admin");
}
