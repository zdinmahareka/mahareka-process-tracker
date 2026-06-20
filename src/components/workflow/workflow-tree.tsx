"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Plus, CheckCircle2, Circle, Clock, AlertTriangle, Minus } from "lucide-react";
import { cn, statusColor, fmtDate, isOverdue, avatarInitials } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { TaskDrawer } from "./task-drawer";
import { TASK_STATUS_LABELS } from "@/types";
import type { calcProgress } from "@/lib/utils";

function taskStatusIcon(status: string) {
  switch (status) {
    case "COMPLETED": return <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />;
    case "IN_PROGRESS": return <Clock className="w-4 h-4 text-blue-500 flex-shrink-0" />;
    case "BLOCKED": return <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />;
    case "WAITING": return <Minus className="w-4 h-4 text-amber-500 flex-shrink-0" />;
    default: return <Circle className="w-4 h-4 text-gray-300 flex-shrink-0" />;
  }
}

interface WorkflowTreeProps {
  folder: any;
}

export function WorkflowTree({ folder }: WorkflowTreeProps) {
  const [openStages, setOpenStages] = useState<Set<string>>(new Set(
    folder.workflowInstance?.stageInstances
      .filter((s: any) => s.status !== "NOT_STARTED")
      .map((s: any) => s.id) ?? []
  ));
  const [selectedTask, setSelectedTask] = useState<any>(null);

  if (!folder.workflowInstance) {
    return (
      <div className="text-center py-12">
        <Circle className="w-10 h-10 text-gray-200 mx-auto mb-3" />
        <p className="font-medium text-[#8492a1]">No workflow assigned</p>
        <p className="text-sm text-[#8492a1] mt-1">Create a folder with a workflow template to get started</p>
      </div>
    );
  }

  const toggleStage = (id: string) => {
    setOpenStages(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-3">
      {folder.workflowInstance.stageInstances.map((stage: any) => {
        const stageTasks = stage.tasks ?? [];
        const stageProgress = stageTasks.length > 0
          ? Math.round((stageTasks.filter((t: any) => t.status === "COMPLETED").length / stageTasks.length) * 100)
          : 0;
        const isOpen = openStages.has(stage.id);

        // Group tasks by subworkflow
        const subworkflows = stageTasks.reduce((acc: any, task: any) => {
          const key = task.subworkflowName ?? "Tasks";
          if (!acc[key]) acc[key] = [];
          acc[key].push(task);
          return acc;
        }, {} as Record<string, any[]>);

        return (
          <div key={stage.id} className="border border-gray-200 rounded-xl overflow-hidden bg-white">
            <button
              onClick={() => toggleStage(stage.id)}
              className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                {isOpen ? <ChevronDown className="w-4 h-4 text-[#667482] flex-shrink-0" /> : <ChevronRight className="w-4 h-4 text-[#667482] flex-shrink-0" />}
                <span className="font-semibold text-sm text-[#17212b]">{stage.name}</span>
                <Badge className={cn("text-xs px-1.5 py-0 h-5 rounded-full font-medium", statusColor(stage.status))}>
                  {TASK_STATUS_LABELS[stage.status as keyof typeof TASK_STATUS_LABELS] ?? stage.status.replace(/_/g, " ")}
                </Badge>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                <span className="text-xs text-[#667482]">{stageProgress}%</span>
                <div className="w-20 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-[#167f78] rounded-full" style={{ width: `${stageProgress}%` }} />
                </div>
                <span className="text-xs text-[#8492a1]">{stageTasks.filter((t: any) => t.status === "COMPLETED").length}/{stageTasks.length}</span>
              </div>
            </button>

            {isOpen && (
              <div className="divide-y divide-gray-50">
                {Object.entries(subworkflows).map(([subName, subTasks]) => (
                  <div key={subName}>
                    {Object.keys(subworkflows).length > 1 && (
                      <div className="px-4 py-2 bg-gray-50/50">
                        <p className="text-xs font-semibold text-[#8492a1] uppercase tracking-wider">{subName}</p>
                      </div>
                    )}
                    {(subTasks as any[]).map((task) => {
                      const checklist = task.checklistItems ?? [];
                      const checklistDone = checklist.filter((c: any) => c.isCompleted).length;
                      return (
                        <button
                          key={task.id}
                          onClick={() => setSelectedTask({ ...task, folderId: folder.id, spaceName: folder.space.name, folderName: folder.name, stageName: stage.name })}
                          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors text-left group"
                        >
                          {taskStatusIcon(task.status)}
                          <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-[1fr_auto_auto_auto_auto] gap-2 md:gap-4 items-center">
                            <div className="min-w-0">
                              <p className={cn("text-sm font-medium truncate", task.status === "COMPLETED" ? "line-through text-[#8492a1]" : "text-[#17212b]")}>
                                {task.name}
                              </p>
                              {task.assignedTo && (
                                <p className="text-xs text-[#8492a1] truncate">{task.assignedTo.name}</p>
                              )}
                            </div>
                            <Badge className={cn("text-xs px-1.5 py-0 h-5 rounded-full whitespace-nowrap hidden md:inline-flex", statusColor(task.status))}>
                              {TASK_STATUS_LABELS[task.status as keyof typeof TASK_STATUS_LABELS] ?? task.status.replace(/_/g, " ")}
                            </Badge>
                            {checklist.length > 0 && (
                              <span className="text-xs text-[#8492a1] whitespace-nowrap hidden md:block">
                                ✓ {checklistDone}/{checklist.length}
                              </span>
                            )}
                            <Badge className={cn("text-xs px-1.5 py-0 h-5 rounded-full whitespace-nowrap hidden md:inline-flex", statusColor(task.priority))}>
                              {task.priority}
                            </Badge>
                            {task.dueDate && (
                              <span className={cn("text-xs whitespace-nowrap hidden md:block", isOverdue(task.dueDate) && task.status !== "COMPLETED" ? "text-red-600 font-medium" : "text-[#8492a1]")}>
                                {fmtDate(task.dueDate)}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {selectedTask && (
        <TaskDrawer
          task={selectedTask}
          open={!!selectedTask}
          onClose={() => setSelectedTask(null)}
        />
      )}
    </div>
  );
}
