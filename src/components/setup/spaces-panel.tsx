"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Building2, Plus, Pencil, Power, Trash2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { createSpace, updateSpace, deactivateSpace, activateSpace, deleteSpace } from "@/server/actions/spaces";

interface Space {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  color: string;
  icon: string;
  order: number;
  isActive: boolean;
  _count: { folders: number; members: number };
}

interface SpaceFormData {
  name: string;
  slug: string;
  description: string;
  color: string;
  icon: string;
  order: number;
}

const COLORS = ["#167f78", "#3b82f6", "#8b5cf6", "#f59e0b", "#ef4444", "#10b981", "#f97316", "#6366f1"];

const defaultForm: SpaceFormData = { name: "", slug: "", description: "", color: "#167f78", icon: "Building2", order: 0 };

export function SpacesPanel({ initialSpaces }: { initialSpaces: Space[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editSpace, setEditSpace] = useState<Space | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Space | null>(null);
  const [form, setForm] = useState<SpaceFormData>(defaultForm);
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditSpace(null);
    setForm(defaultForm);
    setDialogOpen(true);
  }

  function openEdit(space: Space) {
    setEditSpace(space);
    setForm({ name: space.name, slug: space.slug, description: space.description ?? "", color: space.color, icon: space.icon, order: space.order });
    setDialogOpen(true);
  }

  function slugify(name: string) {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editSpace) {
        await updateSpace(editSpace.id, form);
        toast.success("Space updated");
      } else {
        await createSpace(form);
        toast.success("Space created");
      }
      setDialogOpen(false);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message ?? "Failed to save space");
    } finally {
      setSaving(false);
    }
  }

  function handleToggleActive(space: Space) {
    startTransition(async () => {
      try {
        if (space.isActive) {
          await deactivateSpace(space.id);
          toast.success(`${space.name} deactivated`);
        } else {
          await activateSpace(space.id);
          toast.success(`${space.name} activated`);
        }
        router.refresh();
      } catch (err: any) { toast.error(err.message); }
    });
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const result = await deleteSpace(deleteTarget.id);
      if ((result as any).deactivated) {
        toast.success(`${deleteTarget.name} deactivated (has linked data)`);
      } else {
        toast.success(`${deleteTarget.name} deleted`);
      }
      setDeleteTarget(null);
      router.refresh();
    } catch (err: any) { toast.error(err.message); }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" className="h-8 bg-[#167f78] hover:bg-[#0d5f59] text-white gap-1" onClick={openCreate}>
          <Plus className="w-3.5 h-3.5" /> Add Space
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {initialSpaces.map((space) => (
          <Card key={space.id} className={cn("border-gray-200", !space.isActive && "opacity-60")}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: space.color + "20" }}>
                    <Building2 className="w-4 h-4" style={{ color: space.color }} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#17212b]">{space.name}</p>
                    <p className="text-xs text-[#8492a1]">/{space.slug} · Order {space.order}</p>
                  </div>
                </div>
                <Badge className={cn("text-xs rounded-full", space.isActive ? "bg-green-50 text-green-700" : "bg-gray-50 text-gray-500")}>
                  {space.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>

              {space.description && <p className="text-xs text-[#667482] mb-3 line-clamp-2">{space.description}</p>}

              <div className="grid grid-cols-2 gap-2 mb-3">
                <div className="bg-gray-50 rounded-lg p-2 text-center">
                  <p className="text-base font-bold text-[#17212b]">{space._count.folders}</p>
                  <p className="text-[10px] text-[#8492a1]">Folders</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-2 text-center">
                  <p className="text-base font-bold text-[#17212b]">{space._count.members}</p>
                  <p className="text-[10px] text-[#8492a1]">Members</p>
                </div>
              </div>

              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="flex-1 h-7 text-xs gap-1" onClick={() => openEdit(space)}>
                  <Pencil className="w-3 h-3" /> Edit
                </Button>
                <Button
                  size="sm" variant="outline"
                  className={cn("flex-1 h-7 text-xs gap-1", space.isActive ? "text-amber-600 border-amber-200 hover:bg-amber-50" : "text-green-600 border-green-200 hover:bg-green-50")}
                  onClick={() => handleToggleActive(space)}
                  disabled={isPending}
                >
                  <Power className="w-3 h-3" />
                  {space.isActive ? "Deactivate" : "Activate"}
                </Button>
                <Button
                  size="sm" variant="outline"
                  className="h-7 text-xs text-red-500 border-red-200 hover:bg-red-50 px-2"
                  onClick={() => setDeleteTarget(space)}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Space form dialog */}
      <Dialog open={dialogOpen} onOpenChange={(o) => !o && setDialogOpen(false)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editSpace ? "Edit Space" : "Add Space"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm((f) => ({ ...f, name, slug: editSpace ? f.slug : slugify(name) }));
                }}
                placeholder="e.g. Design Team"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Slug *</Label>
              <Input
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                placeholder="e.g. design-team"
                pattern="[a-z0-9-]+"
                required
              />
              <p className="text-[10px] text-[#8492a1]">Lowercase letters, numbers, hyphens only</p>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Optional description"
                className="min-h-[60px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Color</Label>
                <div className="flex gap-1.5 flex-wrap">
                  {COLORS.map((c) => (
                    <button
                      key={c} type="button"
                      className={cn("w-6 h-6 rounded-full border-2 transition-all", form.color === c ? "border-gray-800 scale-110" : "border-transparent")}
                      style={{ backgroundColor: c }}
                      onClick={() => setForm((f) => ({ ...f, color: c }))}
                    />
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Order</Label>
                <Input
                  type="number"
                  value={form.order}
                  onChange={(e) => setForm((f) => ({ ...f, order: Number(e.target.value) }))}
                  min={0}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-[#167f78] hover:bg-[#0d5f59] text-white" disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {editSpace ? "Save Changes" : "Create Space"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete/deactivate confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {(deleteTarget?._count.folders ?? 0) > 0 || (deleteTarget?._count.members ?? 0) > 0
                ? "This space has linked data. It will be deactivated instead of deleted."
                : "This will permanently delete the space. This cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700 text-white" onClick={handleDelete}>
              {(deleteTarget?._count.folders ?? 0) > 0 ? "Deactivate" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
