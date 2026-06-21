"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronRight, Plus, CheckCircle2, Circle, Clock, AlertTriangle, Minus, Loader2, Workflow } from "lucide-react";
import { cn, statusColor, fmtDate, isOverdue } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TaskDrawer } from "./task-drawer";
import { TASK_STATUS_LABELS } from "@/types";
import { createTask, createStageInstance, assignWorkflowToFolder } from "@/server/actions/tasks";
import { toast } from "sonner";

function taskStatusIcon(status: string) {
  switch (status) {
    case "COMPLETED": return <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />;
    case "IN_PROGRESS": return <Clock className="w-4 h-4 text-blue-500 flex-shrink-0" />;
    case "BLOCKED": return <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />;
    case "WAITING": return <Minus className="w-4 h-4 text-amber-500 flex-shrink-0" />;
    default: return <Circle className="w-4 h-4 text-gray-300 flex-shrink-0" />;
  }
}

interface User { id: string; name: string }
interface Template { id: string; name: string }

interface WorkflowTreeProps {
  folder: any;
  users?: User[];
  templates?: Template[];
}

export function WorkflowTree({ folder, users = [], templates = [] }: WorkflowTreeProps) {
  const router = useRouter();
  const [openStages, setOpenStages] = useState<Set<string>>(new Set(
    folder.workflowInstance?.stageInstances
      .filter((s: any) => s.status !== "NOT_STARTED")
      .map((s: any) => s.id) ?? []
  ));
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [addTaskStage, setAddTaskStage] = useState<{ stageId: string; stageName: string; subworkflow?: string } | null>(null);
  const [addStageOpen, setAddStageOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);

  if (!folder.workflowInstance) {
    return (
      <div className="text-center py-12 space-y-3">
        <Circle className="w-10 h-10 text-gray-200 mx-auto mb-3" />
        <p className="font-medium text-[#8492a1]">No workflow assigned</p>
        <p className="text-sm text-[#8492a1]">Assign a workflow template to start tracking tasks</p>
        {templates.length > 0 && (
          <Button size="sm" className="bg-[#167f78] hover:bg-[#0d5f59] text-white gap-1 mt-2" onClick={() => setAssignOpen(true)}>
            <Workflow className="w-3.5 h-3.5" /> Assign Workflow
          </Button>
        )}
        <AssignWorkflowDialog
          open={assignOpen}
          onClose={() => setAssignOpen(false)}
          folderId={folder.id}
          templates={templates}
          onSuccess={() => router.refresh()}
        />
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

  const workflowInstanceId = folder.workflowInstance.id;

  return (
    <div className="space-y-3">
      {folder.workflowInstance.stageInstances.map((stage: any) => {
        const stageTasks = stage.tasks ?? [];
        const stageProgress = stageTasks.length > 0
          ? Math.round((stageTasks.filter((t: any) => t.status === "COMPLETED").length / stageTasks.length) * 100)
          : 0;
        const isOpen = openStages.has(stage.id);

        const subworkflows = stageTasks.reduce((acc: any, task: any) => {
          const key = task.subworkflowName ?? "Tasks";
          if (!acc[key]) acc[key] = [];
          acc[key].push(task);
          return acc;
        }, {} as Record<string, any[]>);

        const subworkflowNames = Object.keys(subworkflows);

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
                {subworkflowNames.length === 0 ? (
                  <div className="px-4 py-2.5 text-xs text-[#8492a1]">No tasks yet.</div>
                ) : (
                  subworkflowNames.map((subName) => (
                    <div key={subName}>
                      {subworkflowNames.length > 1 && (
                        <div className="px-4 py-2 bg-gray-50/50 flex items-center justify-between">
                          <p className="text-xs font-semibold text-[#8492a1] uppercase tracking-wider">{subName}</p>
                          <button
                            className="text-xs text-[#167f78] hover:underline flex items-center gap-1"
                            onClick={(e) => { e.stopPropagation(); setAddTaskStage({ stageId: stage.id, stageName: stage.name, subworkflow: subName }); }}
                          >
                            <Plus className="w-3 h-3" /> Add Task
                          </button>
                        </div>
                      )}
                      {(subworkflows[subName] as any[]).map((task) => {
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
                  ))
                )}

                {/* Add Task at stage bottom */}
                <div className="px-4 py-2.5">
                  <button
                    className="text-xs text-[#167f78] hover:text-[#0d5f59] flex items-center gap-1 font-medium"
                    onClick={() => setAddTaskStage({ stageId: stage.id, stageName: stage.name })}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Task to {stage.name}
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Add Stage button */}
      <div className="flex justify-center pt-1">
        <button
          className="text-xs text-[#667482] hover:text-[#167f78] flex items-center gap-1.5 px-4 py-2 border border-dashed border-gray-300 rounded-lg hover:border-[#167f78] transition-colors"
          onClick={() => setAddStageOpen(true)}
        >
          <Plus className="w-3.5 h-3.5" /> Add Stage
        </button>
      </div>

      {selectedTask && (
        <TaskDrawer
          task={selectedTask}
          open={!!selectedTask}
          onClose={() => setSelectedTask(null)}
          users={users}
          folderId={folder.id}
          onRefresh={() => router.refresh()}
        />
      )}

      {addTaskStage && (
        <AddTaskDialog
          open={!!addTaskStage}
          onClose={() => setAddTaskStage(null)}
          stageId={addTaskStage.stageId}
          stageName={addTaskStage.stageName}
          folderId={folder.id}
          defaultSubworkflow={addTaskStage.subworkflow}
          users={users}
          onSuccess={() => router.refresh()}
        />
      )}

      <AddStageDialog
        open={addStageOpen}
        onClose={() => setAddStageOpen(false)}
        folderId={folder.id}
        workflowInstanceId={workflowInstanceId}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}

function AddTaskDialog({ open, onClose, stageId, stageName, folderId, defaultSubworkflow, users, onSuccess }: {
  open: boolean; onClose: () => void; stageId: string; stageName: string; folderId: string;
  defaultSubworkflow?: string; users: User[]; onSuccess: () => void;
}) {
  const [form, setForm] = useState({
    name: "", description: "", priority: "MEDIUM", assignedToId: "", dueDate: "", subworkflowName: defaultSubworkflow ?? "",
  });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await createTask({
        folderId, stageInstanceId: stageId,
        name: form.name,
        description: form.description || undefined,
        priority: form.priority as any,
        assignedToId: form.assignedToId || undefined,
        dueDate: form.dueDate || undefined,
        subworkflowName: form.subworkflowName || undefined,
      });
      toast.success("Task added");
      onClose();
      onSuccess();
    } catch (err: any) {
      toast.error(err.message ?? "Failed to add task");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Task</DialogTitle>
          <p className="text-xs text-[#667482]">Stage: {stageName}</p>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Task Name *</Label>
            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Prepare quotation" required />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="min-h-[60px]" placeholder="Optional details" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={form.priority} onValueChange={(v) => v != null && setForm((f) => ({ ...f, priority: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Due Date</Label>
              <Input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Assign To</Label>
              <Select value={form.assignedToId} onValueChange={(v) => v != null && setForm((f) => ({ ...f, assignedToId: v }))}>
                <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Unassigned</SelectItem>
                  {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Subworkflow Group</Label>
              <Input value={form.subworkflowName} onChange={(e) => setForm((f) => ({ ...f, subworkflowName: e.target.value }))} placeholder="e.g. Procurement" />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="bg-[#167f78] hover:bg-[#0d5f59] text-white" disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Add Task
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AddStageDialog({ open, onClose, folderId, workflowInstanceId, onSuccess }: {
  open: boolean; onClose: () => void; folderId: string; workflowInstanceId: string; onSuccess: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await createStageInstance({ folderId, workflowInstanceId, name, description: description || undefined });
      toast.success("Stage added");
      setName("");
      setDescription("");
      onClose();
      onSuccess();
    } catch (err: any) {
      toast.error(err.message ?? "Failed to add stage");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Add Stage</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Stage Name *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Review & Sign-off" required />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="bg-[#167f78] hover:bg-[#0d5f59] text-white" disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Add Stage
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AssignWorkflowDialog({ open, onClose, folderId, templates, onSuccess }: {
  open: boolean; onClose: () => void; folderId: string; templates: Template[]; onSuccess: () => void;
}) {
  const [templateId, setTemplateId] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!templateId) return;
    setSaving(true);
    try {
      await assignWorkflowToFolder(folderId, templateId);
      toast.success("Workflow assigned");
      onClose();
      onSuccess();
    } catch (err: any) {
      toast.error(err.message ?? "Failed to assign workflow");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Assign Workflow</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Workflow Template *</Label>
            <Select value={templateId} onValueChange={(v) => v != null && setTemplateId(v)}>
              <SelectTrigger><SelectValue placeholder="Select template" /></SelectTrigger>
              <SelectContent>
                {templates.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="bg-[#167f78] hover:bg-[#0d5f59] text-white" disabled={saving || !templateId}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Assign
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
