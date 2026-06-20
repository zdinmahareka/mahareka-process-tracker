import { getAllIssues } from "@/server/actions/issues";
import { getSpaces } from "@/server/actions/spaces";
import Link from "next/link";
import { cn, statusColor, fmtDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { AlertCircle, ChevronRight } from "lucide-react";
import { ISSUE_TYPE_LABELS, ISSUE_STATUS_LABELS, PRIORITY_LABELS } from "@/types";

interface Props {
  searchParams: Promise<{ spaceId?: string; status?: string; priority?: string; issueType?: string }>;
}

export default async function GlobalIssuesPage({ searchParams }: Props) {
  const params = await searchParams;
  const [issues, spaces] = await Promise.all([
    getAllIssues(params),
    getSpaces(),
  ]);

  return (
    <div className="p-4 md:p-6 max-w-screen-xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#17212b]">Issue Tickets</h1>
        <p className="text-sm text-[#667482] mt-0.5">All issues across all Spaces</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: "All Status", params: {} },
          { label: "Open", params: { status: "OPEN" } },
          { label: "Critical", params: { priority: "CRITICAL" } },
          { label: "Waiting Decision", params: { status: "WAITING_FOR_DECISION" } },
          { label: "Resolved", params: { status: "RESOLVED" } },
        ].map((f) => {
          const isActive = JSON.stringify(params) === JSON.stringify(f.params);
          const qs = new URLSearchParams(f.params as any).toString();
          return (
            <Link key={f.label} href={`/issues${qs ? `?${qs}` : ""}`}>
              <Badge
                variant={isActive ? "default" : "outline"}
                className={cn("cursor-pointer text-xs", isActive ? "bg-[#167f78] text-white" : "hover:border-[#167f78]")}
              >
                {f.label}
              </Badge>
            </Link>
          );
        })}
        <span className="text-xs text-[#667482] self-center ml-2">{issues.length} issues</span>
      </div>

      {/* Issue list */}
      {issues.length === 0 ? (
        <div className="text-center py-16">
          <AlertCircle className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="font-medium text-[#8492a1]">No issues found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {issues.map((issue) => (
            <Card key={issue.id} className="border-gray-200 hover:shadow-sm transition-shadow">
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {/* Belongs to chain */}
                    <div className="flex items-center gap-1.5 text-xs text-[#8492a1] mb-1.5 flex-wrap">
                      <span className="font-semibold" style={{ color: issue.space?.color }}>{issue.space?.name}</span>
                      <ChevronRight className="w-3 h-3" />
                      <Link href={`/folders/${issue.folderId}`} className="hover:text-[#167f78] font-medium">{issue.folder?.name}</Link>
                      {issue.stageInstance && (
                        <>
                          <ChevronRight className="w-3 h-3" />
                          <span>{issue.stageInstance.name}</span>
                        </>
                      )}
                      {issue.task && (
                        <>
                          <ChevronRight className="w-3 h-3" />
                          <span>{issue.task.name}</span>
                        </>
                      )}
                    </div>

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

                    <div className="flex items-center gap-3 mt-2 text-xs text-[#667482] flex-wrap">
                      {issue.responsible && <span>→ {issue.responsible.name}</span>}
                      {issue.dueDate && <span>{fmtDate(issue.dueDate)}</span>}
                    </div>
                  </div>

                  <Badge className={cn("text-xs rounded-full px-2 py-0.5 font-medium flex-shrink-0", statusColor(issue.status))}>
                    {ISSUE_STATUS_LABELS[issue.status as keyof typeof ISSUE_STATUS_LABELS] ?? issue.status}
                  </Badge>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
