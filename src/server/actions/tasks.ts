"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { z } from "zod";

const taskSchema = z.object({
  folderId: z.string(),
  stageInstanceId: z.string().optional(),
  subworkflowName: z.string().optional(),
  name: z.string().min(1),
  description: z.string().optional(),
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "WAITING", "BLOCKED", "COMPLETED"]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
  assignedToId: z.string().optional(),
  dueDate: z.string().optional(),
  raciR: z.string().optional(),
  raciA: z.string().optional(),
  raciC: z.string().optional(),
  raciI: z.string().optional(),
});

export async function createTask(raw: unknown) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const data = taskSchema.parse(raw);
  const task = await prisma.task.create({
    data: {
      ...data,
      dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      status: data.status ?? "NOT_STARTED",
      priority: data.priority ?? "MEDIUM",
    },
  });

  await prisma.activityLog.create({
    data: { folderId: data.folderId, taskId: task.id, userId: session.user.id, action: "Task created", details: data.name },
  });

  revalidatePath(`/folders/${data.folderId}`);
  return task;
}

export async function updateTask(id: string, raw: Partial<z.infer<typeof taskSchema>> & { completedAt?: string | null }) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const { dueDate, completedAt, ...rest } = raw;
  const task = await prisma.task.update({
    where: { id },
    data: {
      ...rest,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      completedAt: rest.status === "COMPLETED" ? new Date() : completedAt === null ? null : undefined,
    },
  });

  revalidatePath(`/folders/${task.folderId}`);
  return task;
}

export async function updateChecklistItem(id: string, isCompleted: boolean) {
  const item = await prisma.checklistItem.update({
    where: { id },
    data: { isCompleted },
    include: { task: { select: { folderId: true } } },
  });
  revalidatePath(`/folders/${item.task.folderId}`);
  return item;
}

export async function addChecklistItem(taskId: string, text: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");
  const item = await prisma.checklistItem.create({ data: { taskId, text } });
  return item;
}

export async function deleteTask(id: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");
  const task = await prisma.task.delete({ where: { id } });
  revalidatePath(`/folders/${task.folderId}`);
  return task;
}

export async function deleteChecklistItem(id: string) {
  return prisma.checklistItem.delete({ where: { id } });
}

export async function getMyTasks(userId: string) {
  return prisma.task.findMany({
    where: { assignedToId: userId, status: { not: "COMPLETED" } },
    orderBy: { dueDate: "asc" },
    include: {
      folder: { select: { id: true, name: true, space: { select: { name: true, color: true } } } },
      stageInstance: { select: { name: true } },
    },
  });
}

export async function createStageInstance(data: { folderId: string; workflowInstanceId: string; name: string; description?: string }) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const maxOrder = await prisma.workflowStageInstance.aggregate({
    where: { workflowInstanceId: data.workflowInstanceId },
    _max: { order: true },
  });

  const stage = await prisma.workflowStageInstance.create({
    data: {
      workflowInstanceId: data.workflowInstanceId,
      name: data.name,
      description: data.description,
      order: (maxOrder._max.order ?? 0) + 1,
    },
  });

  await prisma.activityLog.create({
    data: { folderId: data.folderId, userId: session.user.id, action: "Stage added", details: data.name },
  });

  revalidatePath(`/folders/${data.folderId}`);
  return stage;
}

export async function updateChecklistItemText(id: string, text: string) {
  const item = await prisma.checklistItem.update({
    where: { id },
    data: { text },
    include: { task: { select: { folderId: true } } },
  });
  revalidatePath(`/folders/${item.task.folderId}`);
  return item;
}

export async function addTaskComment(taskId: string, folderId: string, content: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");
  const log = await prisma.activityLog.create({
    data: { folderId, taskId, userId: session.user.id, action: "Comment", details: content },
    include: { user: { select: { id: true, name: true } } },
  });
  revalidatePath(`/folders/${folderId}`);
  return log;
}

export async function updateStageInstance(id: string, data: { name?: string; description?: string; status?: string }, folderId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");
  const stage = await prisma.workflowStageInstance.update({
    where: { id },
    data: { name: data.name, description: data.description, status: data.status as any },
  });
  revalidatePath(`/folders/${folderId}`);
  return stage;
}

export async function deleteStageInstance(id: string, folderId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");
  await prisma.workflowStageInstance.delete({ where: { id } });
  await prisma.activityLog.create({
    data: { folderId, userId: session.user.id, action: "Stage deleted", details: id },
  });
  revalidatePath(`/folders/${folderId}`);
}

export async function reorderStageInstance(id: string, direction: "up" | "down", folderId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const stage = await prisma.workflowStageInstance.findUnique({ where: { id } });
  if (!stage) return;

  const sibling = await prisma.workflowStageInstance.findFirst({
    where: {
      workflowInstanceId: stage.workflowInstanceId,
      order: direction === "up" ? { lt: stage.order } : { gt: stage.order },
    },
    orderBy: { order: direction === "up" ? "desc" : "asc" },
  });

  if (!sibling) return;

  await prisma.$transaction([
    prisma.workflowStageInstance.update({ where: { id }, data: { order: sibling.order } }),
    prisma.workflowStageInstance.update({ where: { id: sibling.id }, data: { order: stage.order } }),
  ]);

  revalidatePath(`/folders/${folderId}`);
}

export async function renameSubworkflow(stageInstanceId: string, oldName: string, newName: string, folderId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");
  await prisma.task.updateMany({
    where: { stageInstanceId, subworkflowName: oldName },
    data: { subworkflowName: newName },
  });
  revalidatePath(`/folders/${folderId}`);
}

export async function deleteSubworkflow(stageInstanceId: string, subworkflowName: string | null, folderId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");
  await prisma.task.deleteMany({
    where: { stageInstanceId, subworkflowName: subworkflowName ?? null },
  });
  revalidatePath(`/folders/${folderId}`);
}

export async function reorderTask(id: string, direction: "up" | "down", folderId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) return;

  const sibling = await prisma.task.findFirst({
    where: {
      stageInstanceId: task.stageInstanceId ?? undefined,
      subworkflowName: task.subworkflowName ?? undefined,
      order: direction === "up" ? { lt: task.order } : { gt: task.order },
    },
    orderBy: { order: direction === "up" ? "desc" : "asc" },
  });

  if (!sibling) return;

  await prisma.$transaction([
    prisma.task.update({ where: { id }, data: { order: sibling.order } }),
    prisma.task.update({ where: { id: sibling.id }, data: { order: task.order } }),
  ]);

  revalidatePath(`/folders/${folderId}`);
}

export async function saveWorkflowAsTemplate(workflowInstanceId: string, name: string, spaceId?: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const instance = await prisma.workflowInstance.findUnique({
    where: { id: workflowInstanceId },
    include: {
      stageInstances: {
        orderBy: { order: "asc" },
        include: { tasks: { orderBy: { order: "asc" } } },
      },
    },
  });
  if (!instance) throw new Error("Workflow not found");

  const template = await prisma.workflowTemplate.create({
    data: {
      name,
      spaceId: spaceId ?? null,
      stageTemplates: {
        create: instance.stageInstances.map((s, si) => ({
          name: s.name,
          description: s.description ?? undefined,
          order: s.order ?? si,
        })),
      },
    },
  });

  return template;
}

export async function assignWorkflowToFolder(folderId: string, templateId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const existing = await prisma.workflowInstance.findUnique({ where: { folderId } });
  if (existing) throw new Error("Folder already has a workflow");

  const tpl = await prisma.workflowTemplate.findUnique({
    where: { id: templateId },
    include: { stageTemplates: { orderBy: { order: "asc" } } },
  });
  if (!tpl) throw new Error("Template not found");

  const instance = await prisma.workflowInstance.create({
    data: {
      folderId,
      templateId,
      name: tpl.name,
      stageInstances: {
        create: tpl.stageTemplates.map((s) => ({ name: s.name, description: s.description ?? undefined, order: s.order })),
      },
    },
  });

  await prisma.activityLog.create({
    data: { folderId, userId: session.user.id, action: "Workflow assigned", details: tpl.name },
  });

  revalidatePath(`/folders/${folderId}`);
  return instance;
}
