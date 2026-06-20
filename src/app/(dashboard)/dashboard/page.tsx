import { getDashboardMetrics } from "@/server/actions/spaces";
import { auth } from "@/lib/auth";
import { getMyTasks } from "@/server/actions/tasks";
import Link from "next/link";
import {
  FolderOpen, CheckSquare, AlertTriangle, AlertCircle, ClipboardList,
  ArrowRight, TrendingUp, Clock, Zap, RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, fmtDate, statusColor } from "@/lib/utils";

export default async function DashboardPage() {
  const session = await auth();
  const user = session?.user as any;
  const [metrics, myTasks] = await Promise.all([
    getDashboardMetrics(),
    user?.id ? getMyTasks(user.id) : Promise.resolve([]),
  ]);

  const metricCards = [
    { label: "Active Folders", value: metrics.activeFolders, icon: FolderOpen, color: "text-teal-600", bg: "bg-teal-50" },
    { label: "Open Tasks", value: metrics.openTasks, icon: CheckSquare, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Overdue Tasks", value: metrics.overdueTasks, icon: Clock, color: "text-red-600", bg: "bg-red-50" },
    { label: "Open Issues", value: metrics.openIssues, icon: AlertCircle, color: "text-orange-600", bg: "bg-orange-50" },
    { label: "Pending Decisions", value: metrics.pendingDecisions, icon: ClipboardList, color: "text-violet-600", bg: "bg-violet-50" },
    { label: "Critical Issues", value: metrics.criticalIssues, icon: AlertTriangle, color: "text-red-700", bg: "bg-red-50" },
    { label: "Pending Handover", value: metrics.pendingHandover, icon: RefreshCw, color: "text-amber-600", bg: "bg-amber-50" },
    { label: "Ready to Convert", value: metrics.readyToConvert, icon: Zap, color: "text-green-600", bg: "bg-green-50" },
  ];

  const journeySteps = [
    { num: "1", title: "Check company health", desc: "Review dashboard metrics and critical issues", href: "/dashboard" },
    { num: "2", title: "Choose a Space", desc: "Select a department to view its folders", href: "/spaces/sales" },
    { num: "3", title: "Work inside folder", desc: "Update tasks, resolve issues, log decisions", href: "/dashboard" },
    { num: "4", title: "Convert, close, or archive", desc: "Handover to next team or archive completed work", href: "/dashboard" },
  ];

  return (
    <div className="p-4 md:p-6 max-w-screen-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#17212b]">All Spaces Overview</h1>
          <p className="text-sm text-[#667482] mt-0.5">
            Welcome back, {user?.name?.split(" ")[0]}. Here's the company health at a glance.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild size="sm" className="bg-[#167f78] hover:bg-[#0d5f59] text-white">
            <Link href="/spaces/sales">
              <FolderOpen className="w-4 h-4 mr-1.5" />
              New Folder
            </Link>
          </Button>
        </div>
      </div>

      {/* Journey strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {journeySteps.map((step) => (
          <Link key={step.num} href={step.href}>
            <div className="bg-white border border-gray-200 rounded-xl p-4 hover:border-[#167f78] hover:shadow-sm transition-all group">
              <div className="w-7 h-7 rounded-lg bg-[#e2f1ef] flex items-center justify-center text-[#167f78] font-bold text-sm mb-2 group-hover:bg-[#167f78] group-hover:text-white transition-colors">
                {step.num}
              </div>
              <p className="font-semibold text-sm text-[#17212b]">{step.title}</p>
              <p className="text-xs text-[#8492a1] mt-1 leading-tight">{step.desc}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} className="border-gray-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-[#667482]">{card.label}</p>
                  <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center", card.bg)}>
                    <Icon className={cn("w-3.5 h-3.5", card.color)} />
                  </div>
                </div>
                <p className={cn("text-2xl font-bold", card.color)}>{card.value}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Bottom panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Active folders by Space */}
        <Card className="border-gray-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Active Folders by Space</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {metrics.spacesSummary.map((space) => (
              <Link key={space.id} href={`/spaces/${space.slug}`}>
                <div className="flex items-center gap-3 group py-1.5">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: space.color }} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-[#17212b] truncate group-hover:text-[#167f78]">
                        {space.name}
                      </span>
                      <span className="text-xs text-[#667482] ml-2 flex-shrink-0">
                        {space.activeFolders}/{space.totalFolders}
                      </span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          backgroundColor: space.color,
                          width: space.totalFolders > 0
                            ? `${(space.activeFolders / space.totalFolders) * 100}%`
                            : "0%",
                        }}
                      />
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-[#167f78] flex-shrink-0" />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        {/* My tasks today */}
        <Card className="border-gray-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">My Open Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            {myTasks.length === 0 ? (
              <div className="text-center py-6">
                <CheckSquare className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                <p className="text-sm text-[#8492a1]">No open tasks assigned to you</p>
              </div>
            ) : (
              <div className="space-y-2">
                {myTasks.slice(0, 6).map((task) => (
                  <Link key={task.id} href={`/folders/${task.folderId}`}>
                    <div className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-gray-50 group">
                      <div
                        className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0"
                        style={{ backgroundColor: task.folder?.space?.color ?? "#667482" }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-[#17212b] truncate group-hover:text-[#167f78]">
                          {task.name}
                        </p>
                        <p className="text-xs text-[#8492a1] truncate">
                          {task.folder?.space?.name} · {task.folder?.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className={cn("text-xs px-1.5 py-0.5 rounded-full font-medium", statusColor(task.status))}>
                          {task.status.replace(/_/g, " ")}
                        </span>
                        {task.dueDate && (
                          <span className="text-xs text-[#8492a1]">{fmtDate(task.dueDate)}</span>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
                {myTasks.length > 6 && (
                  <Link href="/my-work" className="block text-center text-xs text-[#167f78] font-medium pt-1 hover:underline">
                    View all {myTasks.length} tasks →
                  </Link>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
