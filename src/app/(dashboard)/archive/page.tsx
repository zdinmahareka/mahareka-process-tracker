import { getArchivedFolders } from "@/server/actions/archive";
import { getSpaces } from "@/server/actions/spaces";
import Link from "next/link";
import { cn, statusColor, fmtDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Archive, FolderOpen, FileText, ClipboardList, CheckCircle2, ChevronRight } from "lucide-react";
import { RestoreButton } from "@/components/archive/restore-button";

interface Props {
  searchParams: Promise<{ spaceId?: string; search?: string }>;
}

export default async function ArchivePage({ params, searchParams }: { params?: any; searchParams: Props["searchParams"] }) {
  const sp = await searchParams;
  const [archived, spaces] = await Promise.all([
    getArchivedFolders(sp),
    getSpaces(),
  ]);

  return (
    <div className="p-4 md:p-6 max-w-screen-xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#17212b]">Archive</h1>
        <p className="text-sm text-[#667482] mt-0.5">Closed and completed folders — searchable, with full history</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <Link href="/archive">
          <Badge variant={!sp.spaceId ? "default" : "outline"} className={cn("cursor-pointer text-xs", !sp.spaceId ? "bg-[#167f78] text-white" : "")}>
            All Spaces
          </Badge>
        </Link>
        {spaces.map((space) => (
          <Link key={space.id} href={`/archive?spaceId=${space.id}`}>
            <Badge variant={sp.spaceId === space.id ? "default" : "outline"} className={cn("cursor-pointer text-xs", sp.spaceId === space.id ? "bg-[#167f78] text-white" : "")}>
              {space.name}
            </Badge>
          </Link>
        ))}
        <span className="text-xs text-[#667482] self-center ml-2">{archived.length} archived</span>
      </div>

      {archived.length === 0 ? (
        <div className="text-center py-16">
          <Archive className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="font-medium text-[#8492a1]">No archived folders</p>
          <p className="text-xs text-[#8492a1] mt-1">Completed and closed folders appear here</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {archived.map((folder) => (
            <Card key={folder.id} className="border-gray-200 hover:shadow-sm transition-shadow">
              <div className="p-4">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#17212b] truncate">{folder.name}</p>
                    {folder.client && (
                      <p className="text-xs text-[#667482]">{folder.client}</p>
                    )}
                  </div>
                  <Badge variant="outline" className="text-xs rounded-full flex-shrink-0">{folder.folderType}</Badge>
                </div>

                <div className="flex items-center gap-2 mb-3">
                  <Badge variant="outline" className="text-xs" style={{ color: folder.space.color, borderColor: folder.space.color }}>
                    {folder.space.name}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="text-center bg-gray-50 rounded-lg p-2">
                    <FileText className="w-4 h-4 text-[#667482] mx-auto mb-0.5" />
                    <p className="text-sm font-bold text-[#17212b]">{folder._count.documents}</p>
                    <p className="text-[10px] text-[#8492a1]">Docs</p>
                  </div>
                  <div className="text-center bg-gray-50 rounded-lg p-2">
                    <ClipboardList className="w-4 h-4 text-[#667482] mx-auto mb-0.5" />
                    <p className="text-sm font-bold text-[#17212b]">{folder._count.decisions}</p>
                    <p className="text-[10px] text-[#8492a1]">Decisions</p>
                  </div>
                  <div className="text-center bg-gray-50 rounded-lg p-2">
                    <CheckCircle2 className="w-4 h-4 text-[#667482] mx-auto mb-0.5" />
                    <p className="text-sm font-bold text-[#17212b]">{folder._count.issueTickets}</p>
                    <p className="text-[10px] text-[#8492a1]">Resolved</p>
                  </div>
                </div>

                {folder.archiveRecord && (
                  <div className="text-xs text-[#8492a1] mb-3">
                    <p>Closed: {fmtDate(folder.archiveRecord.createdAt)}</p>
                    {folder.archiveRecord.archivedBy && (
                      <p>By: {folder.archiveRecord.archivedBy.name}</p>
                    )}
                    {folder.archiveRecord.closeReason && (
                      <p className="mt-0.5 text-[#667482] italic">{folder.archiveRecord.closeReason}</p>
                    )}
                  </div>
                )}

                {/* Linked chain */}
                {(folder.previousLinks.length > 0 || folder.nextLinks.length > 0) && (
                  <div className="flex items-center gap-1.5 text-xs text-[#8492a1] mb-3 flex-wrap">
                    {folder.previousLinks.map((l: any) => (
                      <span key={l.id}>← {l.previousFolder?.name}</span>
                    ))}
                    {folder.nextLinks.map((l: any) => (
                      <span key={l.id}>→ {l.nextFolder?.name}</span>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <Link href={`/folders/${folder.id}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full h-7 text-xs">
                      <FolderOpen className="w-3 h-3 mr-1" />
                      View
                    </Button>
                  </Link>
                  <RestoreButton folderId={folder.id} folderName={folder.name} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
