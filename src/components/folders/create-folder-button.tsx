"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createFolder } from "@/server/actions/folders";
import { toast } from "sonner";

const schema = z.object({
  name: z.string().min(1, "Name required"),
  folderType: z.string().default("Project"),
  client: z.string().optional(),
  dueDate: z.string().optional(),
  notes: z.string().optional(),
  templateId: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const FOLDER_TYPES = ["Project", "Lead", "Opportunity", "Design Project", "Construction Project", "After Sales", "Business Development", "Internal"];

interface Props {
  spaceId: string;
  spaceName: string;
  templates: { id: string; name: string }[];
}

export function CreateFolderButton({ spaceId, spaceName, templates }: Props) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const { register, handleSubmit, setValue, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { folderType: "Project" },
  });

  async function onSubmit(data: FormData) {
    try {
      const folder = await createFolder({ ...data, spaceId });
      toast.success("Folder created");
      reset();
      setOpen(false);
      router.push(`/folders/${folder.id}`);
    } catch (e) {
      toast.error("Failed to create folder");
    }
  }

  return (
    <>
      <Button size="sm" className="bg-[#167f78] hover:bg-[#0d5f59] text-white h-8 gap-1" onClick={() => setOpen(true)}>
        <Plus className="w-3.5 h-3.5" />
        New
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Folder in {spaceName}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Folder Name *</Label>
              <Input placeholder="e.g. Royal Chulan Design Project" {...register("name")} />
              {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Folder Type</Label>
                <Select defaultValue="Project" onValueChange={(v) => setValue("folderType", v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FOLDER_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Due Date</Label>
                <Input type="date" {...register("dueDate")} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Client / Owner</Label>
              <Input placeholder="Client or project owner name" {...register("client")} />
            </div>

            {templates.length > 0 && (
              <div className="space-y-1.5">
                <Label>Workflow Template</Label>
                <Select onValueChange={(v) => setValue("templateId", v === "none" ? undefined : v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a template (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No template</SelectItem>
                    {templates.map((t) => (
                      <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea placeholder="Any relevant notes..." {...register("notes")} className="min-h-[80px]" />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-[#167f78] hover:bg-[#0d5f59] text-white" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Create Folder
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
