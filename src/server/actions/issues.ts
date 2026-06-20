"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { z } from "zod";

const issueSchema = z.object({
  spaceId: z.string(),
  folderId: z.string(),
  stageInstanceId: z.string().optional(),
  taskId: z.string().optional(),
  title: z.string().min(1),
  description: z.string().optional(),
  issueType: z.string().default("ISSUE"),
  priority: z.string().default("MEDIUM"),
  responsibleId: z.string().optional(),
  decisionNeededFrom: z.string().optional(),
  dueDate: z.string().optional(),
});

export async function getIssuesByFolder(folderId: string) {
  return prisma.issueTicket.findMany({
    where: { folderId },
    orderBy: { createdAt: "desc" },
    include: {
      raisedBy: { select: { id: true, name: true } },
      responsible: { select: { id: true, name: true } },
      space: { select: { id: true, name: true, color: true } },
      folder: { select: { id: true, name: true } },
      stageInstance: { select: { name: true } },
      task: { select: { name: true } },
      _count: { select: { comments: true, documents: true } },
    },
  });
}

export async function getAllIssues(filters?: {
  spaceId?: string;
  folderId?: string;
  status?: string;
  priority?: string;
  issueType?: string;
}) {
  return prisma.issueTicket.findMany({
    where: {
      ...(filters?.spaceId && { spaceId: filters.spaceId }),
      ...(filters?.folderId && { folderId: filters.folderId }),
      ...(filters?.status && { status: filters.status as any }),
      ...(filters?.priority && { priority: filters.priority as any }),
      ...(filters?.issueType && { issueType: filters.issueType as any }),
    },
    orderBy: { createdAt: "desc" },
    include: {
      raisedBy: { select: { id: true, name: true } },
      responsible: { select: { id: true, name: true } },
      space: { select: { id: true, name: true, color: true } },
      folder: { select: { id: true, name: true } },
      stageInstance: { select: { name: true } },
      task: { select: { name: true } },
    },
  });
}

export async function createIssue(raw: unknown) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const data = issueSchema.parse(raw);

  const count = await prisma.issueTicket.count();
  const ticketNumber = `TKT-${String(count + 1).padStart(3, "0")}`;

  const issue = await prisma.issueTicket.create({
    data: {
      ...data,
      ticketNumber,
      issueType: data.issueType as any,
      priority: data.priority as any,
      status: "OPEN",
      raisedById: session.user.id,
      dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
    },
  });

  await prisma.activityLog.create({
    data: { folderId: data.folderId, userId: session.user.id, action: "Issue raised", details: `${ticketNumber}: ${data.title}` },
  });

  revalidatePath(`/folders/${data.folderId}`);
  revalidatePath("/issues");
  return issue;
}

export async function updateIssueStatus(id: string, status: string, resolution?: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const issue = await prisma.issueTicket.update({
    where: { id },
    data: {
      status: status as any,
      resolution,
      resolvedAt: ["RESOLVED", "CLOSED"].includes(status) ? new Date() : undefined,
    },
  });

  revalidatePath(`/folders/${issue.folderId}`);
  revalidatePath("/issues");
  return issue;
}

export async function addIssueComment(issueId: string, content: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  return prisma.issueComment.create({
    data: { issueId, authorId: session.user.id, content },
    include: { author: { select: { id: true, name: true } } },
  });
}

export async function getIssueById(id: string) {
  return prisma.issueTicket.findUnique({
    where: { id },
    include: {
      raisedBy: { select: { id: true, name: true } },
      responsible: { select: { id: true, name: true } },
      space: { select: { id: true, name: true, color: true } },
      folder: { select: { id: true, name: true } },
      stageInstance: { select: { name: true } },
      task: { select: { name: true } },
      comments: {
        orderBy: { createdAt: "asc" },
        include: { author: { select: { id: true, name: true } } },
      },
      documents: true,
      decisions: {
        include: { approvedBy: { select: { name: true } } },
      },
    },
  });
}
