"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import bcrypt from "bcryptjs";

const userSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email required"),
  role: z.enum(["ADMIN", "DIRECTOR", "PROJECT_MANAGER", "SALES", "DESIGNER", "SITE_SUPERVISOR", "QS", "VIEWER"]),
});

export async function getUsers() {
  return prisma.user.findMany({
    orderBy: { name: "asc" },
    include: { spaceMembers: { include: { space: { select: { id: true, name: true, color: true } } } } },
  });
}

export async function createUser(raw: { name: string; email: string; role: string; password: string }) {
  const session = await auth();
  if (!["ADMIN", "DIRECTOR"].includes((session?.user as any)?.role)) throw new Error("Unauthorized");

  const data = userSchema.parse(raw);
  if (!raw.password || raw.password.length < 6) throw new Error("Password must be at least 6 characters");

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw new Error("Email already in use");

  const hashed = await bcrypt.hash(raw.password, 12);
  const user = await prisma.user.create({
    data: { name: data.name, email: data.email, role: data.role as any, password: hashed },
  });

  revalidatePath("/setup");
  return user;
}

export async function updateUser(id: string, raw: { name: string; email: string; role: string }) {
  const session = await auth();
  if (!["ADMIN", "DIRECTOR"].includes((session?.user as any)?.role)) throw new Error("Unauthorized");

  const data = userSchema.parse(raw);
  const user = await prisma.user.update({ where: { id }, data: { name: data.name, email: data.email, role: data.role as any } });
  revalidatePath("/setup");
  return user;
}

export async function resetUserPassword(id: string, newPassword: string) {
  const session = await auth();
  if ((session?.user as any)?.role !== "ADMIN") throw new Error("Unauthorized");
  if (newPassword.length < 6) throw new Error("Password must be at least 6 characters");

  const hashed = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({ where: { id }, data: { password: hashed } });
  revalidatePath("/setup");
}

export async function deactivateUser(id: string) {
  const session = await auth();
  if (!["ADMIN", "DIRECTOR"].includes((session?.user as any)?.role)) throw new Error("Unauthorized");
  await prisma.user.update({ where: { id }, data: { isActive: false } });
  revalidatePath("/setup");
}

export async function activateUser(id: string) {
  const session = await auth();
  if (!["ADMIN", "DIRECTOR"].includes((session?.user as any)?.role)) throw new Error("Unauthorized");
  await prisma.user.update({ where: { id }, data: { isActive: true } });
  revalidatePath("/setup");
}

const memberSchema = z.object({
  userId: z.string(),
  spaceId: z.string(),
  isLead: z.boolean().default(false),
  canCreateFolder: z.boolean().default(true),
  canApproveHandover: z.boolean().default(false),
  canArchive: z.boolean().default(false),
});

export async function assignUserToSpace(raw: z.infer<typeof memberSchema>) {
  const session = await auth();
  if (!["ADMIN", "DIRECTOR"].includes((session?.user as any)?.role)) throw new Error("Unauthorized");

  const data = memberSchema.parse(raw);
  const member = await prisma.spaceMember.upsert({
    where: { userId_spaceId: { userId: data.userId, spaceId: data.spaceId } },
    create: data,
    update: { isLead: data.isLead, canCreateFolder: data.canCreateFolder, canApproveHandover: data.canApproveHandover, canArchive: data.canArchive },
  });
  revalidatePath("/setup");
  return member;
}

export async function removeUserFromSpace(userId: string, spaceId: string) {
  const session = await auth();
  if (!["ADMIN", "DIRECTOR"].includes((session?.user as any)?.role)) throw new Error("Unauthorized");
  await prisma.spaceMember.delete({ where: { userId_spaceId: { userId, spaceId } } });
  revalidatePath("/setup");
}
