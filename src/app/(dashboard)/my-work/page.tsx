import { auth } from "@/lib/auth";
import { getMyTasks } from "@/server/actions/tasks";
import Link from "next/link";
import { cn, statusColor, fmtDate, isOverdue } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CheckSquare, Calendar, AlertTriangle } from "lucide-react";
import { TASK_STATUS_LABELS, PRIORITY_LABELS } from "@/types";

export default async function MyWorkPage() {
  const session = await auth();
  const user = session?.user as any;
  const tasks = user?.id ? await getMyTasks(user.id) : [];

  const overdue = tasks.filter((t) => t.dueDate && isOverdue(t.dueDate));
  const today = tasks.filter((t) => {
    if (!t.dueDate) return false;
    const d = new Date(t.dueDate);
    const now = new Date();
    return d.toDateString() === now.toDateString();
  });

  const grouped: Record<string, typeof tasks> = {};
  tasks.forEach((t) => {
    const key = t.folder?.space?.name ?? "Other";
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(t);
  });

  return (
    <div className="p-4 md:p-6 max-w-screen-xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#17212b]">My Work</h1>
        <p className="text-sm text-[#667482] mt-0.5">Tasks assigned to {user?.name}</p>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Total Open", value: tasks.length, color: "text-[#17212b]" },
          { label: "Overdue", value: overdue.length, color: "text-red-600" },
          { label: "Due Today", value: today.length, color: "text-amber-600" },
        ].map((stat) => (
          <Card key={stat.label} className="border-gray-200 p-3 text-center">
            <p className={cn("text-2xl font-bold", stat.color)}>{stat.value}</p>
            <p className="text-xs text-[#667482] mt-0.5">{stat.label}</p>
          </Card>
        ))}
      </div>

      {tasks.length === 0 ? (
        <div className="text-center py-16">
          <CheckSquare className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="font-medium text-[#8492a1]">No open tasks assigned to you</p>
          <p className="text-xs text-[#8492a1] mt-1">Your assigned tasks from all spaces appear here</p>
        </div>
      ) : (
        <div className="space-y-5">
          {Object.entries(grouped).map(([spaceName, spaceTasks]) => (
            <div key={spaceName}>
              <h2 className="text-sm font-bold text-[#667482] uppercase tracking-wider mb-2">{spaceName}</h2>
              <div className="space-y-2">
                {spaceTasks.map((task) => (
                  <Link key={task.id} href={`/folders/${task.folderId}`}>
                    <Card className="border-gray-200 hover:shadow-sm transition-shadow cursor-pointer">
                      <div className="p-3.5 flex items-start gap-3">
                        <div
                          className="w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0"
                          style={{ backgroundColor: task.folder?.space?.color ?? "#667482" }}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[#17212b] truncate">{task.name}</p>
                          <p className="text-xs text-[#8492a1] truncate mt-0.5">
                            {task.folder?.name}
                            {task.stageInstance && ` · ${task.stageInstance.name}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Badge className={cn("text-xs rounded-full px-1.5 py-0 h-4", statusColor(task.status))}>
                            {TASK_STATUS_LABELS[task.status as keyof typeof TASK_STATUS_LABELS] ?? task.status}
                          </Badge>
                          {task.dueDate && (
                            <span className={cn("text-xs", isOverdue(task.dueDate) ? "text-red-600 font-medium" : "text-[#8492a1]")}>
                              {isOverdue(task.dueDate) && <AlertTriangle className="w-3 h-3 inline mr-0.5" />}
                              {fmtDate(task.dueDate)}
                            </span>
                          )}
                        </div>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
