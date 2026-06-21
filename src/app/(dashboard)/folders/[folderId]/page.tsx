import { notFound } from "next/navigation";
import Link from "next/link";
import { getFolderById } from "@/server/actions/folders";
import { getIssuesByFolder } from "@/server/actions/issues";
import { getDecisionsByFolder } from "@/server/actions/decisions";
import { getDocumentsByFolder } from "@/server/actions/documents";
import { cn, fmtDate, statusColor, avatarInitials, calcProgress, isOverdue } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ChevronRight, User, Calendar, ArrowLeft, ArrowRight, AlertCircle,
  CheckSquare, FileText, ClipboardList, RefreshCw, Activity, ExternalLink,
  CheckCircle2, Circle, Clock, Minus, AlertTriangle, FolderOpen,
} from "lucide-react";
import { FOLDER_STATUS_LABELS, TASK_STATUS_LABELS, ISSUE_STATUS_LABELS, DECISION_STATUS_LABELS, DOCUMENT_CATEGORY_LABELS } from "@/types";
import { WorkflowTab } from "@/components/workflow/workflow-tab";
import { IssuesTab } from "@/components/issues/issues-tab";
import { DecisionsTab } from "@/components/decisions/decisions-tab";
import { DocumentsTab } from "@/components/documents/documents-tab";
import { HandoverTab } from "@/components/handover/handover-tab";
import { ActivityTab } from "@/components/activity/activity-tab";
import prisma from "@/lib/prisma";

interface Props {
  params: Promise<{ folderId: string }>;
}

export default async function FolderWorkspacePage({ params }: Props) {
  const { folderId } = await params;

  const [folder, issues, decisions, documents, activityLogs, activeUsers] = await Promise.all([
    getFolderById(folderId),
    getIssuesByFolder(folderId),
    getDecisionsByFolder(folderId),
    getDocumentsByFolder(folderId),
    prisma.activityLog.findMany({
      where: { folderId },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { user: { select: { name: true } } },
    }),
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  if (!folder) notFound();

  const allTasks = folder.workflowInstance?.stageInstances.flatMap(s => s.tasks) ?? [];
  const progress = calcProgress(allTasks);
  const openIssues = issues.filter(i => !["RESOLVED", "CLOSED"].includes(i.status)).length;
  const prevFolder = folder.previousLinks[0]?.previousFolder;
  const nextFolder = folder.nextLinks[0]?.nextFolder;

  const conversionRules = await prisma.conversionRule.findMany({
    where: { fromSpaceId: folder.spaceId, isActive: true },
    include: { toSpace: { select: { id: true, name: true, slug: true } } },
  });

  const spaceTemplates = await prisma.workflowTemplate.findMany({
    where: { isActive: true },
    select: { id: true, name: true, spaceId: true },
  });

  return (
    <div className="flex flex-col h-full min-h-screen">
      {/* Folder header */}
      <div className="bg-white border-b border-gray-200 px-4 py-4">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-[#667482] mb-3">
          <Link href="/dashboard" className="hover:text-[#167f78]">Dashboard</Link>
          <ChevronRight className="w-3 h-3" />
          <Link href={`/spaces/${folder.space.slug}`} className="hover:text-[#167f78]">{folder.space.name}</Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-[#17212b] font-medium truncate max-w-[200px]">{folder.name}</span>
        </nav>

        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg md:text-xl font-bold text-[#17212b] leading-tight">{folder.name}</h1>
            {folder.client && (
              <p className="text-sm text-[#667482] mt-0.5">{folder.client}</p>
            )}

            <div className="flex flex-wrap items-center gap-2 mt-2">
              <Badge className={cn("rounded-full text-xs font-medium px-2 py-0.5", statusColor(folder.status))}>
                {FOLDER_STATUS_LABELS[folder.status as keyof typeof FOLDER_STATUS_LABELS] ?? folder.status.replace(/_/g, " ")}
              </Badge>
              <Badge variant="outline" className="text-xs rounded-full px-2 py-0.5">{folder.folderType}</Badge>
              {folder.pic && (
                <div className="flex items-center gap-1 text-xs text-[#667482]">
                  <User className="w-3 h-3" />
                  <span>{folder.pic.name}</span>
                </div>
              )}
              {folder.dueDate && (
                <div className={cn("flex items-center gap-1 text-xs", isOverdue(folder.dueDate) ? "text-red-600" : "text-[#667482]")}>
                  <Calendar className="w-3 h-3" />
                  <span>{fmtDate(folder.dueDate)}</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 text-xs text-[#667482]">
                <span className="font-medium">{progress}%</span>
                <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-[#167f78] rounded-full" style={{ width: `${progress}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 flex-shrink-0">
            {conversionRules.map((rule) => (
              <ConvertButton key={rule.id} rule={rule} folder={folder} templates={spaceTemplates} />
            ))}
          </div>
        </div>

        {/* Handover chain */}
        {(prevFolder || nextFolder) && (
          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100 flex-wrap">
            {prevFolder && (
              <Link href={`/folders/${(folder.previousLinks[0] as any).previousFolderId}`} className="flex items-center gap-1.5 text-xs text-[#667482] hover:text-[#167f78] group">
                <ArrowLeft className="w-3 h-3" />
                <span className="truncate max-w-[120px]">{prevFolder.name}</span>
                <Badge variant="outline" className="text-[10px] px-1 py-0 rounded" style={{ color: prevFolder.space.color }}>
                  {prevFolder.space.name}
                </Badge>
              </Link>
            )}
            {prevFolder && nextFolder && <ChevronRight className="w-3 h-3 text-gray-300" />}
            <Badge className="text-xs bg-[#e2f1ef] text-[#0d5f59] rounded-full px-2">
              Current: {folder.space.name}
            </Badge>
            {nextFolder && (
              <>
                <ChevronRight className="w-3 h-3 text-gray-300" />
                <Link href={`/folders/${(folder.nextLinks[0] as any).nextFolderId}`} className="flex items-center gap-1.5 text-xs text-[#667482] hover:text-[#167f78]">
                  <span className="truncate max-w-[120px]">{nextFolder.name}</span>
                  <Badge variant="outline" className="text-[10px] px-1 py-0 rounded" style={{ color: nextFolder.space.color }}>
                    {nextFolder.space.name}
                  </Badge>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </>
            )}
          </div>
        )}
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-0 border-b border-gray-200 bg-white">
        {[
          { label: "Total Tasks", value: allTasks.length, icon: CheckSquare },
          { label: "Completed", value: allTasks.filter(t => t.status === "COMPLETED").length, icon: CheckCircle2 },
          { label: "Blocked", value: allTasks.filter(t => t.status === "BLOCKED").length, icon: AlertTriangle },
          { label: "Open Issues", value: openIssues, icon: AlertCircle },
          { label: "Decisions", value: decisions.length, icon: ClipboardList },
          { label: "Documents", value: documents.length, icon: FileText },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="flex flex-col items-center justify-center py-3 px-2 border-r border-gray-100 last:border-0 text-center">
              <Icon className="w-3.5 h-3.5 text-[#8492a1] mb-1" />
              <p className="text-base font-bold text-[#17212b]">{stat.value}</p>
              <p className="text-[10px] text-[#8492a1] leading-tight">{stat.label}</p>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex-1 overflow-hidden">
        <Tabs defaultValue="workflow" className="h-full flex flex-col">
          <div className="border-b border-gray-200 bg-white px-4">
            <TabsList className="h-auto bg-transparent p-0 gap-1">
              {[
                { value: "workflow", label: "Workflow", icon: CheckSquare },
                { value: "issues", label: `Issues (${openIssues})`, icon: AlertCircle },
                { value: "documents", label: `Documents (${documents.length})`, icon: FileText },
                { value: "decisions", label: `Decisions (${decisions.length})`, icon: ClipboardList },
                { value: "handover", label: "Handover", icon: RefreshCw },
                { value: "activity", label: "Activity", icon: Activity },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <TabsTrigger
                    key={tab.value}
                    value={tab.value}
                    className="h-10 px-3 text-xs font-medium rounded-none border-b-2 border-transparent data-[state=active]:border-[#167f78] data-[state=active]:text-[#167f78] data-[state=active]:bg-transparent text-[#667482] gap-1.5"
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{tab.label}</span>
                    <span className="sm:hidden">{tab.label.split(" ")[0]}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </div>

          <div className="flex-1 overflow-y-auto">
            <TabsContent value="workflow" className="m-0 p-4">
              <WorkflowTab folder={folder} users={activeUsers} templates={spaceTemplates} />
            </TabsContent>

            <TabsContent value="issues" className="m-0 p-4">
              <IssuesTab
                issues={issues}
                folderId={folderId}
                spaceId={folder.spaceId}
                spaceName={folder.space.name}
                folderName={folder.name}
                users={activeUsers}
                stageInstances={folder.workflowInstance?.stageInstances?.map((s: any) => ({ id: s.id, name: s.name })) ?? []}
              />
            </TabsContent>

            <TabsContent value="documents" className="m-0 p-4">
              <DocumentsTab documents={documents} folderId={folderId} />
            </TabsContent>

            <TabsContent value="decisions" className="m-0 p-4">
              <DecisionsTab
                decisions={decisions}
                folderId={folderId}
                spaceId={folder.spaceId}
                spaceName={folder.space.name}
                folderName={folder.name}
              />
            </TabsContent>

            <TabsContent value="handover" className="m-0 p-4">
              <HandoverTab
                folder={folder}
                issues={issues}
                decisions={decisions}
                documents={documents}
                conversionRules={conversionRules}
                spaceTemplates={spaceTemplates}
              />
            </TabsContent>

            <TabsContent value="activity" className="m-0 p-4">
              <ActivityTab logs={activityLogs} />
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
}

function ConvertButton({ rule, folder, templates }: any) {
  return null; // Implemented client-side below
}
