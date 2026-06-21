"use client";

import { useState, useTransition } from "react";
import { Plus, AlertCircle, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { cn, statusColor, fmtDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ISSUE_TYPE_LABELS, ISSUE_STATUS_LABELS, PRIORITY_LABELS } from "@/types";
import { createIssue, updateIssueStatus, addIssueComment } from "@/server/actions/issues";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

interface User { id: string; name: string }
interface StageInstance { id: string; name: string }

interface IssuesTabProps {
  issues: any[];
  folderId: string;
  spaceId: string;
  spaceName: string;
  folderName: string;
  users?: User[];
  stageInstances?: StageInstance[];
}

export function IssuesTab({ issues, folderId, spaceId, spaceName, folderName, users = [], stageInstances = [] }: IssuesTabProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [expandedIssue, setExpandedIssue] = useState<string | null>(null);
  const [filter, setFilter] = useState("ALL");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const filtered = filter === "ALL" ? issues : issues.filter(i => i.status === filter);

  return (
    <div className="space-y-4">
      <div className="bg-[#edf8f6] border border-[#167f78]/20 rounded-lg p-3">
        <p className="text-xs text-[#0d5f59]">
          <span className="font-semibold">{spaceName}</span> → <span className="font-semibold">{folderName}</span>
          <span className="ml-2 text-[#667482]">Issues belong to this folder only</span>
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Select defaultValue="ALL" onValueChange={(v) => v != null && setFilter(v)}>
            <SelectTrigger className="h-8 text-xs w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Status</SelectItem>
              {Object.entries(ISSUE_STATUS_LABELS).map(([v, l]) => (
                <SelectItem key={v} value={v}>{l}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-xs text-[#667482]">{filtered.length} issue{filtered.length !== 1 ? "s" : ""}</span>
        </div>
        <Button size="sm" className="h-8 bg-[#167f78] hover:bg-[#0d5f59] text-white gap-1" onClick={() => setCreateOpen(true)}>
          <Plus className="w-3.5 h-3.5" />
          New Issue
        </Button>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-10">
          <AlertCircle className="w-10 h-10 text-gray-200 mx-auto mb-3" />
          <p className="font-medium text-[#8492a1]">No issues found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((issue) => {
            const isExpanded = expandedIssue === issue.id;
            return (
              <div key={issue.id} className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-sm transition-shadow">
                <div className="p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-xs font-mono text-[#8492a1]">{issue.ticketNumber}</span>
                        <Badge className={cn("text-xs rounded-full px-1.5 py-0 h-4", statusColor(issue.issueType))}>
                          {ISSUE_TYPE_LABELS[issue.issueType as keyof typeof ISSUE_TYPE_LABELS] ?? issue.issueType}
                        </Badge>
                        <Badge className={cn("text-xs rounded-full px-1.5 py-0 h-4", statusColor(issue.priority))}>
                          {issue.priority}
                        </Badge>
                      </div>
                      <p className="text-sm font-semibold text-[#17212b]">{issue.title}</p>
                      {issue.description && (
                        <p className="text-xs text-[#667482] mt-1 line-clamp-2">{issue.description}</p>
                      )}
                      <div className="flex items-center gap-3 mt-2 flex-wrap">
                        {issue.stageInstance && (
                          <span className="text-xs text-[#8492a1]">Stage: {issue.stageInstance.name}</span>
                        )}
                        {issue.responsible && (
                          <span className="text-xs text-[#667482]">→ {issue.responsible.name}</span>
                        )}
                        {issue.raisedBy && (
                          <span className="text-xs text-[#8492a1]">by {issue.raisedBy.name}</span>
                        )}
                        {issue.dueDate && (
                          <span className="text-xs text-[#8492a1]">{fmtDate(issue.dueDate)}</span>
                        )}
                        {issue._count?.comments > 0 && (
                          <span className="text-xs text-[#8492a1]">{issue._count.comments} comment{issue._count.comments !== 1 ? "s" : ""}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2 flex-shrink-0">
                      <Badge className={cn("text-xs rounded-full px-2 py-0.5 font-medium", statusColor(issue.status))}>
                        {ISSUE_STATUS_LABELS[issue.status as keyof typeof ISSUE_STATUS_LABELS] ?? issue.status}
                      </Badge>
                      {!["RESOLVED", "CLOSED"].includes(issue.status) && (
                        <Select
                          defaultValue={issue.status}
                          onValueChange={(v) => {
                            startTransition(async () => {
                              try {
                                await updateIssueStatus(issue.id, v);
                                toast.success("Issue updated");
                                router.refresh();
                              } catch { toast.error("Failed to update"); }
                            });
                          }}
                        >
                          <SelectTrigger className="h-7 text-xs w-36">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(ISSUE_STATUS_LABELS).map(([v, l]) => (
                              <SelectItem key={v} value={v}>{l}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      <button
                        className="text-xs text-[#667482] flex items-center gap-0.5 hover:text-[#167f78]"
                        onClick={() => setExpandedIssue(isExpanded ? null : issue.id)}
                      >
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        {isExpanded ? "Less" : "Comment"}
                      </button>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <IssueCommentSection issueId={issue.id} onSuccess={() => router.refresh()} />
                )}
              </div>
            );
          })}
        </div>
      )}

      <CreateIssueDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        folderId={folderId}
        spaceId={spaceId}
        spaceName={spaceName}
        folderName={folderName}
        users={users}
        stageInstances={stageInstances}
      />
    </div>
  );
}

function IssueCommentSection({ issueId, onSuccess }: { issueId: string; onSuccess: () => void }) {
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    setSaving(true);
    try {
      await addIssueComment(issueId, comment.trim());
      toast.success("Comment added");
      setComment("");
      onSuccess();
    } catch { toast.error("Failed to add comment"); }
    finally { setSaving(false); }
  }

  return (
    <div className="px-3.5 pb-3.5 pt-1 border-t border-gray-100 bg-gray-50/50">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Add a comment..."
          className="h-8 text-xs flex-1"
        />
        <Button type="submit" size="sm" className="h-8 text-xs bg-[#167f78] hover:bg-[#0d5f59] text-white" disabled={saving || !comment.trim()}>
          {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : "Post"}
        </Button>
      </form>
    </div>
  );
}

function CreateIssueDialog({ open, onClose, folderId, spaceId, spaceName, folderName, users, stageInstances }: {
  open: boolean; onClose: () => void; folderId: string; spaceId: string;
  spaceName: string; folderName: string; users: User[]; stageInstances: StageInstance[];
}) {
  const router = useRouter();
  const { register, handleSubmit, setValue, reset, formState: { isSubmitting } } = useForm({
    defaultValues: {
      title: "", description: "", issueType: "ISSUE", priority: "MEDIUM",
      stageInstanceId: "", responsibleId: "", dueDate: "", decisionNeededFrom: "",
    },
  });

  async function onSubmit(data: any) {
    try {
      await createIssue({
        ...data,
        folderId,
        spaceId,
        stageInstanceId: data.stageInstanceId || undefined,
        responsibleId: data.responsibleId || undefined,
        dueDate: data.dueDate || undefined,
      });
      toast.success("Issue created");
      reset();
      onClose();
      router.refresh();
    } catch (err: any) { toast.error(err.message ?? "Failed to create issue"); }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Raise Issue Ticket</DialogTitle>
          <p className="text-xs text-[#667482]">{spaceName} → {folderName}</p>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label>Issue Title *</Label>
            <Input placeholder="Describe the issue briefly" {...register("title", { required: true })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select defaultValue="ISSUE" onValueChange={(v) => v != null && setValue("issueType", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(ISSUE_TYPE_LABELS).map(([v, l]) => (
                    <SelectItem key={v} value={v}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select defaultValue="MEDIUM" onValueChange={(v) => v != null && setValue("priority", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PRIORITY_LABELS).map(([v, l]) => (
                    <SelectItem key={v} value={v}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {(stageInstances.length > 0 || users.length > 0) && (
            <div className="grid grid-cols-2 gap-3">
              {stageInstances.length > 0 && (
                <div className="space-y-1.5">
                  <Label>Related Stage</Label>
                  <Select defaultValue="" onValueChange={(v) => v != null && setValue("stageInstanceId", v)}>
                    <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">None</SelectItem>
                      {stageInstances.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {users.length > 0 && (
                <div className="space-y-1.5">
                  <Label>Responsible</Label>
                  <Select defaultValue="" onValueChange={(v) => v != null && setValue("responsibleId", v)}>
                    <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Unassigned</SelectItem>
                      {users.map((u) => (
                        <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}
          <div className="space-y-1.5">
            <Label>Due Date</Label>
            <Input type="date" {...register("dueDate")} />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea placeholder="Detailed description..." {...register("description")} className="min-h-[80px]" />
          </div>
          <div className="space-y-1.5">
            <Label>Decision Needed From</Label>
            <Input placeholder="Who needs to make a decision?" {...register("decisionNeededFrom")} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="bg-[#167f78] hover:bg-[#0d5f59] text-white" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Raise Issue
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
