"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { z } from "zod";

const decisionSchema = z.object({
  spaceId: z.string(),
  folderId: z.string(),
  stageInstanceId: z.string().optional(),
  issueId: z.string().optional(),
  title: z.string().min(1),
  description: z.string().optional(),
  costImpact: z.string().optional(),
  timeImpact: z.string().optional(),
  qualityImpact: z.string().optional(),
  decisionDate: z.string().optional(),
});

export async function getDecisionsByFolder(folderId: string) {
  return prisma.decision.findMany({
    where: { folderId },
    orderBy: { createdAt: "desc" },
    include: {
      approvedBy: { select: { id: true, name: true } },
      space: { select: { id: true, name: true, color: true } },
      folder: { select: { id: true, name: true } },
      stageInstance: { select: { name: true } },
      issue: { select: { id: true, ticketNumber: true, title: true } },
    },
  });
}

export async function getAllDecisions(filters?: {
  spaceId?: string;
  folderId?: string;
  status?: string;
}) {
  return prisma.decision.findMany({
    where: {
      ...(filters?.spaceId && { spaceId: filters.spaceId }),
      ...(filters?.folderId && { folderId: filters.folderId }),
      ...(filters?.status && { status: filters.status as any }),
    },
    orderBy: { createdAt: "desc" },
    include: {
      approvedBy: { select: { id: true, name: true } },
      space: { select: { id: true, name: true, color: true } },
      folder: { select: { id: true, name: true } },
      issue: { select: { id: true, ticketNumber: true, title: true } },
    },
  });
}

export async function createDecision(raw: unknown) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const data = decisionSchema.parse(raw);

  const decision = await prisma.decision.create({
    data: {
      ...data,
      approvedById: session.user.id,
      decisionDate: data.decisionDate ? new Date(data.decisionDate) : new Date(),
      status: "PENDING",
    },
  });

  await prisma.activityLog.create({
    data: { folderId: data.folderId, userId: session.user.id, action: "Decision logged", details: data.title },
  });

  revalidatePath(`/folders/${data.folderId}`);
  revalidatePath("/decisions");
  return decision;
}

export async function approveDecision(id: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const dec = await prisma.decision.update({
    where: { id },
    data: { status: "APPROVED", approvedById: session.user.id, decisionDate: new Date() },
  });

  revalidatePath(`/folders/${dec.folderId}`);
  revalidatePath("/decisions");
  return dec;
}
