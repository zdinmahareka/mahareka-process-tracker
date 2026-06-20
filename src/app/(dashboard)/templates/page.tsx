import prisma from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, CheckSquare } from "lucide-react";

export default async function TemplatesPage() {
  const templates = await prisma.workflowTemplate.findMany({
    where: { isActive: true },
    include: {
      space: { select: { name: true, color: true } },
      stageTemplates: {
        include: {
          subworkflowTemplates: {
            include: { taskTemplates: true },
          },
        },
        orderBy: { order: "asc" },
      },
      _count: { select: { instances: true } },
    },
  });

  return (
    <div className="p-4 md:p-6 max-w-screen-xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#17212b]">Workflow Templates</h1>
        <p className="text-sm text-[#667482] mt-0.5">Reusable workflow templates for each Space</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {templates.map((tpl) => (
          <Card key={tpl.id} className="border-gray-200">
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-sm font-bold">{tpl.name}</CardTitle>
                  {tpl.space && (
                    <Badge variant="outline" className="mt-1 text-xs" style={{ color: tpl.space.color, borderColor: tpl.space.color }}>
                      {tpl.space.name}
                    </Badge>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xs text-[#8492a1]">{tpl._count.instances} in use</p>
                  {tpl.isDefault && <Badge className="text-xs bg-[#e2f1ef] text-[#0d5f59] mt-1">Default</Badge>}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {tpl.stageTemplates.map((stage, i) => (
                  <div key={stage.id} className="flex items-start gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-[#e2f1ef] flex items-center justify-center text-[10px] font-bold text-[#167f78] flex-shrink-0 mt-0.5">
                      {i + 1}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#17212b]">{stage.name}</p>
                      <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                        {stage.subworkflowTemplates.map((sub) => (
                          <span key={sub.id} className="text-[10px] text-[#8492a1]">
                            {sub.name} ({sub.taskTemplates.length} tasks)
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
