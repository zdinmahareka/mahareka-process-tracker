"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { restoreFolder } from "@/server/actions/folders";
import { toast } from "sonner";

interface RestoreButtonProps {
  folderId: string;
  folderName: string;
}

export function RestoreButton({ folderId, folderName }: RestoreButtonProps) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleRestore() {
    startTransition(async () => {
      try {
        await restoreFolder(folderId);
        toast.success("Folder restored");
        router.refresh();
      } catch {
        toast.error("Failed to restore folder");
      }
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-7 text-xs gap-1" disabled={isPending}>
          {isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />}
          Restore
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Restore Folder</AlertDialogTitle>
          <AlertDialogDescription>
            Restore <strong>{folderName}</strong> to active status? It will reappear in its Space folder list.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleRestore} className="bg-[#167f78] hover:bg-[#0d5f59] text-white">
            Restore
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
