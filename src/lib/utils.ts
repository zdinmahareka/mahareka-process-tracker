import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow, isPast } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function fmtDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  return format(new Date(date), "dd MMM yyyy");
}

export function fmtRelative(date: Date | string | null | undefined): string {
  if (!date) return "—";
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function isOverdue(date: Date | string | null | undefined): boolean {
  if (!date) return false;
  return isPast(new Date(date));
}

export function calcProgress(tasks: { status: string }[]): number {
  if (!tasks.length) return 0;
  const done = tasks.filter((t) => t.status === "COMPLETED").length;
  return Math.round((done / tasks.length) * 100);
}

export function statusColor(status: string): string {
  const map: Record<string, string> = {
    ACTIVE: "bg-green-100 text-green-700",
    IN_PROGRESS: "bg-blue-100 text-blue-700",
    ON_HOLD: "bg-amber-100 text-amber-700",
    PENDING_HANDOVER: "bg-violet-100 text-violet-700",
    CONVERTED: "bg-teal-100 text-teal-700",
    COMPLETED: "bg-green-100 text-green-700",
    ARCHIVED: "bg-gray-100 text-gray-500",
    NOT_STARTED: "bg-gray-100 text-gray-500",
    WAITING: "bg-amber-100 text-amber-700",
    BLOCKED: "bg-red-100 text-red-700",
    OPEN: "bg-blue-100 text-blue-700",
    IN_REVIEW: "bg-violet-100 text-violet-700",
    WAITING_FOR_DECISION: "bg-amber-100 text-amber-700",
    WAITING_FOR_CLIENT: "bg-orange-100 text-orange-700",
    WAITING_FOR_SUBCON: "bg-yellow-100 text-yellow-700",
    RESOLVED: "bg-green-100 text-green-700",
    CLOSED: "bg-gray-100 text-gray-500",
    PENDING: "bg-amber-100 text-amber-700",
    APPROVED: "bg-green-100 text-green-700",
    REJECTED: "bg-red-100 text-red-700",
    SUPERSEDED: "bg-gray-100 text-gray-500",
    LOW: "bg-gray-100 text-gray-600",
    MEDIUM: "bg-blue-100 text-blue-700",
    HIGH: "bg-orange-100 text-orange-700",
    CRITICAL: "bg-red-100 text-red-700",
  };
  return map[status] ?? "bg-gray-100 text-gray-500";
}

export function avatarInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}
