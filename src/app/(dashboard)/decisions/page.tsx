import { getAllDecisions } from "@/server/actions/decisions";
import Link from "next/link";
import { cn, statusColor, fmtDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ClipboardList, ChevronRight, TrendingUp, Clock, Star } from "lucide-react";
import { DECISION_STATUS_LABELS } from "@/types";

interface Props {
  searchParams: Promise<{ spaceId?: string; folderId?: string; status?: string }>;
}

export default async function GlobalDecisionsPage({ searchParams }: Props) {
  const params = await searchParams;
  const decisions = await getAllDecisions(params);

  return (
    <div className="p-4 md:p-6 max-w-screen-xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#17212b]">Decision Log</h1>
        <p className="text-sm text-[#667482] mt-0.5">All final answers and approvals across all Spaces</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { label: "All", params: {} },
          { label: "Pending", params: { status: "PENDING" } },
          { label: "Approved", params: { status: "APPROVED" } },
        ].map((f) => {
          const isActive = JSON.stringify(params) === JSON.stringify(f.params);
          const qs = new URLSearchParams(f.params as any).toString();
          return (
            <Link key={f.label} href={`/decisions${qs ? `?${qs}` : ""}`}>
              <Badge variant={isActive ? "default" : "outline"} className={cn("cursor-pointer text-xs", isActive ? "bg-[#167f78] text-white" : "")}>
                {f.label}
              </Badge>
            </Link>
          );
        })}
        <span className="text-xs text-[#667482] self-center ml-2">{decisions.length} decisions</span>
      </div>

      {decisions.length === 0 ? (
        <div className="text-center py-16">
          <ClipboardList className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="font-medium text-[#8492a1]">No decisions found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {decisions.map((dec) => (
            <Card key={dec.id} className="border-gray-200 hover:shadow-sm transition-shadow">
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs text-[#8492a1] mb-1.5 flex-wrap">
                      <span className="font-semibold" style={{ color: dec.space?.color }}>{dec.space?.name}</span>
                      <ChevronRight className="w-3 h-3" />
                      <Link href={`/folders/${dec.folderId}`} className="hover:text-[#167f78] font-medium">{dec.folder?.name}</Link>
                      {dec.issue && (
                        <>
                          <ChevronRight className="w-3 h-3" />
                          <span className="font-mono">{dec.issue.ticketNumber}</span>
                        </>
                      )}
                    </div>

                    <p className="text-sm font-semibold text-[#17212b]">{dec.title}</p>
                    {dec.description && (
                      <p className="text-xs text-[#667482] mt-1 line-clamp-2">{dec.description}</p>
                    )}

                    <div className="flex items-center gap-4 mt-2 flex-wrap">
                      {dec.costImpact && (
                        <div className="flex items-center gap-1 text-xs text-[#667482]">
                          <TrendingUp className="w-3 h-3" />
                          <span>{dec.costImpact}</span>
                        </div>
                      )}
                      {dec.timeImpact && (
                        <div className="flex items-center gap-1 text-xs text-[#667482]">
                          <Clock className="w-3 h-3" />
                          <span>{dec.timeImpact}</span>
                        </div>
                      )}
                      {dec.approvedBy && (
                        <span className="text-xs text-[#8492a1]">By {dec.approvedBy.name} · {fmtDate(dec.decisionDate)}</span>
                      )}
                    </div>
                  </div>

                  <Badge className={cn("text-xs rounded-full px-2 py-0.5 font-medium flex-shrink-0", statusColor(dec.status))}>
                    {DECISION_STATUS_LABELS[dec.status as keyof typeof DECISION_STATUS_LABELS] ?? dec.status}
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
