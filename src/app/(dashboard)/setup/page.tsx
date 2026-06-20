import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, statusColor, avatarInitials } from "@/lib/utils";
import { Building2, Users, Workflow, ArrowRight, Settings, Plus } from "lucide-react";

export default async function SetupPage() {
  const session = await auth();
  const user = session?.user as any;

  const [spaces, users, templates, conversionRules] = await Promise.all([
    prisma.space.findMany({
      orderBy: { order: "asc" },
      include: { _count: { select: { folders: true, members: true } } },
    }),
    prisma.user.findMany({
      orderBy: { name: "asc" },
      include: { spaceMembers: { include: { space: { select: { name: true, color: true } } } } },
    }),
    prisma.workflowTemplate.findMany({
      where: { isActive: true },
      include: { space: { select: { name: true, color: true } }, _count: { select: { stageTemplates: true, instances: true } } },
    }),
    prisma.conversionRule.findMany({
      where: { isActive: true },
      include: {
        fromSpace: { select: { name: true, color: true } },
        toSpace: { select: { name: true, color: true } },
      },
    }),
  ]);

  return (
    <div className="p-4 md:p-6 max-w-screen-xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#17212b]">Setup</h1>
        <p className="text-sm text-[#667482] mt-0.5">Configure Spaces, Team, Workflows, and Conversion Rules</p>
      </div>

      <Tabs defaultValue="spaces">
        <TabsList className="h-auto bg-gray-100 p-1 flex flex-wrap gap-1">
          {["Spaces", "Team", "Workflows", "Conversion Rules", "Fields & Statuses"].map((tab) => (
            <TabsTrigger
              key={tab}
              value={tab.toLowerCase().replace(/ /g, "-").replace(/&/g, "")}
              className="text-xs h-8"
            >
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Spaces */}
        <TabsContent value="spaces" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {spaces.map((space) => (
              <Card key={space.id} className="border-gray-200">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2.5 mb-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: space.color + "20" }}>
                      <Building2 className="w-4 h-4" style={{ color: space.color }} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#17212b]">{space.name}</p>
                      <p className="text-xs text-[#8492a1]">Order: {space.order}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-gray-50 rounded-lg p-2 text-center">
                      <p className="text-base font-bold text-[#17212b]">{space._count.folders}</p>
                      <p className="text-[10px] text-[#8492a1]">Folders</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-2 text-center">
                      <p className="text-base font-bold text-[#17212b]">{space._count.members}</p>
                      <p className="text-[10px] text-[#8492a1]">Members</p>
                    </div>
                  </div>
                  <Badge className={cn("mt-2 text-xs rounded-full", space.isActive ? "bg-green-50 text-green-700" : "bg-gray-50 text-gray-500")}>
                    {space.isActive ? "Active" : "Inactive"}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Team */}
        <TabsContent value="team" className="mt-4">
          <div className="space-y-2">
            {users.map((u) => (
              <Card key={u.id} className="border-gray-200">
                <CardContent className="p-3.5 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#e2f1ef] flex items-center justify-center text-sm font-bold text-[#167f78] flex-shrink-0">
                    {avatarInitials(u.name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-[#17212b]">{u.name}</p>
                      <Badge className={cn("text-xs rounded-full px-1.5 py-0 h-4", statusColor(u.role))}>
                        {u.role.replace(/_/g, " ")}
                      </Badge>
                      <Badge className={cn("text-xs rounded-full px-1.5 py-0 h-4", u.isActive ? "bg-green-50 text-green-700" : "bg-gray-50 text-gray-500")}>
                        {u.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#667482] mt-0.5">{u.email}</p>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      {u.spaceMembers.map((sm: any) => (
                        <Badge key={sm.spaceId} variant="outline" className="text-[10px] px-1.5 py-0 h-4" style={{ color: sm.space.color, borderColor: sm.space.color }}>
                          {sm.isLead ? "★ " : ""}{sm.space.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Workflows */}
        <TabsContent value="workflows" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {templates.map((tpl) => (
              <Card key={tpl.id} className="border-gray-200">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="text-sm font-bold text-[#17212b]">{tpl.name}</p>
                      {tpl.space && (
                        <Badge variant="outline" className="text-[10px] mt-1" style={{ color: tpl.space.color }}>
                          {tpl.space.name}
                        </Badge>
                      )}
                    </div>
                    {tpl.isDefault && <Badge className="bg-[#e2f1ef] text-[#0d5f59] text-xs">Default</Badge>}
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    <div className="bg-gray-50 rounded-lg p-2 text-center">
                      <p className="text-base font-bold text-[#17212b]">{tpl._count.stageTemplates}</p>
                      <p className="text-[10px] text-[#8492a1]">Stages</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-2 text-center">
                      <p className="text-base font-bold text-[#17212b]">{tpl._count.instances}</p>
                      <p className="text-[10px] text-[#8492a1]">In use</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Conversion Rules */}
        <TabsContent value="conversion-rules" className="mt-4">
          <div className="space-y-3">
            {conversionRules.map((rule) => (
              <Card key={rule.id} className="border-gray-200">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 flex-wrap">
                    <Badge variant="outline" className="text-sm font-semibold px-3 py-1" style={{ color: rule.fromSpace.color, borderColor: rule.fromSpace.color }}>
                      {rule.fromSpace.name}
                    </Badge>
                    <ArrowRight className="w-4 h-4 text-[#167f78] flex-shrink-0" />
                    <Badge variant="outline" className="text-sm font-semibold px-3 py-1" style={{ color: rule.toSpace.color, borderColor: rule.toSpace.color }}>
                      {rule.toSpace.name}
                    </Badge>
                  </div>
                  <div className="mt-3 space-y-1.5">
                    <p className="text-xs"><span className="font-medium text-[#667482]">Button label:</span> <span className="text-[#17212b]">{rule.buttonLabel}</span></p>
                    <div className="flex items-center gap-3 text-xs text-[#667482] flex-wrap">
                      {rule.transferDocuments && <span className="flex items-center gap-1"><span className="text-green-600">✓</span> Transfer documents</span>}
                      {rule.transferIssues && <span className="flex items-center gap-1"><span className="text-green-600">✓</span> Transfer issues</span>}
                      {rule.transferDecisions && <span className="flex items-center gap-1"><span className="text-green-600">✓</span> Transfer decisions</span>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Fields & Statuses */}
        <TabsContent value="fields-statuses" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                title: "Folder Statuses",
                items: ["Active", "In Progress", "On Hold", "Pending Handover", "Converted", "Completed", "Archived"],
              },
              {
                title: "Task Statuses",
                items: ["Not Started", "In Progress", "Waiting", "Blocked", "Completed"],
              },
              {
                title: "Issue Statuses",
                items: ["Open", "In Review", "Waiting for Decision", "Waiting for Client", "Waiting for Subcon", "Resolved", "Closed"],
              },
              {
                title: "Document Categories",
                items: ["Quotation", "Invoice", "Contract / LOA", "Drawing", "Site Photo", "Client Approval", "Subcon Quotation", "Material Reference", "Progress Claim", "Handover Document", "Defect Photo", "Other"],
              },
            ].map((group) => (
              <Card key={group.title} className="border-gray-200">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">{group.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map((item) => (
                      <Badge key={item} variant="outline" className="text-xs rounded-full">{item}</Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
