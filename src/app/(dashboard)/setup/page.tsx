import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight } from "lucide-react";
import { SpacesPanel } from "@/components/setup/spaces-panel";
import { TeamPanel } from "@/components/setup/team-panel";

export default async function SetupPage() {
  const session = await auth();

  const [spaces, users, templates, conversionRules] = await Promise.all([
    prisma.space.findMany({
      orderBy: { order: "asc" },
      include: { _count: { select: { folders: true, members: true } } },
    }),
    prisma.user.findMany({
      orderBy: { name: "asc" },
      include: { spaceMembers: { include: { space: { select: { id: true, name: true, color: true } } } } },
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

  const spacesForPanel = spaces.map((s) => ({
    id: s.id, name: s.name, slug: s.slug, description: s.description,
    color: s.color, icon: s.icon, order: s.order, isActive: s.isActive,
    _count: s._count,
  }));

  const usersForPanel = users.map((u) => ({
    id: u.id, name: u.name ?? "", email: u.email ?? "", role: u.role, isActive: u.isActive,
    spaceMembers: u.spaceMembers.map((sm) => ({
      spaceId: sm.spaceId, isLead: sm.isLead,
      canCreateFolder: sm.canCreateFolder, canApproveHandover: sm.canApproveHandover, canArchive: sm.canArchive,
      space: sm.space,
    })),
  }));

  const spacesSimple = spaces.map((s) => ({ id: s.id, name: s.name, color: s.color }));

  return (
    <div className="p-4 md:p-6 max-w-screen-xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#17212b]">Setup</h1>
        <p className="text-sm text-[#667482] mt-0.5">Configure Spaces, Team, Workflows, and Conversion Rules</p>
      </div>

      <Tabs defaultValue="spaces">
        <TabsList className="h-auto bg-gray-100 p-1 flex flex-wrap gap-1">
          <TabsTrigger value="spaces" className="text-xs h-8">Spaces</TabsTrigger>
          <TabsTrigger value="team" className="text-xs h-8">Team</TabsTrigger>
          <TabsTrigger value="workflows" className="text-xs h-8">Workflows</TabsTrigger>
          <TabsTrigger value="conversion-rules" className="text-xs h-8">Conversion Rules</TabsTrigger>
          <TabsTrigger value="fields-statuses" className="text-xs h-8">Fields & Statuses</TabsTrigger>
        </TabsList>

        {/* Spaces */}
        <TabsContent value="spaces" className="mt-4">
          <SpacesPanel initialSpaces={spacesForPanel} />
        </TabsContent>

        {/* Team */}
        <TabsContent value="team" className="mt-4">
          <TeamPanel initialUsers={usersForPanel} spaces={spacesSimple} />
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
              { title: "Folder Statuses", items: ["Active", "In Progress", "On Hold", "Pending Handover", "Converted", "Completed", "Archived"] },
              { title: "Task Statuses", items: ["Not Started", "In Progress", "Waiting", "Blocked", "Completed"] },
              { title: "Issue Statuses", items: ["Open", "In Review", "Waiting for Decision", "Waiting for Client", "Waiting for Subcon", "Resolved", "Closed"] },
              { title: "Document Categories", items: ["Quotation", "Invoice", "Contract / LOA", "Drawing", "Site Photo", "Client Approval", "Subcon Quotation", "Material Reference", "Progress Claim", "Handover Document", "Defect Photo", "Other"] },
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
