"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function getSpaces() {
  return prisma.space.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
    include: {
      _count: {
        select: { folders: true, members: true },
      },
    },
  });
}

export async function getSpaceById(id: string) {
  return prisma.space.findUnique({
    where: { id },
    include: {
      members: { include: { user: true } },
      workflowTemplates: true,
    },
  });
}

export async function getDashboardMetrics() {
  const [
    activeFolders,
    openTasks,
    openIssues,
    pendingDecisions,
    spaces,
  ] = await Promise.all([
    prisma.folder.count({ where: { isArchived: false, status: { notIn: ["ARCHIVED", "COMPLETED"] } } }),
    prisma.task.count({ where: { status: { not: "COMPLETED" } } }),
    prisma.issueTicket.count({ where: { status: { notIn: ["RESOLVED", "CLOSED"] } } }),
    prisma.decision.count({ where: { status: "PENDING" } }),
    prisma.space.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
      include: {
        _count: { select: { folders: true } },
        folders: {
          where: { isArchived: false },
          select: { status: true },
        },
      },
    }),
  ]);

  const overdueTasksCount = await prisma.task.count({
    where: {
      status: { not: "COMPLETED" },
      dueDate: { lt: new Date() },
    },
  });

  const criticalIssues = await prisma.issueTicket.count({
    where: { priority: "CRITICAL", status: { notIn: ["RESOLVED", "CLOSED"] } },
  });

  const pendingHandover = await prisma.folder.count({
    where: { status: "PENDING_HANDOVER" },
  });

  const readyToConvert = await prisma.folder.count({
    where: { status: "COMPLETED", isArchived: false },
  });

  return {
    activeFolders,
    openTasks,
    overdueTasks: overdueTasksCount,
    openIssues,
    pendingDecisions,
    criticalIssues,
    pendingHandover,
    readyToConvert,
    spacesSummary: spaces.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      color: s.color,
      totalFolders: s._count.folders,
      activeFolders: s.folders.filter(
        (f) => !["ARCHIVED", "COMPLETED", "CONVERTED"].includes(f.status)
      ).length,
    })),
  };
}
