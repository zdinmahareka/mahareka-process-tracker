"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutList, LayoutGrid, Search, Filter, ChevronDown, ChevronUp,
  Plus, Pencil, Save, Loader2, BookCopy, X
} from "lucide-react";
import { cn, statusColor } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { TASK_STATUS_LABELS } from "@/types";
import { saveWorkflowAsTemplate, assignWorkflowToFolder } from "@/server/actions/tasks";
import { toast } from "sonner";
import { ProcessView } from "./process-view";
import { BoardView } from "./board-view";
import { TaskDrawer } from "./task-drawer";

interface User { id: string; name: string }
interface Template { id: string; name: string }

interface WorkflowTabProps {
  folder: any;
  users?: User[];
  templates?: Template[];
}

type ViewMode = "process" | "board";

export function WorkflowTab({ folder, users = [], templates = [] }: WorkflowTabProps) {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<ViewMode>("process");
  const [editMode, setEditMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterAssignee, setFilterAssignee] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [expandAll, setExpandAll] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false);
  const [assignWorkflowOpen, setAssignWorkflowOpen] = useState(false);

  const stages = folder.workflowInstance?.stageInstances ?? [];
  const allTasks = useMemo(() => stages.flatMap((s: any) => (s.tasks ?? []).map((t: any) => ({ ...t, stageName: s.name, stageId: s.id }))), [stages]);

  // Computed stats
  const totalTasks = allTasks.length;
  const completedCount = allTasks.filter((t: any) => t.status === "COMPLETED").length;
  const openCount = allTasks.filter((t: any) => t.status !== "COMPLETED").length;
  const blockedCount = allTasks.filter((t: any) => t.status === "BLOCKED").length;
  const progress = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;
  const now = new Date();
  const in3days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const dueSoon = allTasks.filter((t: any) => t.dueDate && t.status !== "COMPLETED" && new Date(t.dueDate) <= in3days && new Date(t.dueDate) >= now).length;
  const activeStage = stages.find((s: any) => s.status === "IN_PROGRESS") ?? stages.find((s: any) => (s.tasks ?? []).some((t: any) => t.status !== "COMPLETED"));
  const teamMembers = useMemo(() => {
    const map = new Map<string, string>();
    allTasks.forEach((t: any) => { if (t.assignedTo) map.set(t.assignedTo.id, t.assignedTo.name); });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [allTasks]);

  const hasFilters = !!(searchQuery || filterStatus || filterAssignee || filterPriority);

  function clearFilters() {
    setSearchQuery("");
    setFilterStatus("");
    setFilterAssignee("");
    setFilterPriority("");
  }

  if (!folder.workflowInstance) {
    return (
      <NoWorkflowState
        folderId={folder.id}
        templates={templates}
        open={assignWorkflowOpen}
        setOpen={setAssignWorkflowOpen}
        onSuccess={() => router.refresh()}
      />
    );
  }

  return (
    <div className="space-y-0">
      {/* Workflow header */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-bold text-[#17212b]">{folder.workflowInstance.name}</p>
              {activeStage && (
                <Badge className="text-xs rounded-full bg-blue-50 text-blue-700 px-2">
                  Active: {activeStage.name}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-4 mt-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Progress value={progress} className="w-24 h-1.5" />
                <span className="text-xs font-medium text-[#17212b]">{progress}%</span>
              </div>
              {[
                { label: "Open", value: openCount, color: "text-[#667482]" },
                { label: "Blocked", value: blockedCount, color: blockedCount > 0 ? "text-red-600" : "text-[#667482]" },
                { label: "Due Soon", value: dueSoon, color: dueSoon > 0 ? "text-amber-600" : "text-[#667482]" },
              ].map(({ label, value, color }) => (
                <div key={label} className="flex items-center gap-1">
                  <span className={cn("text-sm font-semibold", color)}>{value}</span>
                  <span className="text-xs text-[#8492a1]">{label}</span>
                </div>
              ))}
              {teamMembers.length > 0 && (
                <div className="flex items-center gap-1">
                  <div className="flex -space-x-1">
                    {teamMembers.slice(0, 4).map((m) => (
                      <div key={m.id} className="w-5 h-5 rounded-full bg-[#e2f1ef] border border-white flex items-center justify-center text-[9px] font-bold text-[#167f78]" title={m.name}>
                        {m.name.charAt(0).toUpperCase()}
                      </div>
                    ))}
                    {teamMembers.length > 4 && (
                      <div className="w-5 h-5 rounded-full bg-gray-100 border border-white flex items-center justify-center text-[9px] text-[#667482]">
                        +{teamMembers.length - 4}
                      </div>
                    )}
                  </div>
                  <span className="text-xs text-[#8492a1]">{teamMembers.length} member{teamMembers.length !== 1 ? "s" : ""}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
            <Button
              size="sm"
              variant={editMode ? "default" : "outline"}
              className={cn("h-7 text-xs gap-1", editMode ? "bg-[#17212b] text-white" : "")}
              onClick={() => setEditMode(!editMode)}
            >
              <Pencil className="w-3 h-3" />
              {editMode ? "Done Editing" : "Edit Workflow"}
            </Button>
            <Button
              size="sm" variant="outline" className="h-7 text-xs gap-1"
              onClick={() => setSaveTemplateOpen(true)}
            >
              <BookCopy className="w-3 h-3" /> Save as Template
            </Button>
          </div>
        </div>
      </div>

      {/* Action bar */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        {/* View mode toggle */}
        <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
          <button
            className={cn("flex items-center gap-1.5 px-3 py-1.5 text-xs", viewMode === "process" ? "bg-[#167f78] text-white" : "text-[#667482] hover:bg-gray-50")}
            onClick={() => setViewMode("process")}
          >
            <LayoutList className="w-3.5 h-3.5" /> Process
          </button>
          <button
            className={cn("flex items-center gap-1.5 px-3 py-1.5 text-xs border-l border-gray-200", viewMode === "board" ? "bg-[#167f78] text-white" : "text-[#667482] hover:bg-gray-50")}
            onClick={() => setViewMode("board")}
          >
            <LayoutGrid className="w-3.5 h-3.5" /> Board
          </button>
        </div>

        {/* Search */}
        <div className="relative flex-1 min-w-[160px] max-w-[280px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8492a1]" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks..."
            className="h-7 text-xs pl-7 pr-2"
          />
          {searchQuery && (
            <button className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8492a1] hover:text-[#667482]" onClick={() => setSearchQuery("")}>
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Filters */}
        <Select value={filterStatus} onValueChange={(v) => v != null && setFilterStatus(v === "ALL" ? "" : v)}>
          <SelectTrigger className="h-7 text-xs w-32"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Status</SelectItem>
            {Object.entries(TASK_STATUS_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
          </SelectContent>
        </Select>

        {users.length > 0 && (
          <Select value={filterAssignee} onValueChange={(v) => v != null && setFilterAssignee(v === "ALL" ? "" : v)}>
            <SelectTrigger className="h-7 text-xs w-32"><SelectValue placeholder="Assignee" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Anyone</SelectItem>
              {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
            </SelectContent>
          </Select>
        )}

        <Select value={filterPriority} onValueChange={(v) => v != null && setFilterPriority(v === "ALL" ? "" : v)}>
          <SelectTrigger className="h-7 text-xs w-28"><SelectValue placeholder="Priority" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Any Priority</SelectItem>
            {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>

        {hasFilters && (
          <Button size="sm" variant="ghost" className="h-7 text-xs text-[#667482] gap-1 px-2" onClick={clearFilters}>
            <X className="w-3 h-3" /> Clear
          </Button>
        )}

        {/* Expand/collapse (process view only) */}
        {viewMode === "process" && (
          <Button size="sm" variant="ghost" className="h-7 text-xs text-[#667482] gap-1 px-2 ml-auto" onClick={() => setExpandAll(!expandAll)}>
            {expandAll ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {expandAll ? "Collapse All" : "Expand All"}
          </Button>
        )}
      </div>

      {/* Views */}
      {viewMode === "process" ? (
        <ProcessView
          folder={folder}
          users={users}
          templates={templates}
          editMode={editMode}
          searchQuery={searchQuery}
          filterStatus={filterStatus}
          filterAssignee={filterAssignee}
          filterPriority={filterPriority}
          expandAll={expandAll}
          onSelectTask={(task) => setSelectedTask(task)}
          onRefresh={() => router.refresh()}
        />
      ) : (
        <BoardView
          allTasks={allTasks}
          searchQuery={searchQuery}
          filterAssignee={filterAssignee}
          filterPriority={filterPriority}
          onSelectTask={(task) => setSelectedTask(task)}
        />
      )}

      {/* Task drawer */}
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

      {/* Save as template dialog */}
      <SaveTemplateDialog
        open={saveTemplateOpen}
        onClose={() => setSaveTemplateOpen(false)}
        workflowInstanceId={folder.workflowInstance?.id ?? ""}
        defaultName={`${folder.workflowInstance?.name ?? "Workflow"} (copy)`}
        spaces={[]}
      />
    </div>
  );
}

function NoWorkflowState({ folderId, templates, open, setOpen, onSuccess }: {
  folderId: string; templates: any[]; open: boolean; setOpen: (o: boolean) => void; onSuccess: () => void;
}) {
  const [templateId, setTemplateId] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!templateId) return;
    setSaving(true);
    try {
      await assignWorkflowToFolder(folderId, templateId);
      toast.success("Workflow assigned");
      setOpen(false);
      onSuccess();
    } catch (err: any) { toast.error(err.message); }
    finally { setSaving(false); }
  }

  return (
    <div className="text-center py-16 space-y-4">
      <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mx-auto">
        <LayoutList className="w-6 h-6 text-gray-400" />
      </div>
      <div>
        <p className="font-semibold text-[#17212b]">No workflow yet</p>
        <p className="text-sm text-[#8492a1] mt-1">Choose a template or create a custom workflow</p>
      </div>
      {templates.length > 0 && (
        <Button className="bg-[#167f78] hover:bg-[#0d5f59] text-white gap-1" onClick={() => setOpen(true)}>
          <Plus className="w-4 h-4" /> Use Template
        </Button>
      )}

      <Dialog open={open} onOpenChange={(o) => !o && setOpen(false)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Assign Workflow</DialogTitle></DialogHeader>
          <form onSubmit={handleAssign} className="space-y-4 py-2">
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
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-[#167f78] hover:bg-[#0d5f59] text-white" disabled={saving || !templateId}>
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Assign
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SaveTemplateDialog({ open, onClose, workflowInstanceId, defaultName, spaces }: {
  open: boolean; onClose: () => void; workflowInstanceId: string; defaultName: string; spaces: any[];
}) {
  const [name, setName] = useState(defaultName);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await saveWorkflowAsTemplate(workflowInstanceId, name);
      toast.success("Template saved — visible in Setup › Workflows");
      onClose();
    } catch (err: any) { toast.error(err.message); }
    finally { setSaving(false); }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Save as Template</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Template Name *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <p className="text-xs text-[#8492a1]">Stages will be saved. Tasks inside stages are not copied to templates.</p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="bg-[#167f78] hover:bg-[#0d5f59] text-white" disabled={saving || !name}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              <Save className="w-3.5 h-3.5 mr-1" /> Save Template
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
