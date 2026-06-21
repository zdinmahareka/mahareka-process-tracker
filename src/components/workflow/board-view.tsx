"use client";

import { useMemo } from "react";
import { AlertTriangle, Circle, CheckCircle2, Clock, Minus } from "lucide-react";
import { cn, statusColor, fmtDate, isOverdue } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { TASK_STATUS_LABELS } from "@/types";

const COLUMNS: { status: string; label: string; icon: React.ReactNode; bg: string }[] = [
  { status: "NOT_STARTED", label: "Not Started", icon: <Circle className="w-3.5 h-3.5" />, bg: "bg-gray-50" },
  { status: "IN_PROGRESS", label: "In Progress", icon: <Clock className="w-3.5 h-3.5 text-blue-500" />, bg: "bg-blue-50/40" },
  { status: "WAITING", label: "Waiting", icon: <Minus className="w-3.5 h-3.5 text-amber-500" />, bg: "bg-amber-50/40" },
  { status: "BLOCKED", label: "Blocked", icon: <AlertTriangle className="w-3.5 h-3.5 text-red-500" />, bg: "bg-red-50/40" },
  { status: "COMPLETED", label: "Completed", icon: <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />, bg: "bg-green-50/40" },
];

interface BoardViewProps {
  allTasks: any[];
  searchQuery: string;
  filterAssignee: string;
  filterPriority: string;
  onSelectTask: (task: any) => void;
}

export function BoardView({ allTasks, searchQuery, filterAssignee, filterPriority, onSelectTask }: BoardViewProps) {
  const filtered = useMemo(() => allTasks.filter((t) => {
    if (searchQuery && !t.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (filterAssignee && t.assignedTo?.id !== filterAssignee) return false;
    if (filterPriority && t.priority !== filterPriority) return false;
    return true;
  }), [allTasks, searchQuery, filterAssignee, filterPriority]);

  const byStatus = useMemo(() => {
    const map: Record<string, any[]> = {};
    COLUMNS.forEach((c) => { map[c.status] = []; });
    filtered.forEach((t) => { (map[t.status] ?? []).push(t); });
    return map;
  }, [filtered]);

  const hasAnyTasks = filtered.length > 0;

  if (!hasAnyTasks && (searchQuery || filterAssignee || filterPriority)) {
    return (
      <div className="text-center py-14">
        <p className="text-sm text-[#8492a1]">No tasks match the current filters.</p>
      </div>
    );
  }

  return (
    <div className="flex gap-3 overflow-x-auto pb-4">
      {COLUMNS.map(({ status, label, icon, bg }) => {
        const tasks = byStatus[status] ?? [];
        return (
          <div key={status} className={cn("flex-shrink-0 w-64 rounded-xl border border-gray-200 overflow-hidden", bg)}>
            {/* Column header */}
            <div className="px-3 py-2.5 flex items-center gap-2 border-b border-gray-200">
              {icon}
              <span className="text-xs font-semibold text-[#17212b]">{label}</span>
              <Badge className="ml-auto text-[10px] px-1.5 py-0 h-4 rounded-full bg-gray-200 text-[#667482]">{tasks.length}</Badge>
            </div>

            {/* Cards */}
            <div className="p-2 space-y-2 min-h-[120px]">
              {tasks.length === 0 ? (
                <div className="text-center py-6">
                  <p className="text-[11px] text-[#b0bbc5]">No tasks</p>
                </div>
              ) : (
                tasks.map((task) => (
                  <button
                    key={task.id}
                    onClick={() => onSelectTask(task)}
                    className="w-full text-left bg-white border border-gray-200 rounded-lg p-2.5 hover:border-[#167f78] hover:shadow-sm transition-all space-y-1.5"
                  >
                    <p className={cn("text-xs font-medium text-[#17212b] leading-snug", task.status === "COMPLETED" && "line-through text-[#8492a1]")}>
                      {task.name}
                    </p>

                    <div className="flex items-center gap-1 flex-wrap">
                      <Badge className={cn("text-[10px] px-1.5 py-0 h-4 rounded-full", statusColor(task.priority))}>
                        {task.priority}
                      </Badge>
                      {task.stageName && (
                        <span className="text-[10px] text-[#8492a1] truncate max-w-[100px]">{task.stageName}</span>
                      )}
                    </div>

                    {task.dueDate && (
                      <p className={cn("text-[10px]", isOverdue(task.dueDate) && task.status !== "COMPLETED" ? "text-red-500 font-medium" : "text-[#8492a1]")}>
                        {fmtDate(task.dueDate)}
                      </p>
                    )}

                    {task.assignedTo && (
                      <div className="flex items-center gap-1 mt-1">
                        <div className="w-4 h-4 rounded-full bg-[#e2f1ef] flex items-center justify-center text-[9px] font-bold text-[#167f78]">
                          {task.assignedTo.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-[10px] text-[#667482] truncate">{task.assignedTo.name}</span>
                      </div>
                    )}

                    {(task.checklistItems?.length ?? 0) > 0 && (
                      <div className="flex items-center gap-1 mt-0.5">
                        <CheckCircle2 className="w-3 h-3 text-gray-300" />
                        <span className="text-[10px] text-[#8492a1]">
                          {task.checklistItems.filter((c: any) => c.isCompleted).length}/{task.checklistItems.length}
                        </span>
                      </div>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
