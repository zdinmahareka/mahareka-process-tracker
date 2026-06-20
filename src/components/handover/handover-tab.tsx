"use client";

import { useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, RefreshCw, Loader2 } from "lucide-react";
import { cn, statusColor } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { convertFolder } from "@/server/actions/folders";
import { updateChecklistItem } from "@/server/actions/tasks";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { FOLDER_STATUS_LABELS } from "@/types";

interface HandoverTabProps {
  folder: any;
  issues: any[];
  decisions: any[];
  documents: any[];
  conversionRules: any[];
  spaceTemplates: any[];
}

export function HandoverTab({ folder, issues, decisions, documents, conversionRules, spaceTemplates }: HandoverTabProps) {
  const [convertOpen, setConvertOpen] = useState(false);
  const [selectedRule, setSelectedRule] = useState<any>(null);
  const router = useRouter();

  const prevFolder = folder.previousLinks?.[0]?.previousFolder;
  const nextFolder = folder.nextLinks?.[0]?.nextFolder;
  const openIssues = issues.filter(i => !["RESOLVED", "CLOSED"].includes(i.status));
  const pendingDecisions = decisions.filter(d => d.status === "PENDING");
  const handoverItems = folder.handoverItems ?? [];
  const completedItems = handoverItems.filter((h: any) => h.isCompleted).length;

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Info note */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <p className="text-xs text-blue-700 font-medium">
          Conversion creates a new folder in the next Space. The current folder remains here as-is with status: Converted.
        </p>
      </div>

      {/* Chain */}
      <div className="grid grid-cols-3 gap-3">
        {prevFolder ? (
          <div className="border border-gray-200 rounded-lg p-3 bg-gray-50">
            <p className="text-[10px] font-bold text-[#8492a1] uppercase tracking-wider mb-1">Previous</p>
            <p className="text-sm font-semibold text-[#17212b] truncate">{prevFolder.name}</p>
            <Badge variant="outline" className="text-[10px] mt-1" style={{ color: prevFolder.space?.color }}>
              {prevFolder.space?.name}
            </Badge>
          </div>
        ) : <div className="border border-dashed border-gray-200 rounded-lg p-3 flex items-center justify-center"><p className="text-xs text-[#8492a1]">No previous folder</p></div>}

        <div className="border-2 border-[#167f78] rounded-lg p-3 bg-[#edf8f6]">
          <p className="text-[10px] font-bold text-[#0d5f59] uppercase tracking-wider mb-1">Current</p>
          <p className="text-sm font-semibold text-[#17212b] truncate">{folder.name}</p>
          <Badge className={cn("text-[10px] mt-1 rounded-full", statusColor(folder.status))}>
            {FOLDER_STATUS_LABELS[folder.status as keyof typeof FOLDER_STATUS_LABELS] ?? folder.status}
          </Badge>
        </div>

        {nextFolder ? (
          <div className="border border-gray-200 rounded-lg p-3 bg-gray-50">
            <p className="text-[10px] font-bold text-[#8492a1] uppercase tracking-wider mb-1">Next</p>
            <p className="text-sm font-semibold text-[#17212b] truncate">{nextFolder.name}</p>
            <Badge variant="outline" className="text-[10px] mt-1" style={{ color: nextFolder.space?.color }}>
              {nextFolder.space?.name}
            </Badge>
          </div>
        ) : <div className="border border-dashed border-gray-200 rounded-lg p-3 flex items-center justify-center"><p className="text-xs text-[#8492a1]">Not yet converted</p></div>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Handover checklist */}
        <Card className="border-gray-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Handover Checklist</CardTitle>
            <p className="text-xs text-[#8492a1]">{completedItems}/{handoverItems.length} complete</p>
          </CardHeader>
          <CardContent className="space-y-2">
            {handoverItems.length === 0 ? (
              <p className="text-xs text-[#8492a1]">No checklist items defined</p>
            ) : (
              handoverItems.map((item: any) => (
                <HandoverCheckItem key={item.id} item={item} />
              ))
            )}
          </CardContent>
        </Card>

        {/* Transfer summary */}
        <div className="space-y-3">
          <Card className="border-gray-200">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold">Open Issues</p>
                  <p className="text-xs text-[#8492a1]">{openIssues.length} will be flagged</p>
                </div>
                <Badge className={cn("rounded-full text-xs", openIssues.length > 0 ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700")}>
                  {openIssues.length}
                </Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold">Pending Decisions</p>
                  <p className="text-xs text-[#8492a1]">{pendingDecisions.length} need approval</p>
                </div>
                <Badge className={cn("rounded-full text-xs", pendingDecisions.length > 0 ? "bg-amber-50 text-amber-700" : "bg-green-50 text-green-700")}>
                  {pendingDecisions.length}
                </Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold">Documents</p>
                  <p className="text-xs text-[#8492a1]">{documents.length} available to transfer</p>
                </div>
                <Badge className="rounded-full text-xs bg-blue-50 text-blue-700">{documents.length}</Badge>
              </div>
            </CardContent>
          </Card>

          {/* Convert buttons */}
          {!nextFolder && conversionRules.length > 0 && (
            <div className="space-y-2">
              {conversionRules.map((rule: any) => (
                <Button
                  key={rule.id}
                  className="w-full bg-[#167f78] hover:bg-[#0d5f59] text-white gap-2"
                  onClick={() => { setSelectedRule(rule); setConvertOpen(true); }}
                >
                  <RefreshCw className="w-4 h-4" />
                  {rule.buttonLabel}
                </Button>
              ))}
            </div>
          )}

          {nextFolder && (
            <div className="border border-green-200 bg-green-50 rounded-lg p-3 text-center">
              <CheckCircle2 className="w-6 h-6 text-green-600 mx-auto mb-1" />
              <p className="text-sm font-medium text-green-700">Conversion complete</p>
              <p className="text-xs text-green-600 mt-0.5">New folder created in {nextFolder.space?.name}</p>
            </div>
          )}
        </div>
      </div>

      {selectedRule && (
        <ConvertFolderDialog
          open={convertOpen}
          onClose={() => { setConvertOpen(false); setSelectedRule(null); }}
          folder={folder}
          rule={selectedRule}
          spaceTemplates={spaceTemplates.filter((t: any) => !t.spaceId || t.spaceId === selectedRule.toSpaceId)}
        />
      )}
    </div>
  );
}

function HandoverCheckItem({ item }: { item: any }) {
  const [checked, setChecked] = useState(item.isCompleted);
  const [isPending, startTransition] = useTransition();

  return (
    <label className="flex items-center gap-2.5 cursor-pointer">
      <Checkbox
        checked={checked}
        onCheckedChange={(v) => {
          setChecked(!!v);
          startTransition(async () => {
            // Handover checklist uses a separate update
          });
        }}
        disabled={isPending}
        className="border-gray-300 data-[state=checked]:bg-[#167f78] data-[state=checked]:border-[#167f78]"
      />
      <span className={cn("text-xs", checked ? "line-through text-[#8492a1]" : "text-[#17212b]")}>{item.text}</span>
    </label>
  );
}

function ConvertFolderDialog({ open, onClose, folder, rule, spaceTemplates }: any) {
  const router = useRouter();
  const [newName, setNewName] = useState(`${folder.name} — ${rule.toSpace?.name}`);
  const [templateId, setTemplateId] = useState<string | undefined>();
  const [notes, setNotes] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleConvert() {
    startTransition(async () => {
      try {
        const result = await convertFolder({
          folderId: folder.id,
          toSpaceId: rule.toSpaceId,
          newFolderName: newName,
          templateId,
          transferNotes: notes,
        });
        toast.success("Folder converted successfully");
        onClose();
        router.push(`/folders/${result.id}`);
      } catch (e) {
        toast.error("Conversion failed");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{rule.buttonLabel}</DialogTitle>
          <p className="text-xs text-[#667482]">
            Creating a new folder in <strong>{rule.toSpace?.name}</strong>. The current folder remains here.
          </p>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="border border-gray-200 rounded-lg p-2.5 bg-gray-50">
              <p className="text-[10px] font-bold text-[#8492a1] uppercase tracking-wider">From</p>
              <p className="text-sm font-medium text-[#17212b] truncate mt-0.5">{folder.space?.name}</p>
            </div>
            <div className="border border-[#167f78] rounded-lg p-2.5 bg-[#edf8f6]">
              <p className="text-[10px] font-bold text-[#0d5f59] uppercase tracking-wider">To</p>
              <p className="text-sm font-medium text-[#17212b] truncate mt-0.5">{rule.toSpace?.name}</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>New Folder Name *</Label>
            <Input value={newName} onChange={(e) => setNewName(e.target.value)} />
          </div>

          {spaceTemplates.length > 0 && (
            <div className="space-y-1.5">
              <Label>Workflow Template (optional)</Label>
              <Select onValueChange={(v) => setTemplateId(v === "none" ? undefined : v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a workflow template" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No template</SelectItem>
                  {spaceTemplates.map((t: any) => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Notes to Next Team</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What does the next team need to know?"
              className="min-h-[80px]"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            className="bg-[#167f78] hover:bg-[#0d5f59] text-white gap-2"
            onClick={handleConvert}
            disabled={isPending || !newName.trim()}
          >
            {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            Convert Folder
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
