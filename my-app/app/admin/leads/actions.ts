"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { LeadStatus } from "@/lib/generated/prisma/enums";

export async function setStatus(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !(status in LeadStatus)) return;
  await db().lead.update({ where: { id }, data: { status: status as LeadStatus } });
  revalidatePath("/admin/leads");
}
