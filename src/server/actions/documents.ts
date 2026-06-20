"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { z } from "zod";

const documentSchema = z.object({
  folderId: z.string(),
  taskId: z.string().optional(),
  issueId: z.string().optional(),
  decisionId: z.string().optional(),
  name: z.string().min(1),
  category: z.string().default("OTHER"),
  fileUrl: z.string().optional(),
  description: z.string().optional(),
});

export async function getDocumentsByFolder(folderId: string) {
  return prisma.document.findMany({
    where: { folderId },
    orderBy: { createdAt: "desc" },
    include: {
      uploadedBy: { select: { id: true, name: true } },
      task: { select: { name: true } },
      issue: { select: { ticketNumber: true, title: true } },
      decision: { select: { title: true } },
    },
  });
}

export async function createDocument(raw: unknown) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const data = documentSchema.parse(raw);

  const existing = await prisma.document.findFirst({
    where: { folderId: data.folderId, name: data.name },
    select: { version: true },
  });

  const doc = await prisma.document.create({
    data: {
      ...data,
      category: data.category as any,
      uploadedById: session.user.id,
      version: existing ? existing.version + 1 : 1,
    },
  });

  await prisma.activityLog.create({
    data: { folderId: data.folderId, userId: session.user.id, action: "Document uploaded", details: data.name },
  });

  revalidatePath(`/folders/${data.folderId}`);
  return doc;
}
