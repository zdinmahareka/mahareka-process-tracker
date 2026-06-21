"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export async function getSpaces() {
  return prisma.space.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
    include: { _count: { select: { folders: true, members: true } } },
  });
}

export async function getAllSpaces() {
  return prisma.space.findMany({
    orderBy: { order: "asc" },
    include: { _count: { select: { folders: true, members: true } } },
  });
}

export async function getSpaceById(id: string) {
  return prisma.space.findUnique({
    where: { id },
    include: { members: { include: { user: true } }, workflowTemplates: true },
  });
}

const spaceSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/, "Slug: lowercase letters, numbers, hyphens only"),
  description: z.string().optional(),
  color: z.string().default("#167f78"),
  icon: z.string().default("Building2"),
  order: z.coerce.number().int().default(0),
});

export async function createSpace(raw: unknown) {
  const session = await auth();
  if (!["ADMIN", "DIRECTOR"].includes((session?.user as any)?.role)) throw new Error("Unauthorized");
  const data = spaceSchema.parse(raw);
  const space = await prisma.space.create({ data });
  revalidatePath("/setup");
  return space;
}

export async function updateSpace(id: string, raw: unknown) {
  const session = await auth();
  if (!["ADMIN", "DIRECTOR"].includes((session?.user as any)?.role)) throw new Error("Unauthorized");
  const data = spaceSchema.partial().parse(raw);
  const space = await prisma.space.update({ where: { id }, data });
  revalidatePath("/setup");
  return space;
}

export async function deactivateSpace(id: string) {
  const session = await auth();
  if (!["ADMIN", "DIRECTOR"].includes((session?.user as any)?.role)) throw new Error("Unauthorized");
  const space = await prisma.space.update({ where: { id }, data: { isActive: false } });
  revalidatePath("/setup");
  return space;
}

export async function activateSpace(id: string) {
  const session = await auth();
  if (!["ADMIN", "DIRECTOR"].includes((session?.user as any)?.role)) throw new Error("Unauthorized");
  const space = await prisma.space.update({ where: { id }, data: { isActive: true } });
  revalidatePath("/setup");
  return space;
}

export async function deleteSpace(id: string) {
  const session = await auth();
  if ((session?.user as any)?.role !== "ADMIN") throw new Error("Unauthorized");
  const counts = await prisma.space.findUnique({
    where: { id },
    include: { _count: { select: { folders: true, members: true, workflowTemplates: true, conversionRulesFrom: true, conversionRulesTo: true } } },
  });
  const total = (counts?._count?.folders ?? 0) + (counts?._count?.members ?? 0) + (counts?._count?.workflowTemplates ?? 0) + (counts?._count?.conversionRulesFrom ?? 0) + (counts?._count?.conversionRulesTo ?? 0);
  if (total > 0) {
    // deactivate instead
    await prisma.space.update({ where: { id }, data: { isActive: false } });
    revalidatePath("/setup");
    return { deactivated: true };
  }
  await prisma.space.delete({ where: { id } });
  revalidatePath("/setup");
  return { deleted: true };
}

export async function getDashboardMetrics() {
  const [activeFolders, openTasks, openIssues, pendingDecisions, spaces] = await Promise.all([
    prisma.folder.count({ where: { isArchived: false, status: { notIn: ["ARCHIVED", "COMPLETED"] } } }),
    prisma.task.count({ where: { status: { not: "COMPLETED" } } }),
    prisma.issueTicket.count({ where: { status: { notIn: ["RESOLVED", "CLOSED"] } } }),
    prisma.decision.count({ where: { status: "PENDING" } }),
    prisma.space.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
      include: { _count: { select: { folders: true } }, folders: { where: { isArchived: false }, select: { status: true } } },
    }),
  ]);

  const [overdueTasksCount, criticalIssues, pendingHandover, readyToConvert] = await Promise.all([
    prisma.task.count({ where: { status: { not: "COMPLETED" }, dueDate: { lt: new Date() } } }),
    prisma.issueTicket.count({ where: { priority: "CRITICAL", status: { notIn: ["RESOLVED", "CLOSED"] } } }),
    prisma.folder.count({ where: { status: "PENDING_HANDOVER" } }),
    prisma.folder.count({ where: { status: "COMPLETED", isArchived: false } }),
  ]);

  return {
    activeFolders, openTasks, overdueTasks: overdueTasksCount, openIssues, pendingDecisions,
    criticalIssues, pendingHandover, readyToConvert,
    spacesSummary: spaces.map((s) => ({
      id: s.id, name: s.name, slug: s.slug, color: s.color,
      totalFolders: s._count.folders,
      activeFolders: s.folders.filter((f) => !["ARCHIVED", "COMPLETED", "CONVERTED"].includes(f.status)).length,
    })),
  };
}
