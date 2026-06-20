import { notFound } from "next/navigation";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { getFoldersBySpace } from "@/server/actions/folders";
import { cn, fmtDate, statusColor, calcProgress, avatarInitials } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import {
  FolderOpen, Plus, AlertCircle, CheckSquare, Calendar, User, ChevronRight,
} from "lucide-react";
import { CreateFolderButton } from "@/components/folders/create-folder-button";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function SpacePage({ params }: Props) {
  const { slug } = await params;

  const space = await prisma.space.findUnique({ where: { slug } });
  if (!space) notFound();

  const folders = await getFoldersBySpace(space.id);
  const templates = await prisma.workflowTemplate.findMany({
    where: { spaceId: space.id, isActive: true },
  });

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-screen">
      {/* Middle column — folder list */}
      <div className="lg:w-80 xl:w-96 border-r border-gray-200 bg-[#fbfcfd] flex flex-col">
        <div className="p-4 border-b border-gray-200 bg-white">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: space.color }} />
                <h1 className="font-bold text-sm text-[#17212b]">{space.name}</h1>
              </div>
              <p className="text-xs text-[#667482] mt-0.5">{folders.length} folder{folders.length !== 1 ? "s" : ""}</p>
            </div>
            <CreateFolderButton spaceId={space.id} spaceName={space.name} templates={templates} />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {folders.length === 0 ? (
            <div className="text-center py-12">
              <FolderOpen className="w-10 h-10 text-gray-200 mx-auto mb-3" />
              <p className="text-sm font-medium text-[#8492a1]">No folders yet</p>
              <p className="text-xs text-[#8492a1] mt-1">Create a folder to get started</p>
            </div>
          ) : (
            folders.map((folder) => {
              const allTasks = folder.workflowInstance?.stageInstances.flatMap(s => []) ?? [];
              const progress = 0;

              return (
                <Link key={folder.id} href={`/folders/${folder.id}`}>
                  <Card className="p-3.5 border-gray-200 hover:border-[#167f78] hover:shadow-sm transition-all cursor-pointer group">
                    <div className="flex items-start justify-between mb-1.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#17212b] group-hover:text-[#167f78] truncate">
                          {folder.name}
                        </p>
                        {folder.client && (
                          <p className="text-xs text-[#667482] truncate">{folder.client}</p>
                        )}
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-[#167f78] flex-shrink-0 mt-0.5 ml-2" />
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap mb-2">
                      <Badge className={cn("text-xs px-1.5 py-0 h-5 font-medium rounded-full", statusColor(folder.status))}>
                        {folder.status.replace(/_/g, " ")}
                      </Badge>
                      <Badge variant="outline" className="text-xs px-1.5 py-0 h-5 text-[#667482]">
                        {folder.folderType}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs text-[#667482]">
                      {folder.pic && (
                        <div className="flex items-center gap-1">
                          <User className="w-3 h-3 flex-shrink-0" />
                          <span className="truncate">{folder.pic.name}</span>
                        </div>
                      )}
                      {folder.dueDate && (
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 flex-shrink-0" />
                          <span>{fmtDate(folder.dueDate)}</span>
                        </div>
                      )}
                      {folder._count.tasks > 0 && (
                        <div className="flex items-center gap-1">
                          <CheckSquare className="w-3 h-3 flex-shrink-0" />
                          <span>{folder._count.tasks} tasks</span>
                        </div>
                      )}
                      {folder._count.issueTickets > 0 && (
                        <div className="flex items-center gap-1 text-orange-600">
                          <AlertCircle className="w-3 h-3 flex-shrink-0" />
                          <span>{folder._count.issueTickets} issues</span>
                        </div>
                      )}
                    </div>

                    {folder.workflowInstance && (
                      <div className="mt-2.5">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-[#8492a1] truncate">
                            {folder.workflowInstance.stageInstances.find(s => s.status === "IN_PROGRESS")?.name
                              ?? folder.workflowInstance.name}
                          </span>
                        </div>
                        <Progress value={progress} className="h-1.5" />
                      </div>
                    )}
                  </Card>
                </Link>
              );
            })
          )}
        </div>
      </div>

      {/* Right panel — empty state */}
      <div className="flex-1 flex items-center justify-center p-8 text-center">
        <div>
          <FolderOpen className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="font-semibold text-[#8492a1]">Select a folder to view its workspace</p>
          <p className="text-sm text-[#8492a1] mt-1">Or create a new folder to get started</p>
        </div>
      </div>
    </div>
  );
}
