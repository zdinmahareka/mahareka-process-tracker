"use server";

import prisma from "@/lib/prisma";

export async function getArchivedFolders(filters?: { spaceId?: string; search?: string }) {
  return prisma.folder.findMany({
    where: {
      isArchived: true,
      ...(filters?.spaceId && { spaceId: filters.spaceId }),
      ...(filters?.search && { name: { contains: filters.search, mode: "insensitive" } }),
    },
    orderBy: { updatedAt: "desc" },
    include: {
      space: { select: { id: true, name: true, color: true } },
      pic: { select: { id: true, name: true } },
      archiveRecord: {
        include: { archivedBy: { select: { name: true } } },
      },
      _count: {
        select: { documents: true, decisions: true, issueTickets: { where: { status: { in: ["RESOLVED", "CLOSED"] } } } },
      },
      previousLinks: {
        include: { previousFolder: { select: { id: true, name: true, space: { select: { name: true } } } } },
      },
      nextLinks: {
        include: { nextFolder: { select: { id: true, name: true, space: { select: { name: true } } } } },
      },
    },
  });
}
