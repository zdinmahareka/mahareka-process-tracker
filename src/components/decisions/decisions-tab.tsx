"use client";

import { useState } from "react";
import { Plus, ClipboardList, Loader2, TrendingUp, Clock, Star } from "lucide-react";
import { cn, statusColor, fmtDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DECISION_STATUS_LABELS } from "@/types";
import { createDecision, approveDecision } from "@/server/actions/decisions";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

interface DecisionsTabProps {
  decisions: any[];
  folderId: string;
  spaceId: string;
  spaceName: string;
  folderName: string;
}

export function DecisionsTab({ decisions, folderId, spaceId, spaceName, folderName }: DecisionsTabProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const router = useRouter();

  return (
    <div className="space-y-4">
      <div className="bg-[#edf8f6] border border-[#167f78]/20 rounded-lg p-3">
        <p className="text-xs text-[#0d5f59]">
          <span className="font-semibold">{spaceName}</span> → <span className="font-semibold">{folderName}</span>
          <span className="ml-2 text-[#667482]">Final answers and approvals for this folder</span>
        </p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-[#667482]">{decisions.length} decision{decisions.length !== 1 ? "s" : ""}</span>
        <Button size="sm" className="h-8 bg-[#167f78] hover:bg-[#0d5f59] text-white gap-1" onClick={() => setCreateOpen(true)}>
          <Plus className="w-3.5 h-3.5" />
          Log Decision
        </Button>
      </div>

      {decisions.length === 0 ? (
        <div className="text-center py-10">
          <ClipboardList className="w-10 h-10 text-gray-200 mx-auto mb-3" />
          <p className="font-medium text-[#8492a1]">No decisions logged yet</p>
          <p className="text-xs text-[#8492a1] mt-1">Log final answers, approvals, and key decisions here</p>
        </div>
      ) : (
        <div className="space-y-2">
          {decisions.map((dec) => (
            <div key={dec.id} className="bg-white border border-gray-200 rounded-lg p-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#17212b]">{dec.title}</p>
                  {dec.issue && (
                    <p className="text-xs text-[#8492a1] mt-0.5">
                      Related: <span className="font-medium">{dec.issue.ticketNumber}</span> — {dec.issue.title}
                    </p>
                  )}
                  {dec.description && (
                    <p className="text-xs text-[#667482] mt-1.5 line-clamp-2">{dec.description}</p>
                  )}
                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    {dec.costImpact && (
                      <div className="flex items-center gap-1 text-xs text-[#667482]">
                        <TrendingUp className="w-3 h-3" />
                        <span>Cost: {dec.costImpact}</span>
                      </div>
                    )}
                    {dec.timeImpact && (
                      <div className="flex items-center gap-1 text-xs text-[#667482]">
                        <Clock className="w-3 h-3" />
                        <span>Time: {dec.timeImpact}</span>
                      </div>
                    )}
                    {dec.qualityImpact && (
                      <div className="flex items-center gap-1 text-xs text-[#667482]">
                        <Star className="w-3 h-3" />
                        <span>Quality: {dec.qualityImpact}</span>
                      </div>
                    )}
                  </div>
                  {dec.approvedBy && (
                    <p className="text-xs text-[#8492a1] mt-1.5">
                      {dec.status === "APPROVED" ? "Approved by" : "By"}: <span className="font-medium">{dec.approvedBy.name}</span>
                      {dec.decisionDate && ` · ${fmtDate(dec.decisionDate)}`}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2 flex-shrink-0">
                  <Badge className={cn("text-xs rounded-full px-2 py-0.5 font-medium", statusColor(dec.status))}>
                    {DECISION_STATUS_LABELS[dec.status as keyof typeof DECISION_STATUS_LABELS] ?? dec.status}
                  </Badge>
                  {dec.status === "PENDING" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 text-xs px-2 border-green-300 text-green-700 hover:bg-green-50"
                      onClick={async () => {
                        try {
                          await approveDecision(dec.id);
                          toast.success("Decision approved");
                          router.refresh();
                        } catch { toast.error("Failed"); }
                      }}
                    >
                      Approve
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <CreateDecisionDialog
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

function CreateDecisionDialog({ open, onClose, folderId, spaceId, spaceName, folderName }: any) {
  const router = useRouter();
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: { title: "", description: "", costImpact: "", timeImpact: "", qualityImpact: "" },
  });

  async function onSubmit(data: any) {
    try {
      await createDecision({ ...data, folderId, spaceId, decisionDate: new Date().toISOString() });
      toast.success("Decision logged");
      reset();
      onClose();
      router.refresh();
    } catch { toast.error("Failed to log decision"); }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Log Decision</DialogTitle>
          <p className="text-xs text-[#667482]">{spaceName} → {folderName}</p>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Decision Title *</Label>
            <Input placeholder="e.g. Approved tile substitution" {...register("title", { required: true })} />
          </div>
          <div className="space-y-1.5">
            <Label>Description / Details</Label>
            <Textarea placeholder="What was decided and why?" {...register("description")} className="min-h-[100px]" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Cost Impact</Label>
              <Input placeholder="e.g. -RM8,500" {...register("costImpact")} />
            </div>
            <div className="space-y-1.5">
              <Label>Time Impact</Label>
              <Input placeholder="e.g. +3 days" {...register("timeImpact")} />
            </div>
            <div className="space-y-1.5">
              <Label>Quality Impact</Label>
              <Input placeholder="e.g. No change" {...register("qualityImpact")} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="bg-[#167f78] hover:bg-[#0d5f59] text-white" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Log Decision
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
