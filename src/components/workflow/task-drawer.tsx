"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import {
  X, CheckCircle2, Circle, Calendar, Flag, Building2, FolderOpen,
  Loader2, Plus, Trash2, Send, MessageSquare, Pencil, Check, AlertTriangle
} from "lucide-react";
import { cn, statusColor, fmtDate, isOverdue, avatarInitials } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { TASK_STATUS_LABELS } from "@/types";
import {
  updateTask, updateChecklistItem, addChecklistItem, deleteChecklistItem,
  updateChecklistItemText, deleteTask, addTaskComment
} from "@/server/actions/tasks";
import { toast } from "sonner";

interface User { id: string; name: string }

interface TaskDrawerProps {
  task: any;
  open: boolean;
  onClose: () => void;
  users?: User[];
  folderId: string;
  onRefresh: () => void;
}

export function TaskDrawer({ task, open, onClose, users = [], folderId, onRefresh }: TaskDrawerProps) {
  const [isPending, startTransition] = useTransition();
  const [localChecklist, setLocalChecklist] = useState<any[]>(task.checklistItems ?? []);
  const [localStatus, setLocalStatus] = useState(task.status);
  const [localAssignee, setLocalAssignee] = useState(task.assignedTo?.id ?? "");
  const [localPriority, setLocalPriority] = useState(task.priority ?? "MEDIUM");
  const [localDueDate, setLocalDueDate] = useState(task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : "");

  // Inline name/description edit
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(task.name);
  const [editingDesc, setEditingDesc] = useState(false);
  const [draftDesc, setDraftDesc] = useState(task.description ?? "");

  // Checklist state
  const [newChecklistText, setNewChecklistText] = useState("");
  const [addingChecklist, setAddingChecklist] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingItemText, setEditingItemText] = useState("");

  // Comment state
  const [commentText, setCommentText] = useState("");
  const [sendingComment, setSendingComment] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [localComments, setLocalComments] = useState<any[]>(task.activityLogs?.filter((l: any) => l.action === "Comment") ?? []);

  // Delete task
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const descInputRef = useRef<HTMLTextAreaElement>(null);
  const checklistInputRef = useRef<HTMLInputElement>(null);

  // Sync on task change (different task opened)
  useEffect(() => {
    setLocalChecklist(task.checklistItems ?? []);
    setLocalStatus(task.status);
    setLocalAssignee(task.assignedTo?.id ?? "");
    setLocalPriority(task.priority ?? "MEDIUM");
    setLocalDueDate(task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : "");
    setDraftName(task.name);
    setDraftDesc(task.description ?? "");
    setLocalComments(task.activityLogs?.filter((l: any) => l.action === "Comment") ?? []);
    setEditingName(false);
    setEditingDesc(false);
    setEditingItemId(null);
  }, [task.id]);

  useEffect(() => { if (editingName) nameInputRef.current?.focus(); }, [editingName]);
  useEffect(() => { if (editingDesc) descInputRef.current?.focus(); }, [editingDesc]);
  useEffect(() => { if (addingChecklist) checklistInputRef.current?.focus(); }, [addingChecklist]);

  const checkDone = localChecklist.filter((c: any) => c.isCompleted).length;

  function runUpdate(data: any) {
    startTransition(async () => {
      try {
        await updateTask(task.id, data);
        onRefresh();
      } catch { toast.error("Update failed"); }
    });
  }

  function handleStatusChange(status: string) {
    setLocalStatus(status);
    runUpdate({ status: status as any });
  }

  function handleAssignChange(id: string) {
    setLocalAssignee(id);
    runUpdate({ assignedToId: id || undefined });
    toast.success("Assigned updated");
  }

  function handlePriorityChange(priority: string) {
    setLocalPriority(priority);
    runUpdate({ priority: priority as any });
  }

  function handleDueDateChange(e: React.ChangeEvent<HTMLInputElement>) {
    setLocalDueDate(e.target.value);
    runUpdate({ dueDate: e.target.value || undefined });
  }

  async function saveName() {
    if (!draftName.trim() || draftName === task.name) { setEditingName(false); return; }
    try { await updateTask(task.id, { name: draftName }); onRefresh(); }
    catch { toast.error("Failed to rename task"); }
    setEditingName(false);
  }

  async function saveDesc() {
    try { await updateTask(task.id, { description: draftDesc || undefined }); onRefresh(); }
    catch { toast.error("Failed to save description"); }
    setEditingDesc(false);
  }

  function handleChecklistToggle(itemId: string, isCompleted: boolean) {
    setLocalChecklist(prev => prev.map((c: any) => c.id === itemId ? { ...c, isCompleted } : c));
    startTransition(async () => {
      try { await updateChecklistItem(itemId, isCompleted); }
      catch { setLocalChecklist(task.checklistItems ?? []); toast.error("Failed to update"); }
    });
  }

  async function handleAddChecklist() {
    if (!newChecklistText.trim()) return;
    const text = newChecklistText.trim();
    setNewChecklistText("");
    try {
      const item = await addChecklistItem(task.id, text);
      setLocalChecklist(prev => [...prev, { ...item, isCompleted: false }]);
      onRefresh();
    } catch { toast.error("Failed to add checklist item"); }
  }

  async function handleDeleteChecklistItem(id: string) {
    setLocalChecklist(prev => prev.filter((c: any) => c.id !== id));
    try { await deleteChecklistItem(id); onRefresh(); }
    catch { setLocalChecklist(task.checklistItems ?? []); toast.error("Failed to delete"); }
  }

  async function handleEditChecklistSave(id: string) {
    if (!editingItemText.trim()) return;
    try {
      await updateChecklistItemText(id, editingItemText.trim());
      setLocalChecklist(prev => prev.map((c: any) => c.id === id ? { ...c, text: editingItemText.trim() } : c));
      onRefresh();
    } catch { toast.error("Failed to update item"); }
    setEditingItemId(null);
  }

  async function handleSendComment() {
    if (!commentText.trim()) return;
    setSendingComment(true);
    try {
      const log = await addTaskComment(task.id, folderId, commentText.trim());
      setLocalComments(prev => [...prev, log]);
      setCommentText("");
    } catch { toast.error("Failed to add comment"); }
    finally { setSendingComment(false); }
  }

  async function handleDeleteTask() {
    setDeleting(true);
    try {
      await deleteTask(task.id);
      toast.success("Task deleted");
      onClose(); onRefresh();
    } catch (err: any) { toast.error(err.message); }
    finally { setDeleting(false); setDeleteOpen(false); }
  }

  return (
    <>
      <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
        <SheetContent side="right" className="w-full sm:w-[500px] overflow-y-auto p-0">
          {/* Header */}
          <div className="sticky top-0 bg-white z-10 border-b border-gray-100 px-5 pt-5 pb-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                {editingName ? (
                  <div className="flex items-center gap-2">
                    <Input
                      ref={nameInputRef}
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      className="h-7 text-sm font-semibold"
                      onKeyDown={(e) => { if (e.key === "Enter") saveName(); if (e.key === "Escape") { setEditingName(false); setDraftName(task.name); } }}
                    />
                    <button onClick={saveName} className="text-[#167f78] hover:text-[#0d5f59]"><Check className="w-4 h-4" /></button>
                    <button onClick={() => { setEditingName(false); setDraftName(task.name); }} className="text-[#8492a1]"><X className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <button className="text-left group flex items-start gap-1.5 w-full" onClick={() => setEditingName(true)}>
                    <SheetTitle className="text-base font-bold text-[#17212b] leading-tight text-left">{draftName}</SheetTitle>
                    <Pencil className="w-3 h-3 mt-1 text-transparent group-hover:text-[#8492a1] flex-shrink-0 transition-colors" />
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  onClick={() => setDeleteOpen(true)}
                  className="p-1.5 rounded hover:bg-red-50 text-[#8492a1] hover:text-red-500 transition-colors"
                  title="Delete task"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick status badges */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              <Badge className={cn("text-xs rounded-full px-2 py-0.5", statusColor(localStatus))}>
                {TASK_STATUS_LABELS[localStatus as keyof typeof TASK_STATUS_LABELS] ?? localStatus}
              </Badge>
              <Badge className={cn("text-xs rounded-full px-2 py-0.5", statusColor(localPriority))}>
                {localPriority}
              </Badge>
              {localDueDate && (
                <Badge className={cn("text-xs rounded-full px-2 py-0.5", isOverdue(localDueDate) && localStatus !== "COMPLETED" ? "bg-red-50 text-red-600" : "bg-gray-100 text-[#667482]")}>
                  <Calendar className="w-3 h-3 mr-1 inline" />
                  {fmtDate(localDueDate)}
                </Badge>
              )}
            </div>
          </div>

          <div className="px-5 py-4 space-y-5">
            {/* Edit fields */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8492a1]">Status</p>
                <Select value={localStatus} onValueChange={(v) => v != null && handleStatusChange(v)} disabled={isPending}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(TASK_STATUS_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8492a1]">Priority</p>
                <Select value={localPriority} onValueChange={(v) => v != null && handlePriorityChange(v)} disabled={isPending}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              {users.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8492a1]">Assign To</p>
                  <Select value={localAssignee} onValueChange={(v) => v != null && handleAssignChange(v)} disabled={isPending}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Unassigned" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Unassigned</SelectItem>
                      {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8492a1]">Due Date</p>
                <Input type="date" value={localDueDate} onChange={handleDueDateChange} className="h-8 text-xs" />
              </div>
            </div>

            {/* Context info */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              {task.spaceName && (
                <div>
                  <p className="text-[#8492a1]">Space</p>
                  <p className="font-medium text-[#17212b] truncate">{task.spaceName}</p>
                </div>
              )}
              {task.folderName && (
                <div>
                  <p className="text-[#8492a1]">Folder</p>
                  <p className="font-medium text-[#17212b] truncate">{task.folderName}</p>
                </div>
              )}
              {task.stageName && (
                <div>
                  <p className="text-[#8492a1]">Stage</p>
                  <p className="font-medium text-[#17212b] truncate">{task.stageName}</p>
                </div>
              )}
              {task.subworkflowName && (
                <div>
                  <p className="text-[#8492a1]">Subworkflow</p>
                  <p className="font-medium text-[#17212b] truncate">{task.subworkflowName}</p>
                </div>
              )}
            </div>

            <Separator />

            {/* Description */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8492a1]">Description</p>
                {!editingDesc && (
                  <button onClick={() => setEditingDesc(true)} className="text-[10px] text-[#167f78] flex items-center gap-0.5 hover:underline">
                    <Pencil className="w-3 h-3" /> Edit
                  </button>
                )}
              </div>
              {editingDesc ? (
                <div className="space-y-2">
                  <Textarea
                    ref={descInputRef}
                    value={draftDesc}
                    onChange={(e) => setDraftDesc(e.target.value)}
                    className="min-h-[80px] text-sm"
                    placeholder="Add description..."
                  />
                  <div className="flex gap-2">
                    <Button size="sm" className="h-7 text-xs bg-[#167f78] hover:bg-[#0d5f59] text-white" onClick={saveDesc}>Save</Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => { setEditingDesc(false); setDraftDesc(task.description ?? ""); }}>Cancel</Button>
                  </div>
                </div>
              ) : draftDesc ? (
                <p className="text-sm text-[#17212b] whitespace-pre-wrap">{draftDesc}</p>
              ) : (
                <button onClick={() => setEditingDesc(true)} className="text-xs text-[#8492a1] hover:text-[#167f78] italic">Add description...</button>
              )}
            </div>

            <Separator />

            {/* Checklist */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8492a1]">
                  Checklist
                  {localChecklist.length > 0 && (
                    <span className="font-normal normal-case ml-1 text-[#b0bbc5]">({checkDone}/{localChecklist.length})</span>
                  )}
                </p>
                <button onClick={() => setAddingChecklist(true)} className="text-[10px] text-[#167f78] hover:underline flex items-center gap-0.5">
                  <Plus className="w-3 h-3" /> Add Item
                </button>
              </div>

              {localChecklist.length > 0 && (
                <div className="mb-3">
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#167f78] rounded-full" style={{ width: `${(checkDone / localChecklist.length) * 100}%` }} />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                {localChecklist.map((item: any) => (
                  <div key={item.id} className="flex items-center gap-2 group">
                    <button
                      onClick={() => handleChecklistToggle(item.id, !item.isCompleted)}
                      className={cn(
                        "w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors",
                        item.isCompleted ? "bg-[#167f78] border-[#167f78]" : "border-gray-300 hover:border-[#167f78]"
                      )}
                    >
                      {item.isCompleted && <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 12 12"><path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                    </button>

                    {editingItemId === item.id ? (
                      <div className="flex items-center gap-1.5 flex-1">
                        <Input
                          value={editingItemText}
                          onChange={(e) => setEditingItemText(e.target.value)}
                          className="h-6 text-xs py-0 flex-1"
                          autoFocus
                          onKeyDown={(e) => { if (e.key === "Enter") handleEditChecklistSave(item.id); if (e.key === "Escape") setEditingItemId(null); }}
                        />
                        <button onClick={() => handleEditChecklistSave(item.id)} className="text-[#167f78]"><Check className="w-3.5 h-3.5" /></button>
                        <button onClick={() => setEditingItemId(null)} className="text-[#8492a1]"><X className="w-3.5 h-3.5" /></button>
                      </div>
                    ) : (
                      <span
                        className={cn("text-sm flex-1 cursor-pointer", item.isCompleted ? "line-through text-[#8492a1]" : "text-[#17212b]")}
                        onClick={() => { setEditingItemId(item.id); setEditingItemText(item.text); }}
                      >
                        {item.text}
                      </span>
                    )}

                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 flex-shrink-0">
                      {editingItemId !== item.id && (
                        <button onClick={() => { setEditingItemId(item.id); setEditingItemText(item.text); }} className="text-[#8492a1] hover:text-[#167f78]">
                          <Pencil className="w-3 h-3" />
                        </button>
                      )}
                      <button onClick={() => handleDeleteChecklistItem(item.id)} className="text-[#8492a1] hover:text-red-500">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {addingChecklist && (
                <div className="flex items-center gap-2 mt-2">
                  <Circle className="w-4 h-4 text-gray-300 flex-shrink-0" />
                  <Input
                    ref={checklistInputRef}
                    value={newChecklistText}
                    onChange={(e) => setNewChecklistText(e.target.value)}
                    placeholder="Add checklist item..."
                    className="h-7 text-xs flex-1"
                    onKeyDown={(e) => { if (e.key === "Enter") { handleAddChecklist(); } if (e.key === "Escape") { setAddingChecklist(false); setNewChecklistText(""); } }}
                  />
                  <button onClick={handleAddChecklist} className="text-[#167f78] hover:text-[#0d5f59]"><Check className="w-4 h-4" /></button>
                  <button onClick={() => { setAddingChecklist(false); setNewChecklistText(""); }} className="text-[#8492a1]"><X className="w-4 h-4" /></button>
                </div>
              )}
            </div>

            <Separator />

            {/* RACI */}
            {(task.raciR || task.raciA || task.raciC || task.raciI) && (
              <>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8492a1] mb-2">RACI</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: "Responsible", value: task.raciR },
                      { label: "Accountable", value: task.raciA },
                      { label: "Consulted", value: task.raciC },
                      { label: "Informed", value: task.raciI },
                    ].filter(r => r.value).map(r => (
                      <div key={r.label} className="bg-gray-50 rounded-lg p-2">
                        <p className="text-[10px] text-[#8492a1] font-semibold uppercase">{r.label}</p>
                        <p className="text-xs font-medium text-[#17212b] mt-0.5">{r.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <Separator />
              </>
            )}

            {/* Related issues */}
            {task._count?.issueTickets > 0 && (
              <>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8492a1] mb-1">Related Issues</p>
                  <p className="text-xs text-[#8492a1]">
                    {task._count.issueTickets} issue{task._count.issueTickets !== 1 ? "s" : ""} linked — view in Issues tab
                  </p>
                </div>
                <Separator />
              </>
            )}

            {/* Comments */}
            <div>
              <button
                className="w-full flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#8492a1] mb-2"
                onClick={() => setShowComments(!showComments)}
              >
                <span className="flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  Comments {localComments.length > 0 && <span className="font-normal normal-case">({localComments.length})</span>}
                </span>
                <span className="text-[#8492a1] text-[10px]">{showComments ? "▲" : "▼"}</span>
              </button>

              {showComments && (
                <div className="space-y-3">
                  {localComments.length === 0 ? (
                    <p className="text-xs text-[#8492a1] italic">No comments yet.</p>
                  ) : (
                    localComments.map((log: any) => (
                      <div key={log.id} className="flex gap-2">
                        <div className="w-6 h-6 rounded-full bg-[#e2f1ef] flex items-center justify-center text-[9px] font-bold text-[#167f78] flex-shrink-0">
                          {log.user?.name ? avatarInitials(log.user.name) : "?"}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-[11px] font-semibold text-[#17212b]">{log.user?.name ?? "Unknown"}</span>
                            <span className="text-[10px] text-[#b0bbc5]">{fmtDate(log.createdAt)}</span>
                          </div>
                          <p className="text-xs text-[#17212b] mt-0.5 whitespace-pre-wrap">{log.details}</p>
                        </div>
                      </div>
                    ))
                  )}

                  {/* New comment input */}
                  <div className="flex gap-2 pt-1">
                    <Textarea
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Add a comment..."
                      className="min-h-[60px] text-xs resize-none flex-1"
                      onKeyDown={(e) => { if (e.key === "Enter" && e.ctrlKey) handleSendComment(); }}
                    />
                  </div>
                  <Button
                    size="sm" className="h-7 text-xs bg-[#167f78] hover:bg-[#0d5f59] text-white gap-1"
                    onClick={handleSendComment}
                    disabled={sendingComment || !commentText.trim()}
                  >
                    {sendingComment ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                    Comment
                  </Button>
                </div>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Delete confirmation */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete task?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{task.name}&quot; and all its checklist items will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={handleDeleteTask}
              disabled={deleting}
            >
              {deleting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
