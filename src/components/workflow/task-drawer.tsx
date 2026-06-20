"use client";

import { useState, useTransition } from "react";
import { X, CheckCircle2, Circle, User, Calendar, Flag, Tag, Building2, FolderOpen, Loader2 } from "lucide-react";
import { cn, statusColor, fmtDate, isOverdue, avatarInitials } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { TASK_STATUS_LABELS, PRIORITY_LABELS } from "@/types";
import { updateTask, updateChecklistItem } from "@/server/actions/tasks";
import { toast } from "sonner";

interface TaskDrawerProps {
  task: any;
  open: boolean;
  onClose: () => void;
}

export function TaskDrawer({ task, open, onClose }: TaskDrawerProps) {
  const [isPending, startTransition] = useTransition();
  const [localChecklist, setLocalChecklist] = useState(task.checklistItems ?? []);

  function handleStatusChange(status: string) {
    startTransition(async () => {
      try {
        await updateTask(task.id, { status: status as any });
        toast.success("Task updated");
      } catch {
        toast.error("Failed to update task");
      }
    });
  }

  function handleChecklistToggle(itemId: string, isCompleted: boolean) {
    setLocalChecklist((prev: any[]) =>
      prev.map((c: any) => c.id === itemId ? { ...c, isCompleted } : c)
    );
    startTransition(async () => {
      try {
        await updateChecklistItem(itemId, isCompleted);
      } catch {
        setLocalChecklist(task.checklistItems ?? []);
        toast.error("Failed to update checklist");
      }
    });
  }

  const checkDone = localChecklist.filter((c: any) => c.isCompleted).length;

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full sm:w-[460px] overflow-y-auto">
        <SheetHeader className="pb-4">
          <div className="flex items-start justify-between gap-3">
            <SheetTitle className="text-base font-bold text-[#17212b] leading-tight">{task.name}</SheetTitle>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Badge className={cn("text-xs rounded-full px-2 py-0.5 font-medium", statusColor(task.status))}>
              {TASK_STATUS_LABELS[task.status as keyof typeof TASK_STATUS_LABELS] ?? task.status}
            </Badge>
            <Badge className={cn("text-xs rounded-full px-2 py-0.5 font-medium", statusColor(task.priority))}>
              {PRIORITY_LABELS[task.priority as keyof typeof PRIORITY_LABELS] ?? task.priority}
            </Badge>
          </div>
        </SheetHeader>

        <div className="space-y-5">
          {/* Update status */}
          <div>
            <p className="text-xs font-semibold text-[#667482] uppercase tracking-wider mb-2">Update Status</p>
            <Select defaultValue={task.status} onValueChange={handleStatusChange} disabled={isPending}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(TASK_STATUS_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator />

          {/* Context */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-0.5">
              <p className="text-xs text-[#8492a1]">Space</p>
              <div className="flex items-center gap-1">
                <Building2 className="w-3 h-3 text-[#667482]" />
                <p className="text-xs font-medium text-[#17212b] truncate">{task.spaceName}</p>
              </div>
            </div>
            <div className="space-y-0.5">
              <p className="text-xs text-[#8492a1]">Folder</p>
              <div className="flex items-center gap-1">
                <FolderOpen className="w-3 h-3 text-[#667482]" />
                <p className="text-xs font-medium text-[#17212b] truncate">{task.folderName}</p>
              </div>
            </div>
            <div className="space-y-0.5">
              <p className="text-xs text-[#8492a1]">Stage</p>
              <p className="text-xs font-medium text-[#17212b]">{task.stageName}</p>
            </div>
            {task.subworkflowName && (
              <div className="space-y-0.5">
                <p className="text-xs text-[#8492a1]">Subworkflow</p>
                <p className="text-xs font-medium text-[#17212b]">{task.subworkflowName}</p>
              </div>
            )}
            {task.assignedTo && (
              <div className="space-y-0.5">
                <p className="text-xs text-[#8492a1]">Assigned to</p>
                <div className="flex items-center gap-1.5">
                  <div className="w-5 h-5 rounded-full bg-[#e2f1ef] flex items-center justify-center text-[10px] font-bold text-[#167f78]">
                    {avatarInitials(task.assignedTo.name)}
                  </div>
                  <p className="text-xs font-medium text-[#17212b]">{task.assignedTo.name}</p>
                </div>
              </div>
            )}
            {task.dueDate && (
              <div className="space-y-0.5">
                <p className="text-xs text-[#8492a1]">Due Date</p>
                <div className={cn("flex items-center gap-1", isOverdue(task.dueDate) && task.status !== "COMPLETED" ? "text-red-600" : "text-[#17212b]")}>
                  <Calendar className="w-3 h-3" />
                  <p className="text-xs font-medium">{fmtDate(task.dueDate)}</p>
                </div>
              </div>
            )}
          </div>

          {task.description && (
            <>
              <Separator />
              <div>
                <p className="text-xs font-semibold text-[#667482] uppercase tracking-wider mb-2">Description</p>
                <p className="text-sm text-[#17212b] leading-relaxed whitespace-pre-wrap">{task.description}</p>
              </div>
            </>
          )}

          {/* Checklist */}
          {localChecklist.length > 0 && (
            <>
              <Separator />
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-[#667482] uppercase tracking-wider">Checklist</p>
                  <span className="text-xs text-[#8492a1]">{checkDone}/{localChecklist.length}</span>
                </div>
                <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden mb-3">
                  <div
                    className="h-full bg-[#167f78] rounded-full"
                    style={{ width: localChecklist.length > 0 ? `${(checkDone / localChecklist.length) * 100}%` : "0%" }}
                  />
                </div>
                <div className="space-y-2">
                  {localChecklist.map((item: any) => (
                    <label key={item.id} className="flex items-center gap-2.5 cursor-pointer group">
                      <div
                        onClick={() => handleChecklistToggle(item.id, !item.isCompleted)}
                        className={cn(
                          "w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors",
                          item.isCompleted
                            ? "bg-[#167f78] border-[#167f78]"
                            : "border-gray-300 group-hover:border-[#167f78]"
                        )}
                      >
                        {item.isCompleted && <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 12 12"><path d="M10 3L5 8.5 2 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>}
                      </div>
                      <span className={cn("text-sm", item.isCompleted ? "line-through text-[#8492a1]" : "text-[#17212b]")}>
                        {item.text}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* RACI */}
          {(task.raciR || task.raciA || task.raciC || task.raciI) && (
            <>
              <Separator />
              <div>
                <p className="text-xs font-semibold text-[#667482] uppercase tracking-wider mb-2">RACI</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: "Responsible", value: task.raciR },
                    { label: "Accountable", value: task.raciA },
                    { label: "Consulted", value: task.raciC },
                    { label: "Informed", value: task.raciI },
                  ].filter(r => r.value).map(r => (
                    <div key={r.label} className="bg-gray-50 rounded-lg p-2.5">
                      <p className="text-[10px] text-[#8492a1] font-semibold uppercase">{r.label}</p>
                      <p className="text-xs font-medium text-[#17212b] mt-0.5">{r.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Related issues */}
          {task._count?.issueTickets > 0 && (
            <>
              <Separator />
              <div>
                <p className="text-xs font-semibold text-[#667482] uppercase tracking-wider mb-1">
                  Related Issues ({task._count.issueTickets})
                </p>
                <p className="text-xs text-[#8492a1]">View issue tickets in the Issues tab</p>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
