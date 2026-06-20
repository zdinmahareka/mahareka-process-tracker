import { getDashboardMetrics } from "@/server/actions/spaces";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart2 } from "lucide-react";

export default async function ReportsPage() {
  const metrics = await getDashboardMetrics();

  return (
    <div className="p-4 md:p-6 max-w-screen-xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#17212b]">Reports</h1>
        <p className="text-sm text-[#667482] mt-0.5">Company-wide performance overview</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Active Folders", value: metrics.activeFolders },
          { label: "Open Tasks", value: metrics.openTasks },
          { label: "Overdue Tasks", value: metrics.overdueTasks },
          { label: "Open Issues", value: metrics.openIssues },
          { label: "Critical Issues", value: metrics.criticalIssues },
          { label: "Pending Decisions", value: metrics.pendingDecisions },
          { label: "Pending Handover", value: metrics.pendingHandover },
          { label: "Ready to Convert", value: metrics.readyToConvert },
        ].map((stat) => (
          <Card key={stat.label} className="border-gray-200">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-[#17212b]">{stat.value}</p>
              <p className="text-xs text-[#667482] mt-1">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-gray-200">
        <CardHeader>
          <CardTitle className="text-sm">Active Folders by Space</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {metrics.spacesSummary.map((space) => (
              <div key={space.id} className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: space.color }} />
                <span className="text-sm text-[#17212b] w-48 flex-shrink-0">{space.name}</span>
                <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: space.color,
                      width: metrics.activeFolders > 0
                        ? `${(space.activeFolders / Math.max(metrics.activeFolders, 1)) * 100}%`
                        : "0%",
                    }}
                  />
                </div>
                <span className="text-sm font-medium text-[#17212b] w-8 flex-shrink-0 text-right">{space.activeFolders}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
