"use client";

import { useState, useTransition } from "react";
import { Plus, AlertCircle, Filter, Loader2 } from "lucide-react";
import { cn, statusColor, fmtDate, avatarInitials } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ISSUE_TYPE_LABELS, ISSUE_STATUS_LABELS, PRIORITY_LABELS } from "@/types";
import { createIssue, updateIssueStatus } from "@/server/actions/issues";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

interface IssuesTabProps {
  issues: any[];
  folderId: string;
  spaceId: string;
  spaceName: string;
  folderName: string;
}

export function IssuesTab({ issues, folderId, spaceId, spaceName, folderName }: IssuesTabProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [filter, setFilter] = useState("ALL");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const filtered = filter === "ALL" ? issues : issues.filter(i => i.status === filter);

  return (
    <div className="space-y-4">
      {/* Context strip */}
      <div className="bg-[#edf8f6] border border-[#167f78]/20 rounded-lg p-3">
        <p className="text-xs text-[#0d5f59]">
          <span className="font-semibold">{spaceName}</span> → <span className="font-semibold">{folderName}</span>
          <span className="ml-2 text-[#667482]">Issues belong to this folder only</span>
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Select defaultValue="ALL" onValueChange={setFilter}>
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
          {filtered.map((issue) => (
            <div key={issue.id} className="bg-white border border-gray-200 rounded-lg p-3.5 hover:shadow-sm transition-shadow">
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
                    {issue.dueDate && (
                      <span className="text-xs text-[#8492a1]">{fmtDate(issue.dueDate)}</span>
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
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <CreateIssueDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        folderId={folderId}
        spaceId={spaceId}
        spaceName={spaceName}
        folderName={folderName}
      />
    </div>
  );
}

function CreateIssueDialog({ open, onClose, folderId, spaceId, spaceName, folderName }: any) {
  const router = useRouter();
  const { register, handleSubmit, setValue, reset, formState: { isSubmitting } } = useForm({
    defaultValues: { title: "", description: "", issueType: "ISSUE", priority: "MEDIUM" },
  });

  async function onSubmit(data: any) {
    try {
      await createIssue({ ...data, folderId, spaceId });
      toast.success("Issue created");
      reset();
      onClose();
      router.refresh();
    } catch { toast.error("Failed to create issue"); }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Raise Issue Ticket</DialogTitle>
          <p className="text-xs text-[#667482]">{spaceName} → {folderName}</p>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Issue Title *</Label>
            <Input placeholder="Describe the issue briefly" {...register("title", { required: true })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select defaultValue="ISSUE" onValueChange={(v) => setValue("issueType", v)}>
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
              <Select defaultValue="MEDIUM" onValueChange={(v) => setValue("priority", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PRIORITY_LABELS).map(([v, l]) => (
                    <SelectItem key={v} value={v}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea placeholder="Detailed description..." {...register("description")} className="min-h-[100px]" />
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
