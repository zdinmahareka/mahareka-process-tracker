"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Pencil, Power, UserPlus, X, Loader2 } from "lucide-react";
import { cn, avatarInitials, statusColor } from "@/lib/utils";
import { toast } from "sonner";
import { createUser, updateUser, deactivateUser, activateUser, assignUserToSpace, removeUserFromSpace } from "@/server/actions/users";

const ROLES = [
  { value: "ADMIN", label: "Admin" },
  { value: "DIRECTOR", label: "Director" },
  { value: "PROJECT_MANAGER", label: "Project Manager" },
  { value: "SALES", label: "Sales" },
  { value: "DESIGNER", label: "Designer" },
  { value: "SITE_SUPERVISOR", label: "Site Supervisor" },
  { value: "QS", label: "QS" },
  { value: "VIEWER", label: "Viewer" },
];

interface SpaceMember { spaceId: string; isLead: boolean; canCreateFolder: boolean; canApproveHandover: boolean; canArchive: boolean; space: { id: string; name: string; color: string } }
interface User { id: string; name: string; email: string; role: string; isActive: boolean; spaceMembers: SpaceMember[] }
interface Space { id: string; name: string; color: string }

export function TeamPanel({ initialUsers, spaces }: { initialUsers: User[]; spaces: Space[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [userDialog, setUserDialog] = useState<"create" | "edit" | null>(null);
  const [editTarget, setEditTarget] = useState<User | null>(null);
  const [assignDialog, setAssignDialog] = useState<User | null>(null);

  const [form, setForm] = useState({ name: "", email: "", role: "PROJECT_MANAGER", password: "" });
  const [assignForm, setAssignForm] = useState({ spaceId: "", isLead: false, canCreateFolder: true, canApproveHandover: false, canArchive: false });
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditTarget(null);
    setForm({ name: "", email: "", role: "PROJECT_MANAGER", password: "" });
    setUserDialog("create");
  }

  function openEdit(user: User) {
    setEditTarget(user);
    setForm({ name: user.name, email: user.email, role: user.role, password: "" });
    setUserDialog("edit");
  }

  function openAssign(user: User) {
    setAssignDialog(user);
    setAssignForm({ spaceId: "", isLead: false, canCreateFolder: true, canApproveHandover: false, canArchive: false });
  }

  async function handleUserSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (userDialog === "create") {
        await createUser(form as any);
        toast.success("User created");
      } else if (editTarget) {
        await updateUser(editTarget.id, { name: form.name, email: form.email, role: form.role });
        toast.success("User updated");
      }
      setUserDialog(null);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message ?? "Failed to save user");
    } finally {
      setSaving(false);
    }
  }

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!assignDialog || !assignForm.spaceId) return;
    setSaving(true);
    try {
      await assignUserToSpace({ userId: assignDialog.id, ...assignForm });
      toast.success("User assigned to space");
      setAssignDialog(null);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message ?? "Failed to assign");
    } finally {
      setSaving(false);
    }
  }

  function handleToggleActive(user: User) {
    startTransition(async () => {
      try {
        if (user.isActive) {
          await deactivateUser(user.id);
          toast.success(`${user.name} deactivated`);
        } else {
          await activateUser(user.id);
          toast.success(`${user.name} activated`);
        }
        router.refresh();
      } catch (err: any) { toast.error(err.message); }
    });
  }

  function handleRemoveFromSpace(userId: string, spaceId: string, spaceName: string) {
    startTransition(async () => {
      try {
        await removeUserFromSpace(userId, spaceId);
        toast.success(`Removed from ${spaceName}`);
        router.refresh();
      } catch (err: any) { toast.error(err.message); }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" className="h-8 bg-[#167f78] hover:bg-[#0d5f59] text-white gap-1" onClick={openCreate}>
          <Plus className="w-3.5 h-3.5" /> Add User
        </Button>
      </div>

      <div className="space-y-2">
        {initialUsers.map((user) => (
          <Card key={user.id} className={cn("border-gray-200", !user.isActive && "opacity-60")}>
            <CardContent className="p-3.5">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-[#e2f1ef] flex items-center justify-center text-sm font-bold text-[#167f78] flex-shrink-0">
                  {avatarInitials(user.name)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <p className="text-sm font-semibold text-[#17212b]">{user.name}</p>
                    <Badge className={cn("text-xs rounded-full px-1.5 py-0 h-4", statusColor(user.role))}>
                      {ROLES.find(r => r.value === user.role)?.label ?? user.role}
                    </Badge>
                    <Badge className={cn("text-xs rounded-full px-1.5 py-0 h-4", user.isActive ? "bg-green-50 text-green-700" : "bg-gray-50 text-gray-500")}>
                      {user.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#667482]">{user.email}</p>

                  {/* Space assignments */}
                  <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                    {user.spaceMembers.map((sm) => (
                      <div key={sm.spaceId} className="flex items-center gap-0.5 group">
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 rounded-full" style={{ color: sm.space.color, borderColor: sm.space.color }}>
                          {sm.isLead ? "★ " : ""}{sm.space.name}
                        </Badge>
                        <button
                          className="opacity-0 group-hover:opacity-100 transition-opacity ml-0.5 text-gray-400 hover:text-red-500"
                          onClick={() => handleRemoveFromSpace(user.id, sm.spaceId, sm.space.name)}
                          disabled={isPending}
                          title="Remove from space"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 flex-shrink-0">
                  <Button size="sm" variant="outline" className="h-7 text-xs gap-1 px-2" onClick={() => openEdit(user)}>
                    <Pencil className="w-3 h-3" />
                  </Button>
                  <Button size="sm" variant="outline" className="h-7 text-xs gap-1 px-2 text-[#167f78] border-[#167f78]/30 hover:bg-[#edf8f6]" onClick={() => openAssign(user)}>
                    <UserPlus className="w-3 h-3" />
                  </Button>
                  <Button
                    size="sm" variant="outline"
                    className={cn("h-7 text-xs gap-1 px-2", user.isActive ? "text-amber-600 border-amber-200" : "text-green-600 border-green-200")}
                    onClick={() => handleToggleActive(user)}
                    disabled={isPending}
                  >
                    <Power className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* User create/edit dialog */}
      <Dialog open={!!userDialog} onOpenChange={(o) => !o && setUserDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{userDialog === "create" ? "Add User" : "Edit User"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUserSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Full Name *</Label>
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Ahmad Razif" required />
            </div>
            <div className="space-y-1.5">
              <Label>Email *</Label>
              <Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="e.g. ahmad@mahareka.com" required />
            </div>
            <div className="space-y-1.5">
              <Label>Role *</Label>
              <Select value={form.role} onValueChange={(v) => v != null && setForm((f) => ({ ...f, role: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ROLES.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {userDialog === "create" && (
              <div className="space-y-1.5">
                <Label>Password *</Label>
                <Input type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} placeholder="Min 6 characters" required minLength={6} />
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setUserDialog(null)}>Cancel</Button>
              <Button type="submit" className="bg-[#167f78] hover:bg-[#0d5f59] text-white" disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {userDialog === "create" ? "Create User" : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign to space dialog */}
      <Dialog open={!!assignDialog} onOpenChange={(o) => !o && setAssignDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Assign to Space</DialogTitle>
            <p className="text-xs text-[#667482]">{assignDialog?.name}</p>
          </DialogHeader>
          <form onSubmit={handleAssign} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Space *</Label>
              <Select value={assignForm.spaceId} onValueChange={(v) => v != null && setAssignForm((f) => ({ ...f, spaceId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select a space" /></SelectTrigger>
                <SelectContent>
                  {spaces.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      <span style={{ color: s.color }}>■</span> {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Permissions</Label>
              {[
                { key: "isLead", label: "Space Lead (★)" },
                { key: "canCreateFolder", label: "Can create folders" },
                { key: "canApproveHandover", label: "Can approve handover" },
                { key: "canArchive", label: "Can archive folders" },
              ].map(({ key, label }) => (
                <div key={key} className="flex items-center gap-2">
                  <Checkbox
                    id={key}
                    checked={(assignForm as any)[key]}
                    onCheckedChange={(checked) => setAssignForm((f) => ({ ...f, [key]: !!checked }))}
                  />
                  <label htmlFor={key} className="text-sm text-[#17212b] cursor-pointer">{label}</label>
                </div>
              ))}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAssignDialog(null)}>Cancel</Button>
              <Button type="submit" className="bg-[#167f78] hover:bg-[#0d5f59] text-white" disabled={saving || !assignForm.spaceId}>
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Assign
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
