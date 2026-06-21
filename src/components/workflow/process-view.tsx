"use client";

import { useState, useEffect } from "react";
import {
  ChevronDown, ChevronRight, Plus, CheckCircle2, Circle, Clock, AlertTriangle, Minus,
  Loader2, ArrowUp, ArrowDown, Pencil, Trash2, MoreHorizontal, Check, X, FolderOpen
} from "lucide-react";
import { cn, statusColor, fmtDate, isOverdue } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TASK_STATUS_LABELS } from "@/types";
import {
  createTask, createStageInstance,
  updateStageInstance, deleteStageInstance, reorderStageInstance,
  renameSubworkflow, deleteSubworkflow,
  reorderTask
} from "@/server/actions/tasks";
import { toast } from "sonner";

function taskIcon(status: string) {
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

interface ProcessViewProps {
  folder: any;
  users: User[];
  templates: Template[];
  editMode: boolean;
  searchQuery: string;
  filterStatus: string;
  filterAssignee: string;
  filterPriority: string;
  expandAll: boolean;
  onSelectTask: (task: any) => void;
  onRefresh: () => void;
}

export function ProcessView({
  folder, users, templates, editMode,
  searchQuery, filterStatus, filterAssignee, filterPriority, expandAll,
  onSelectTask, onRefresh,
}: ProcessViewProps) {
  const stages = folder.workflowInstance?.stageInstances ?? [];
  const workflowInstanceId = folder.workflowInstance?.id ?? "";

  const [openStages, setOpenStages] = useState<Set<string>>(() => new Set(
    stages.filter((s: any) => s.status !== "NOT_STARTED").map((s: any) => s.id)
  ));
  const [addTaskStage, setAddTaskStage] = useState<{ stageId: string; stageName: string; subworkflow?: string } | null>(null);
  const [addSubworkflowStageId, setAddSubworkflowStageId] = useState<string | null>(null);
  const [addStageOpen, setAddStageOpen] = useState(false);
  const [editingStage, setEditingStage] = useState<{ id: string; name: string; description: string } | null>(null);
  const [editingSubworkflow, setEditingSubworkflow] = useState<{ stageId: string; oldName: string; newName: string } | null>(null);
  const [deleteStageTarget, setDeleteStageTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteSubTarget, setDeleteSubTarget] = useState<{ stageId: string; name: string | null } | null>(null);

  // Sync expand all
  useEffect(() => {
    if (expandAll) setOpenStages(new Set(stages.map((s: any) => s.id)));
    else setOpenStages(new Set(stages.filter((s: any) => s.status !== "NOT_STARTED").map((s: any) => s.id)));
  }, [expandAll]);

  function toggleStage(id: string) {
    setOpenStages(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function matchesFilter(task: any) {
    if (searchQuery && !task.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (filterStatus && task.status !== filterStatus) return false;
    if (filterAssignee && task.assignedTo?.id !== filterAssignee) return false;
    if (filterPriority && task.priority !== filterPriority) return false;
    return true;
  }

  async function handleStageReorder(id: string, direction: "up" | "down") {
    try { await reorderStageInstance(id, direction, folder.id); onRefresh(); }
    catch (err: any) { toast.error(err.message); }
  }

  async function handleStageEdit() {
    if (!editingStage) return;
    try {
      await updateStageInstance(editingStage.id, { name: editingStage.name, description: editingStage.description }, folder.id);
      toast.success("Stage updated"); setEditingStage(null); onRefresh();
    } catch (err: any) { toast.error(err.message); }
  }

  async function handleStageDelete() {
    if (!deleteStageTarget) return;
    try {
      await deleteStageInstance(deleteStageTarget.id, folder.id);
      toast.success("Stage deleted"); setDeleteStageTarget(null); onRefresh();
    } catch (err: any) { toast.error(err.message); }
  }

  async function handleSubworkflowRename() {
    if (!editingSubworkflow) return;
    try {
      await renameSubworkflow(editingSubworkflow.stageId, editingSubworkflow.oldName, editingSubworkflow.newName, folder.id);
      toast.success("Subworkflow renamed"); setEditingSubworkflow(null); onRefresh();
    } catch (err: any) { toast.error(err.message); }
  }

  async function handleSubworkflowDelete() {
    if (!deleteSubTarget) return;
    try {
      await deleteSubworkflow(deleteSubTarget.stageId, deleteSubTarget.name, folder.id);
      toast.success("Subworkflow deleted"); setDeleteSubTarget(null); onRefresh();
    } catch (err: any) { toast.error(err.message); }
  }

  async function handleTaskReorder(id: string, direction: "up" | "down") {
    try { await reorderTask(id, direction, folder.id); onRefresh(); }
    catch { toast.error("Failed to reorder"); }
  }

  if (stages.length === 0) {
    return (
      <div className="text-center py-12 space-y-3 border-2 border-dashed border-gray-200 rounded-xl">
        <Circle className="w-10 h-10 text-gray-200 mx-auto" />
        <p className="font-medium text-[#8492a1]">No stages yet</p>
        <Button size="sm" className="bg-[#167f78] hover:bg-[#0d5f59] text-white gap-1" onClick={() => setAddStageOpen(true)}>
          <Plus className="w-3.5 h-3.5" /> Add Stage
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {stages.map((stage: any, si: number) => {
        const allStageTasks = stage.tasks ?? [];
        const visibleTasks = allStageTasks.filter(matchesFilter);
        const stageProgress = allStageTasks.length > 0
          ? Math.round((allStageTasks.filter((t: any) => t.status === "COMPLETED").length / allStageTasks.length) * 100)
          : 0;
        const isOpen = openStages.has(stage.id);

        const subworkflows: Record<string, any[]> = visibleTasks.reduce((acc: any, task: any) => {
          const key = task.subworkflowName ?? "__root__";
          if (!acc[key]) acc[key] = [];
          acc[key].push(task);
          return acc;
        }, {});

        const hasRoot = !!subworkflows["__root__"];
        const namedSubs = Object.keys(subworkflows).filter(k => k !== "__root__");
        const orderedSubs = [...(hasRoot ? ["__root__"] : []), ...namedSubs];

        const openIssues = allStageTasks.reduce((n: number, t: any) => n + (t._count?.issueTickets ?? 0), 0);

        return (
          <div key={stage.id} className="border border-gray-200 rounded-xl overflow-hidden bg-white">
            {/* Stage header */}
            <div className={cn("flex items-center justify-between p-3.5 bg-gray-50 hover:bg-gray-100 transition-colors", editMode && "bg-amber-50/50 hover:bg-amber-50")}>
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <button onClick={() => toggleStage(stage.id)} className="flex items-center gap-2.5 min-w-0 flex-1 text-left">
                  {isOpen ? <ChevronDown className="w-4 h-4 text-[#667482] flex-shrink-0" /> : <ChevronRight className="w-4 h-4 text-[#667482] flex-shrink-0" />}
                  <span className="text-xs text-[#8492a1] font-mono w-5 flex-shrink-0">{si + 1}.</span>
                  <span className="font-semibold text-sm text-[#17212b] truncate">{stage.name}</span>
                  <Badge className={cn("text-xs px-1.5 py-0 h-5 rounded-full font-medium flex-shrink-0", statusColor(stage.status))}>
                    {TASK_STATUS_LABELS[stage.status as keyof typeof TASK_STATUS_LABELS] ?? stage.status?.replace(/_/g, " ")}
                  </Badge>
                </button>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                <div className="hidden sm:flex items-center gap-1.5">
                  <span className="text-xs text-[#667482]">{stageProgress}%</span>
                  <div className="w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-[#167f78] rounded-full" style={{ width: `${stageProgress}%` }} />
                  </div>
                  <span className="text-xs text-[#8492a1]">{allStageTasks.filter((t: any) => t.status === "COMPLETED").length}/{allStageTasks.length}</span>
                  {openIssues > 0 && (
                    <Badge className="text-xs rounded-full bg-red-50 text-red-600 h-4 px-1.5 hidden md:inline-flex">
                      {openIssues} issue{openIssues !== 1 ? "s" : ""}
                    </Badge>
                  )}
                </div>

                {editMode && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleStageReorder(stage.id, "up")}
                      className="p-1 rounded hover:bg-gray-200 text-[#8492a1] hover:text-[#17212b] disabled:opacity-30"
                      disabled={si === 0}
                      title="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleStageReorder(stage.id, "down")}
                      className="p-1 rounded hover:bg-gray-200 text-[#8492a1] hover:text-[#17212b] disabled:opacity-30"
                      disabled={si === stages.length - 1}
                      title="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger className="p-1 rounded hover:bg-gray-200 text-[#8492a1]">
                        <MoreHorizontal className="w-3.5 h-3.5" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="text-xs">
                        <DropdownMenuItem onClick={() => setEditingStage({ id: stage.id, name: stage.name, description: stage.description ?? "" })}>
                          <Pencil className="w-3.5 h-3.5 mr-2" /> Rename Stage
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setAddSubworkflowStageId(stage.id)}>
                          <Plus className="w-3.5 h-3.5 mr-2" /> Add Subworkflow
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-red-600" onClick={() => setDeleteStageTarget({ id: stage.id, name: stage.name })}>
                          <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete Stage
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}
              </div>
            </div>

            {/* Stage body */}
            {isOpen && (
              <div className="divide-y divide-gray-50">
                {visibleTasks.length === 0 && !editMode ? (
                  <div className="px-4 py-6 text-center">
                    <p className="text-xs text-[#8492a1] mb-2">No tasks yet.</p>
                    <button className="text-xs text-[#167f78] flex items-center gap-1 mx-auto hover:underline" onClick={() => setAddTaskStage({ stageId: stage.id, stageName: stage.name })}>
                      <Plus className="w-3 h-3" /> Add Task
                    </button>
                  </div>
                ) : (
                  orderedSubs.map((subKey) => {
                    const subTasks = subworkflows[subKey] ?? [];
                    const displayName = subKey === "__root__" ? null : subKey;
                    const subIdx = namedSubs.indexOf(subKey);

                    return (
                      <div key={subKey}>
                        {/* Subworkflow header (only for named subs) */}
                        {displayName && (
                          <div className={cn("px-4 py-2 flex items-center justify-between", editMode ? "bg-amber-50/30" : "bg-gray-50/50")}>
                            <p className="text-xs font-semibold text-[#8492a1] uppercase tracking-wider">{displayName}</p>
                            <div className="flex items-center gap-2">
                              {editMode && (
                                <>
                                  <button
                                    className="text-[10px] text-[#8492a1] hover:text-[#167f78] flex items-center gap-0.5"
                                    onClick={() => setEditingSubworkflow({ stageId: stage.id, oldName: displayName, newName: displayName })}
                                  >
                                    <Pencil className="w-3 h-3" /> Rename
                                  </button>
                                  <button
                                    className="text-[10px] text-red-500 hover:text-red-700 flex items-center gap-0.5"
                                    onClick={() => setDeleteSubTarget({ stageId: stage.id, name: displayName })}
                                  >
                                    <Trash2 className="w-3 h-3" /> Delete
                                  </button>
                                </>
                              )}
                              <button
                                className="text-[10px] text-[#167f78] hover:underline flex items-center gap-0.5"
                                onClick={() => setAddTaskStage({ stageId: stage.id, stageName: stage.name, subworkflow: displayName })}
                              >
                                <Plus className="w-3 h-3" /> Add Task
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Task rows */}
                        {subTasks.map((task: any, ti: number) => {
                          const checklist = task.checklistItems ?? [];
                          const checkDone = checklist.filter((c: any) => c.isCompleted).length;
                          return (
                            <div
                              key={task.id}
                              className={cn("flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors group", displayName && "pl-8")}
                            >
                              <button onClick={() => onSelectTask({ ...task, folderId: folder.id, spaceName: folder.space?.name, folderName: folder.name, stageName: stage.name, workflowName: folder.workflowInstance?.name })} className="flex items-center gap-3 flex-1 min-w-0 text-left">
                                {taskIcon(task.status)}
                                <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-[1fr_auto_auto_auto_auto] gap-1 md:gap-3 items-center">
                                  <div className="min-w-0">
                                    <p className={cn("text-sm font-medium truncate", task.status === "COMPLETED" ? "line-through text-[#8492a1]" : "text-[#17212b]")}>
                                      {task.name}
                                    </p>
                                    {task.assignedTo && (
                                      <p className="text-xs text-[#8492a1] truncate">{task.assignedTo.name}</p>
                                    )}
                                  </div>
                                  <Badge className={cn("text-xs px-1.5 py-0 h-4 rounded-full whitespace-nowrap hidden md:inline-flex", statusColor(task.status))}>
                                    {TASK_STATUS_LABELS[task.status as keyof typeof TASK_STATUS_LABELS] ?? task.status}
                                  </Badge>
                                  {checklist.length > 0 && (
                                    <span className="text-xs text-[#8492a1] whitespace-nowrap hidden md:block">
                                      ✓ {checkDone}/{checklist.length}
                                    </span>
                                  )}
                                  <Badge className={cn("text-xs px-1.5 py-0 h-4 rounded-full whitespace-nowrap hidden md:inline-flex", statusColor(task.priority))}>
                                    {task.priority}
                                  </Badge>
                                  {task.dueDate && (
                                    <span className={cn("text-xs whitespace-nowrap hidden md:block", isOverdue(task.dueDate) && task.status !== "COMPLETED" ? "text-red-600 font-medium" : "text-[#8492a1]")}>
                                      {fmtDate(task.dueDate)}
                                    </span>
                                  )}
                                </div>
                              </button>

                              {/* Edit-mode task controls */}
                              {editMode && (
                                <div className="flex items-center gap-0.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button onClick={() => handleTaskReorder(task.id, "up")} className="p-1 rounded hover:bg-gray-200 text-[#8492a1]" disabled={ti === 0}>
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button onClick={() => handleTaskReorder(task.id, "down")} className="p-1 rounded hover:bg-gray-200 text-[#8492a1]" disabled={ti === subTasks.length - 1}>
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {/* Empty subworkflow state */}
                        {subTasks.length === 0 && displayName && (
                          <div className="pl-8 pr-4 py-3 text-xs text-[#8492a1]">
                            No tasks yet.{" "}
                            <button className="text-[#167f78] hover:underline" onClick={() => setAddTaskStage({ stageId: stage.id, stageName: stage.name, subworkflow: displayName })}>
                              Add Task
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}

                {/* Stage-level actions row */}
                <div className="px-4 py-2 flex items-center gap-4 border-t border-gray-50">
                  <button
                    className="text-xs text-[#167f78] hover:text-[#0d5f59] flex items-center gap-1 font-medium"
                    onClick={() => setAddTaskStage({ stageId: stage.id, stageName: stage.name })}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Task
                  </button>
                  {editMode && (
                    <button
                      className="text-xs text-[#667482] hover:text-[#167f78] flex items-center gap-1"
                      onClick={() => setAddSubworkflowStageId(stage.id)}
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Subworkflow
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Add Stage button */}
      <div className="flex justify-center pt-1">
        <button
          className="text-xs text-[#667482] hover:text-[#167f78] flex items-center gap-1.5 px-4 py-2.5 border border-dashed border-gray-300 rounded-xl hover:border-[#167f78] transition-colors w-full justify-center"
          onClick={() => setAddStageOpen(true)}
        >
          <Plus className="w-3.5 h-3.5" /> Add Stage
        </button>
      </div>

      {/* ── Modals ── */}
      <AddTaskModal
        open={!!addTaskStage}
        onClose={() => setAddTaskStage(null)}
        stageId={addTaskStage?.stageId ?? ""}
        stageName={addTaskStage?.stageName ?? ""}
        folderId={folder.id}
        defaultSubworkflow={addTaskStage?.subworkflow}
        users={users}
        onSuccess={onRefresh}
      />

      <AddStageModal
        open={addStageOpen}
        onClose={() => setAddStageOpen(false)}
        folderId={folder.id}
        workflowInstanceId={workflowInstanceId}
        onSuccess={onRefresh}
      />

      <AddSubworkflowModal
        open={!!addSubworkflowStageId}
        onClose={() => setAddSubworkflowStageId(null)}
        stageId={addSubworkflowStageId ?? ""}
        folderId={folder.id}
        users={users}
        onSuccess={onRefresh}
      />

      {/* Edit stage modal */}
      <Dialog open={!!editingStage} onOpenChange={(o) => !o && setEditingStage(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Rename Stage</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Stage Name *</Label>
              <Input value={editingStage?.name ?? ""} onChange={(e) => setEditingStage((s) => s ? { ...s, name: e.target.value } : s)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input value={editingStage?.description ?? ""} onChange={(e) => setEditingStage((s) => s ? { ...s, description: e.target.value } : s)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingStage(null)}>Cancel</Button>
            <Button className="bg-[#167f78] hover:bg-[#0d5f59] text-white" onClick={handleStageEdit}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit subworkflow modal */}
      <Dialog open={!!editingSubworkflow} onOpenChange={(o) => !o && setEditingSubworkflow(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Rename Subworkflow</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>New Name *</Label>
              <Input
                value={editingSubworkflow?.newName ?? ""}
                onChange={(e) => setEditingSubworkflow((s) => s ? { ...s, newName: e.target.value } : s)}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingSubworkflow(null)}>Cancel</Button>
            <Button className="bg-[#167f78] hover:bg-[#0d5f59] text-white" onClick={handleSubworkflowRename}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete stage confirm */}
      <AlertDialog open={!!deleteStageTarget} onOpenChange={(o) => !o && setDeleteStageTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete &quot;{deleteStageTarget?.name}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently delete the stage and all its tasks. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700 text-white" onClick={handleStageDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete subworkflow confirm */}
      <AlertDialog open={!!deleteSubTarget} onOpenChange={(o) => !o && setDeleteSubTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete &quot;{deleteSubTarget?.name ?? "ungrouped tasks"}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>All tasks in this subworkflow will be permanently deleted.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700 text-white" onClick={handleSubworkflowDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ── Add Stage Modal ────────────────────────────────────────────────────────────

function AddStageModal({ open, onClose, folderId, workflowInstanceId, onSuccess }: {
  open: boolean; onClose: () => void; folderId: string; workflowInstanceId: string; onSuccess: () => void;
}) {
  const [form, setForm] = useState({ name: "", description: "" });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await createStageInstance({ folderId, workflowInstanceId, name: form.name, description: form.description || undefined });
      toast.success("Stage added");
      setForm({ name: "", description: "" });
      onClose(); onSuccess();
    } catch (err: any) { toast.error(err.message); }
    finally { setSaving(false); }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Add Stage</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Stage Name *</Label>
            <Input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Site Measurement" required />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Input value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="bg-[#167f78] hover:bg-[#0d5f59] text-white" disabled={saving || !form.name}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Add Stage
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Add Subworkflow Modal ──────────────────────────────────────────────────────

function AddSubworkflowModal({ open, onClose, stageId, folderId, users, onSuccess }: {
  open: boolean; onClose: () => void; stageId: string; folderId: string; users: User[]; onSuccess: () => void;
}) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      // Create a placeholder task to establish the subworkflow group
      await createTask({ folderId, stageInstanceId: stageId, subworkflowName: name.trim(), name: `${name.trim()} — Task 1` });
      toast.success(`Subworkflow "${name}" added`);
      setName(""); onClose(); onSuccess();
    } catch (err: any) { toast.error(err.message); }
    finally { setSaving(false); }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Add Subworkflow</DialogTitle>
          <p className="text-xs text-[#667482]">A subworkflow groups related tasks inside a stage.</p>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Subworkflow Name *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Measurement Preparation" required />
          </div>
          <p className="text-xs text-[#8492a1]">A starter task will be created. You can rename or delete it after.</p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="bg-[#167f78] hover:bg-[#0d5f59] text-white" disabled={saving || !name.trim()}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Add Subworkflow
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Add Task Modal ─────────────────────────────────────────────────────────────

function AddTaskModal({ open, onClose, stageId, stageName, folderId, defaultSubworkflow, users, onSuccess }: {
  open: boolean; onClose: () => void; stageId: string; stageName: string; folderId: string;
  defaultSubworkflow?: string; users: User[]; onSuccess: () => void;
}) {
  const [form, setForm] = useState({
    name: "", description: "", priority: "MEDIUM",
    assignedToId: "", dueDate: "", subworkflowName: defaultSubworkflow ?? "",
    checklistText: "",
  });
  const [checklistItems, setChecklistItems] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(f => ({ ...f, subworkflowName: defaultSubworkflow ?? "" }));
  }, [defaultSubworkflow, open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const task = await createTask({
        folderId, stageInstanceId: stageId,
        name: form.name,
        description: form.description || undefined,
        priority: form.priority as any,
        assignedToId: form.assignedToId || undefined,
        dueDate: form.dueDate || undefined,
        subworkflowName: form.subworkflowName || undefined,
      });
      toast.success("Task added");
      setForm({ name: "", description: "", priority: "MEDIUM", assignedToId: "", dueDate: "", subworkflowName: defaultSubworkflow ?? "", checklistText: "" });
      setChecklistItems([]);
      onClose(); onSuccess();
    } catch (err: any) { toast.error(err.message ?? "Failed to add task"); }
    finally { setSaving(false); }
  }

  function addChecklistEntry() {
    if (!form.checklistText.trim()) return;
    setChecklistItems(items => [...items, form.checklistText.trim()]);
    setForm(f => ({ ...f, checklistText: "" }));
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Task</DialogTitle>
          <p className="text-xs text-[#667482]">Stage: {stageName}{form.subworkflowName ? ` › ${form.subworkflowName}` : ""}</p>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3 py-2 max-h-[70vh] overflow-y-auto">
          <div className="space-y-1.5">
            <Label>Task Name *</Label>
            <Input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Confirm site visit date" required />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} className="min-h-[60px]" placeholder="Optional details" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={form.priority} onValueChange={(v) => v != null && setForm(f => ({ ...f, priority: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Due Date</Label>
              <Input type="date" value={form.dueDate} onChange={(e) => setForm(f => ({ ...f, dueDate: e.target.value }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Assign To</Label>
              <Select value={form.assignedToId} onValueChange={(v) => v != null && setForm(f => ({ ...f, assignedToId: v }))}>
                <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Unassigned</SelectItem>
                  {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Subworkflow Group</Label>
              <Input value={form.subworkflowName} onChange={(e) => setForm(f => ({ ...f, subworkflowName: e.target.value }))} placeholder="e.g. Procurement" />
            </div>
          </div>

          {/* Quick checklist */}
          <div className="space-y-2">
            <Label>Checklist (optional)</Label>
            <div className="flex gap-2">
              <Input
                value={form.checklistText}
                onChange={(e) => setForm(f => ({ ...f, checklistText: e.target.value }))}
                placeholder="Add checklist item..."
                className="text-xs"
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addChecklistEntry(); } }}
              />
              <Button type="button" size="sm" variant="outline" className="h-9 px-2" onClick={addChecklistEntry}>
                <Plus className="w-3.5 h-3.5" />
              </Button>
            </div>
            {checklistItems.length > 0 && (
              <ul className="space-y-1">
                {checklistItems.map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-xs text-[#17212b]">
                    <Circle className="w-3 h-3 text-gray-300 flex-shrink-0" />
                    <span className="flex-1">{item}</span>
                    <button type="button" onClick={() => setChecklistItems(items => items.filter((_, j) => j !== i))} className="text-[#8492a1] hover:text-red-500">
                      <X className="w-3 h-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="bg-[#167f78] hover:bg-[#0d5f59] text-white" disabled={saving || !form.name}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Add Task
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
