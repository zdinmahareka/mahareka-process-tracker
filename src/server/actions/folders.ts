"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { z } from "zod";

const createFolderSchema = z.object({
  name: z.string().min(1),
  folderType: z.string().default("Project"),
  client: z.string().optional(),
  spaceId: z.string().min(1),
  picId: z.string().optional(),
  dueDate: z.string().optional(),
  notes: z.string().optional(),
  templateId: z.string().optional(),
});

export async function getFoldersBySpace(spaceId: string) {
  return prisma.folder.findMany({
    where: { spaceId, isArchived: false },
    orderBy: { updatedAt: "desc" },
    include: {
      pic: { select: { id: true, name: true, email: true } },
      space: { select: { id: true, name: true, slug: true, color: true } },
      workflowInstance: {
        include: {
          stageInstances: { orderBy: { order: "asc" } },
        },
      },
      _count: {
        select: {
          tasks: true,
          issueTickets: { where: { status: { notIn: ["RESOLVED", "CLOSED"] } } },
          documents: true,
        },
      },
      previousLinks: {
        include: { previousFolder: { select: { id: true, name: true, space: { select: { name: true, color: true } } } } },
      },
      nextLinks: {
        include: { nextFolder: { select: { id: true, name: true, space: { select: { name: true, color: true } } } } },
      },
    },
  });
}

export async function getFolderById(id: string) {
  return prisma.folder.findUnique({
    where: { id },
    include: {
      space: true,
      pic: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true } },
      workflowInstance: {
        include: {
          stageInstances: {
            orderBy: { order: "asc" },
            include: {
              tasks: {
                orderBy: { order: "asc" },
                include: {
                  assignedTo: { select: { id: true, name: true } },
                  checklistItems: { orderBy: { order: "asc" } },
                  _count: { select: { issueTickets: true } },
                },
              },
            },
          },
        },
      },
      previousLinks: {
        include: {
          previousFolder: {
            select: { id: true, name: true, status: true, space: { select: { name: true, color: true } } },
          },
        },
      },
      nextLinks: {
        include: {
          nextFolder: {
            select: { id: true, name: true, status: true, space: { select: { name: true, color: true } } },
          },
        },
      },
      handoverItems: { orderBy: { order: "asc" } },
    },
  });
}

export async function createFolder(raw: unknown) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const data = createFolderSchema.parse(raw);
  const folder = await prisma.folder.create({
    data: {
      name: data.name,
      folderType: data.folderType,
      client: data.client,
      spaceId: data.spaceId,
      picId: data.picId || session.user.id,
      createdById: session.user.id,
      dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      notes: data.notes,
    },
  });

  if (data.templateId) {
    const tpl = await prisma.workflowTemplate.findUnique({
      where: { id: data.templateId },
      include: { stageTemplates: { orderBy: { order: "asc" } } },
    });
    if (tpl) {
      await prisma.workflowInstance.create({
        data: {
          folderId: folder.id,
          templateId: data.templateId,
          name: tpl.name,
          stageInstances: {
            create: tpl.stageTemplates.map((s) => ({
              name: s.name,
              description: s.description ?? undefined,
              order: s.order,
            })),
          },
        },
      });
    }
  }

  await prisma.activityLog.create({
    data: {
      folderId: folder.id,
      userId: session.user.id,
      action: "Folder created",
      details: `Created in ${data.spaceId}`,
    },
  });

  revalidatePath("/dashboard");
  return folder;
}

export async function updateFolderStatus(folderId: string, status: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const folder = await prisma.folder.update({
    where: { id: folderId },
    data: { status: status as any },
  });

  await prisma.activityLog.create({
    data: {
      folderId,
      userId: session.user.id,
      action: "Status updated",
      details: `Status changed to ${status}`,
    },
  });

  revalidatePath(`/folders/${folderId}`);
  return folder;
}

export async function archiveFolder(folderId: string, reason: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  await prisma.$transaction(async (tx) => {
    await tx.folder.update({
      where: { id: folderId },
      data: { isArchived: true, status: "ARCHIVED" },
    });

    await tx.archiveRecord.upsert({
      where: { folderId },
      update: { archivedById: session.user!.id, closeReason: reason },
      create: {
        folderId,
        archivedById: session.user!.id,
        closeReason: reason,
        finalStatus: "ARCHIVED",
      },
    });

    await tx.activityLog.create({
      data: {
        folderId,
        userId: session.user!.id,
        action: "Folder archived",
        details: `Reason: ${reason}`,
      },
    });
  });

  revalidatePath("/archive");
  revalidatePath("/dashboard");
}

export async function restoreFolder(folderId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  await prisma.$transaction(async (tx) => {
    await tx.folder.update({
      where: { id: folderId },
      data: { isArchived: false, status: "ACTIVE" },
    });

    await tx.archiveRecord.delete({ where: { folderId } });

    await tx.activityLog.create({
      data: {
        folderId,
        userId: session.user!.id,
        action: "Folder restored from archive",
      },
    });
  });

  revalidatePath("/archive");
  revalidatePath("/dashboard");
}

export async function convertFolder(data: {
  folderId: string;
  toSpaceId: string;
  newFolderName: string;
  templateId?: string;
  transferNotes?: string;
}) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const rule = await prisma.conversionRule.findFirst({
    where: {
      fromSpaceId: (await prisma.folder.findUnique({ where: { id: data.folderId }, select: { spaceId: true } }))?.spaceId,
      toSpaceId: data.toSpaceId,
      isActive: true,
    },
  });

  const result = await prisma.$transaction(async (tx) => {
    const newFolder = await tx.folder.create({
      data: {
        name: data.newFolderName,
        folderType: "Project",
        spaceId: data.toSpaceId,
        picId: session.user!.id,
        createdById: session.user!.id,
        status: "ACTIVE",
      },
    });

    await tx.folderLink.create({
      data: {
        previousFolderId: data.folderId,
        nextFolderId: newFolder.id,
        linkType: "CONVERSION",
        transferNotes: data.transferNotes,
      },
    });

    await tx.folder.update({
      where: { id: data.folderId },
      data: { status: "CONVERTED" },
    });

    if (data.templateId) {
      const tpl = await tx.workflowTemplate.findUnique({
        where: { id: data.templateId },
        include: { stageTemplates: { orderBy: { order: "asc" } } },
      });
      if (tpl) {
        await tx.workflowInstance.create({
          data: {
            folderId: newFolder.id,
            templateId: data.templateId,
            name: tpl.name,
            stageInstances: {
              create: tpl.stageTemplates.map((s) => ({
                name: s.name,
                order: s.order,
              })),
            },
          },
        });
      }
    }

    await tx.activityLog.create({
      data: {
        folderId: data.folderId,
        userId: session.user!.id,
        action: "Folder converted",
        details: `Created new folder: ${data.newFolderName}`,
      },
    });

    await tx.activityLog.create({
      data: {
        folderId: newFolder.id,
        userId: session.user!.id,
        action: "Folder created from conversion",
        details: `Converted from folder ID: ${data.folderId}`,
      },
    });

    return newFolder;
  });

  revalidatePath("/dashboard");
  return result;
}
