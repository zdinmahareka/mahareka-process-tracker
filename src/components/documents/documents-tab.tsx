"use client";

import { useState } from "react";
import { Plus, FileText, Download, Loader2, Upload } from "lucide-react";
import { cn, fmtDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DOCUMENT_CATEGORY_LABELS } from "@/types";
import { createDocument } from "@/server/actions/documents";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

interface DocumentsTabProps {
  documents: any[];
  folderId: string;
}

const categoryColors: Record<string, string> = {
  QUOTATION: "bg-blue-50 text-blue-700",
  INVOICE: "bg-green-50 text-green-700",
  CONTRACT_LOA: "bg-violet-50 text-violet-700",
  DRAWING: "bg-teal-50 text-teal-700",
  SITE_PHOTO: "bg-orange-50 text-orange-700",
  CLIENT_APPROVAL: "bg-green-50 text-green-700",
  SUBCON_QUOTATION: "bg-blue-50 text-blue-700",
  MATERIAL_REFERENCE: "bg-amber-50 text-amber-700",
  PROGRESS_CLAIM: "bg-indigo-50 text-indigo-700",
  HANDOVER_DOCUMENT: "bg-teal-50 text-teal-700",
  DEFECT_PHOTO: "bg-red-50 text-red-700",
  OTHER: "bg-gray-50 text-gray-600",
};

export function DocumentsTab({ documents, folderId }: DocumentsTabProps) {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [filterCategory, setFilterCategory] = useState("ALL");

  const filtered = filterCategory === "ALL"
    ? documents
    : documents.filter(d => d.category === filterCategory);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Select defaultValue="ALL" onValueChange={setFilterCategory}>
            <SelectTrigger className="h-8 text-xs w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Categories</SelectItem>
              {Object.entries(DOCUMENT_CATEGORY_LABELS).map(([v, l]) => (
                <SelectItem key={v} value={v}>{l}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-xs text-[#667482]">{filtered.length} document{filtered.length !== 1 ? "s" : ""}</span>
        </div>
        <Button size="sm" className="h-8 bg-[#167f78] hover:bg-[#0d5f59] text-white gap-1" onClick={() => setUploadOpen(true)}>
          <Upload className="w-3.5 h-3.5" />
          Upload
        </Button>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-10">
          <FileText className="w-10 h-10 text-gray-200 mx-auto mb-3" />
          <p className="font-medium text-[#8492a1]">No documents yet</p>
          <p className="text-xs text-[#8492a1] mt-1">Upload drawings, contracts, site photos, and more</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {filtered.map((doc) => (
            <div key={doc.id} className="bg-white border border-gray-200 rounded-lg p-3 flex items-start gap-3 hover:shadow-sm transition-shadow">
              <div className="w-9 h-9 rounded-lg bg-gray-50 flex items-center justify-center flex-shrink-0">
                <FileText className="w-4 h-4 text-[#667482]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#17212b] truncate">{doc.name}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <Badge className={cn("text-xs rounded-full px-1.5 py-0 h-4", categoryColors[doc.category] ?? "bg-gray-50 text-gray-600")}>
                    {DOCUMENT_CATEGORY_LABELS[doc.category as keyof typeof DOCUMENT_CATEGORY_LABELS] ?? doc.category}
                  </Badge>
                  <span className="text-xs text-[#8492a1]">v{doc.version}</span>
                  {doc.uploadedBy && <span className="text-xs text-[#8492a1]">{doc.uploadedBy.name}</span>}
                  <span className="text-xs text-[#8492a1]">{fmtDate(doc.createdAt)}</span>
                </div>
                {doc.description && (
                  <p className="text-xs text-[#8492a1] mt-1 truncate">{doc.description}</p>
                )}
                <div className="flex items-center gap-2 mt-1 text-xs text-[#667482]">
                  {doc.task && <span>Task: {doc.task.name}</span>}
                  {doc.issue && <span>Issue: {doc.issue.ticketNumber}</span>}
                  {doc.decision && <span>Decision: {doc.decision.title}</span>}
                </div>
              </div>
              {doc.fileUrl && (
                <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer" className="flex-shrink-0">
                  <Button variant="ghost" size="icon" className="h-7 w-7">
                    <Download className="w-3.5 h-3.5" />
                  </Button>
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      <UploadDocumentDialog
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        folderId={folderId}
      />
    </div>
  );
}

function UploadDocumentDialog({ open, onClose, folderId }: any) {
  const router = useRouter();
  const { register, handleSubmit, setValue, reset, formState: { isSubmitting } } = useForm({
    defaultValues: { name: "", category: "OTHER", description: "", fileUrl: "" },
  });

  async function onSubmit(data: any) {
    try {
      await createDocument({ ...data, folderId });
      toast.success("Document saved");
      reset();
      onClose();
      router.refresh();
    } catch { toast.error("Failed to save document"); }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Document</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Document Name *</Label>
            <Input placeholder="e.g. Floor Plan v3.pdf" {...register("name", { required: true })} />
          </div>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select defaultValue="OTHER" onValueChange={(v) => setValue("category", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(DOCUMENT_CATEGORY_LABELS).map(([v, l]) => (
                  <SelectItem key={v} value={v}>{l}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>File URL / Link</Label>
            <Input placeholder="https://..." {...register("fileUrl")} />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Input placeholder="Brief description" {...register("description")} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="bg-[#167f78] hover:bg-[#0d5f59] text-white" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Save Document
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
