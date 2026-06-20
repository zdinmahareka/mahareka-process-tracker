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
