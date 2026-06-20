import "dotenv/config";
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import bcrypt from "bcryptjs";

const pool = new Pool({ connectionString: process.env.DATABASE_URL!, ssl: { rejectUnauthorized: false } });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter } as any);

async function main() {
  console.log("🌱 Seeding database...");

  // ── Users ────────────────────────────────────────────────────────────────
  const adminPwd = await bcrypt.hash("admin123", 10);
  const userPwd = await bcrypt.hash("user123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@mahareka.com" },
    update: {},
    create: { name: "System Admin", email: "admin@mahareka.com", password: adminPwd, role: "ADMIN" },
  });

  const director = await prisma.user.upsert({
    where: { email: "director@mahareka.com" },
    update: {},
    create: { name: "Ahmad Razali", email: "director@mahareka.com", password: adminPwd, role: "DIRECTOR" },
  });

  const salesLead = await prisma.user.upsert({
    where: { email: "sales.lead@mahareka.com" },
    update: {},
    create: { name: "Nurul Ain", email: "sales.lead@mahareka.com", password: userPwd, role: "SPACE_LEAD" },
  });

  const designLead = await prisma.user.upsert({
    where: { email: "design.lead@mahareka.com" },
    update: {},
    create: { name: "Siti Hajar", email: "design.lead@mahareka.com", password: userPwd, role: "SPACE_LEAD" },
  });

  const pmLead = await prisma.user.upsert({
    where: { email: "pm.lead@mahareka.com" },
    update: {},
    create: { name: "Hafiz Zainuddin", email: "pm.lead@mahareka.com", password: userPwd, role: "SPACE_LEAD" },
  });

  const csLead = await prisma.user.upsert({
    where: { email: "cs.lead@mahareka.com" },
    update: {},
    create: { name: "Farah Nadia", email: "cs.lead@mahareka.com", password: userPwd, role: "SPACE_LEAD" },
  });

  const member1 = await prisma.user.upsert({
    where: { email: "amirul@mahareka.com" },
    update: {},
    create: { name: "Amirul Azri", email: "amirul@mahareka.com", password: userPwd, role: "TEAM_MEMBER" },
  });

  const member2 = await prisma.user.upsert({
    where: { email: "zainab@mahareka.com" },
    update: {},
    create: { name: "Zainab Hussin", email: "zainab@mahareka.com", password: userPwd, role: "TEAM_MEMBER" },
  });

  const member3 = await prisma.user.upsert({
    where: { email: "reza@mahareka.com" },
    update: {},
    create: { name: "Reza Hatta", email: "reza@mahareka.com", password: userPwd, role: "FOLDER_PIC" },
  });

  console.log("✅ Users created");

  // ── Spaces ───────────────────────────────────────────────────────────────
  const spaceDefs = [
    { name: "Sales & Marketing", slug: "sales", color: "#2764b3", icon: "TrendingUp", order: 1 },
    { name: "Design / Fulfillment", slug: "design", color: "#6e5aa8", icon: "Palette", order: 2 },
    { name: "Project Management / Construction", slug: "project-management", color: "#167f78", icon: "HardHat", order: 3 },
    { name: "Customer Success", slug: "customer-success", color: "#2d8454", icon: "HeartHandshake", order: 4 },
    { name: "Business Development", slug: "business-dev", color: "#b9721b", icon: "Briefcase", order: 5 },
    { name: "System & Automation", slug: "system", color: "#667482", icon: "Settings2", order: 6 },
    { name: "Finance & Admin", slug: "finance", color: "#b84242", icon: "DollarSign", order: 7 },
  ];

  const spaces: Record<string, any> = {};
  for (const def of spaceDefs) {
    spaces[def.slug] = await prisma.space.upsert({
      where: { slug: def.slug },
      update: {},
      create: { ...def, description: `${def.name} department space` },
    });
  }
  console.log("✅ Spaces created");

  // ── Space Members ─────────────────────────────────────────────────────────
  const memberDefs = [
    { userId: salesLead.id, spaceId: spaces["sales"].id, isLead: true, canCreateFolder: true, canApproveHandover: true },
    { userId: designLead.id, spaceId: spaces["design"].id, isLead: true, canCreateFolder: true, canApproveHandover: true },
    { userId: pmLead.id, spaceId: spaces["project-management"].id, isLead: true, canCreateFolder: true, canApproveHandover: true },
    { userId: csLead.id, spaceId: spaces["customer-success"].id, isLead: true, canCreateFolder: true, canApproveHandover: true },
    { userId: member1.id, spaceId: spaces["sales"].id },
    { userId: member1.id, spaceId: spaces["design"].id },
    { userId: member2.id, spaceId: spaces["project-management"].id },
    { userId: member3.id, spaceId: spaces["design"].id, canCreateFolder: true },
    { userId: member3.id, spaceId: spaces["project-management"].id, canCreateFolder: true },
    { userId: director.id, spaceId: spaces["sales"].id },
    { userId: director.id, spaceId: spaces["business-dev"].id, isLead: true },
    { userId: admin.id, spaceId: spaces["system"].id, isLead: true, canCreateFolder: true, canApproveHandover: true, canArchive: true },
  ];

  for (const m of memberDefs) {
    await prisma.spaceMember.upsert({
      where: { userId_spaceId: { userId: m.userId, spaceId: m.spaceId } },
      update: {},
      create: {
        userId: m.userId,
        spaceId: m.spaceId,
        isLead: m.isLead ?? false,
        canCreateFolder: m.canCreateFolder ?? false,
        canApproveHandover: m.canApproveHandover ?? false,
        canArchive: m.canArchive ?? false,
      },
    });
  }
  console.log("✅ Space members created");

  // ── Workflow Templates ────────────────────────────────────────────────────
  const salesTpl = await prisma.workflowTemplate.create({
    data: {
      name: "Sales Standard Workflow",
      description: "Standard sales pipeline workflow",
      spaceId: spaces["sales"].id,
      isDefault: true,
      stageTemplates: {
        create: [
          {
            name: "Lead Qualification",
            order: 0,
            subworkflowTemplates: {
              create: [
                {
                  name: "Initial Contact",
                  order: 0,
                  taskTemplates: {
                    create: [
                      { name: "Identify lead source", order: 0, priority: "MEDIUM" },
                      { name: "Initial phone/email contact", order: 1, priority: "HIGH" },
                      { name: "Qualify budget and timeline", order: 2, priority: "HIGH" },
                    ],
                  },
                },
              ],
            },
          },
          {
            name: "Proposal & Presentation",
            order: 1,
            subworkflowTemplates: {
              create: [
                {
                  name: "Proposal Preparation",
                  order: 0,
                  taskTemplates: {
                    create: [
                      { name: "Site visit", order: 0, priority: "HIGH" },
                      { name: "Prepare concept proposal", order: 1, priority: "HIGH" },
                      { name: "Internal review", order: 2, priority: "MEDIUM" },
                      { name: "Present to client", order: 3, priority: "HIGH" },
                    ],
                  },
                },
              ],
            },
          },
          {
            name: "Closing",
            order: 2,
            subworkflowTemplates: {
              create: [
                {
                  name: "Negotiation & Sign-off",
                  order: 0,
                  taskTemplates: {
                    create: [
                      { name: "Negotiate terms", order: 0, priority: "HIGH" },
                      { name: "Get LOA / Contract signed", order: 1, priority: "CRITICAL" },
                      { name: "Collect deposit", order: 2, priority: "CRITICAL" },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  });

  const designTpl = await prisma.workflowTemplate.create({
    data: {
      name: "Design Standard Workflow",
      spaceId: spaces["design"].id,
      isDefault: true,
      stageTemplates: {
        create: [
          {
            name: "Concept Design",
            order: 0,
            subworkflowTemplates: {
              create: [
                {
                  name: "Design Brief",
                  order: 0,
                  taskTemplates: {
                    create: [
                      { name: "Client design brief discussion", order: 0, priority: "HIGH" },
                      { name: "Prepare mood board", order: 1, priority: "MEDIUM" },
                      { name: "Concept design presentation", order: 2, priority: "HIGH" },
                    ],
                  },
                },
              ],
            },
          },
          {
            name: "Detailed Design",
            order: 1,
            subworkflowTemplates: {
              create: [
                {
                  name: "Working Drawings",
                  order: 0,
                  taskTemplates: {
                    create: [
                      { name: "Floor plan layout", order: 0, priority: "HIGH" },
                      { name: "Elevation drawings", order: 1, priority: "HIGH" },
                      { name: "Material schedule", order: 2, priority: "MEDIUM" },
                      { name: "Client approval of drawings", order: 3, priority: "CRITICAL" },
                    ],
                  },
                },
              ],
            },
          },
          {
            name: "Procurement",
            order: 2,
            subworkflowTemplates: {
              create: [
                {
                  name: "Material & Subcon",
                  order: 0,
                  taskTemplates: {
                    create: [
                      { name: "Get material quotes", order: 0, priority: "HIGH" },
                      { name: "Subcon quotation", order: 1, priority: "HIGH" },
                      { name: "BQ preparation", order: 2, priority: "HIGH" },
                      { name: "Final BQ approval", order: 3, priority: "CRITICAL" },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  });

  const pmTpl = await prisma.workflowTemplate.create({
    data: {
      name: "Construction Standard Workflow",
      spaceId: spaces["project-management"].id,
      isDefault: true,
      stageTemplates: {
        create: [
          {
            name: "Site Preparation",
            order: 0,
            subworkflowTemplates: {
              create: [
                {
                  name: "Setup & Protection",
                  order: 0,
                  taskTemplates: {
                    create: [
                      { name: "Site survey", order: 0, priority: "HIGH" },
                      { name: "Protection of existing items", order: 1, priority: "HIGH" },
                      { name: "Hacking / Demolition works", order: 2, priority: "MEDIUM" },
                    ],
                  },
                },
              ],
            },
          },
          {
            name: "Main Construction",
            order: 1,
            subworkflowTemplates: {
              create: [
                {
                  name: "Structural & M&E",
                  order: 0,
                  taskTemplates: {
                    create: [
                      { name: "Plumbing rough-in", order: 0, priority: "HIGH" },
                      { name: "Electrical rough-in", order: 1, priority: "HIGH" },
                      { name: "Masonry / partitioning works", order: 2, priority: "HIGH" },
                      { name: "Ceiling works", order: 3, priority: "MEDIUM" },
                      { name: "Flooring works", order: 4, priority: "HIGH" },
                    ],
                  },
                },
              ],
            },
          },
          {
            name: "Finishing",
            order: 2,
            subworkflowTemplates: {
              create: [
                {
                  name: "Fit-out & Finishing",
                  order: 0,
                  taskTemplates: {
                    create: [
                      { name: "Painting works", order: 0, priority: "MEDIUM" },
                      { name: "Joinery installation", order: 1, priority: "HIGH" },
                      { name: "Fixture installation", order: 2, priority: "HIGH" },
                      { name: "Deep cleaning", order: 3, priority: "MEDIUM" },
                    ],
                  },
                },
              ],
            },
          },
          {
            name: "Handover",
            order: 3,
            subworkflowTemplates: {
              create: [
                {
                  name: "DLP & Sign-off",
                  order: 0,
                  taskTemplates: {
                    create: [
                      { name: "Snag list walkthrough", order: 0, priority: "HIGH" },
                      { name: "Rectification works", order: 1, priority: "HIGH" },
                      { name: "Client handover sign-off", order: 2, priority: "CRITICAL" },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  });

  console.log("✅ Workflow templates created");

  // ── Conversion Rules ──────────────────────────────────────────────────────
  const convRules = [
    { fromSpaceId: spaces["sales"].id, toSpaceId: spaces["design"].id, buttonLabel: "Convert to Design" },
    { fromSpaceId: spaces["design"].id, toSpaceId: spaces["project-management"].id, buttonLabel: "Convert to Project Management" },
    { fromSpaceId: spaces["project-management"].id, toSpaceId: spaces["customer-success"].id, buttonLabel: "Convert to Customer Success" },
    { fromSpaceId: spaces["sales"].id, toSpaceId: spaces["business-dev"].id, buttonLabel: "Escalate to Business Dev" },
  ];

  for (const rule of convRules) {
    await prisma.conversionRule.create({ data: rule });
  }
  console.log("✅ Conversion rules created");

  // ── Sample Folders & Workflow Instances ──────────────────────────────────
  const now = new Date();
  const future30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const future60 = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
  const past10 = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);

  const royalSalesFolder = await prisma.folder.create({
    data: {
      name: "Royal Chulan Lead / Opportunity",
      folderType: "Lead",
      client: "Royal Chulan Hotel",
      spaceId: spaces["sales"].id,
      status: "CONVERTED",
      picId: salesLead.id,
      createdById: salesLead.id,
      dueDate: past10,
      notes: "High-value hotel renovation project. Successfully converted to Design.",
    },
  });

  await prisma.workflowInstance.create({
    data: {
      folderId: royalSalesFolder.id,
      templateId: salesTpl.id,
      name: "Sales Standard Workflow",
      stageInstances: {
        create: [
          { name: "Lead Qualification", order: 0, status: "COMPLETED" },
          { name: "Proposal & Presentation", order: 1, status: "COMPLETED" },
          { name: "Closing", order: 2, status: "COMPLETED" },
        ],
      },
    },
  });

  const royalDesignFolder = await prisma.folder.create({
    data: {
      name: "Royal Chulan Design Project",
      folderType: "Design Project",
      client: "Royal Chulan Hotel",
      spaceId: spaces["design"].id,
      status: "IN_PROGRESS",
      picId: designLead.id,
      createdById: salesLead.id,
      dueDate: future30,
    },
  });

  const designWorkflow = await prisma.workflowInstance.create({
    data: {
      folderId: royalDesignFolder.id,
      templateId: designTpl.id,
      name: "Design Standard Workflow",
      stageInstances: {
        create: [
          { name: "Concept Design", order: 0, status: "COMPLETED" },
          { name: "Detailed Design", order: 1, status: "IN_PROGRESS" },
          { name: "Procurement", order: 2, status: "NOT_STARTED" },
        ],
      },
    },
    include: { stageInstances: true },
  });

  await prisma.folderLink.create({
    data: {
      previousFolderId: royalSalesFolder.id,
      nextFolderId: royalDesignFolder.id,
      linkType: "CONVERSION",
      transferNotes: "Converted after LOA signed. Client approved concept designs.",
    },
  });

  const royalPMFolder = await prisma.folder.create({
    data: {
      name: "Royal Chulan Construction",
      folderType: "Construction Project",
      client: "Royal Chulan Hotel",
      spaceId: spaces["project-management"].id,
      status: "ACTIVE",
      picId: pmLead.id,
      createdById: designLead.id,
      dueDate: future60,
    },
  });

  const pmWorkflow = await prisma.workflowInstance.create({
    data: {
      folderId: royalPMFolder.id,
      templateId: pmTpl.id,
      name: "Construction Standard Workflow",
      stageInstances: {
        create: [
          { name: "Site Preparation", order: 0, status: "IN_PROGRESS" },
          { name: "Main Construction", order: 1, status: "NOT_STARTED" },
          { name: "Finishing", order: 2, status: "NOT_STARTED" },
          { name: "Handover", order: 3, status: "NOT_STARTED" },
        ],
      },
    },
    include: { stageInstances: true },
  });

  await prisma.folderLink.create({
    data: {
      previousFolderId: royalDesignFolder.id,
      nextFolderId: royalPMFolder.id,
      linkType: "CONVERSION",
      transferNotes: "All approved drawings transferred. BQ signed off.",
    },
  });

  await prisma.folder.create({
    data: {
      name: "MyeongDong Topokki Proposal",
      folderType: "Lead",
      client: "MyeongDong Topokki Sdn Bhd",
      spaceId: spaces["sales"].id,
      status: "IN_PROGRESS",
      picId: member1.id,
      createdById: salesLead.id,
      dueDate: future30,
    },
  });

  await prisma.folder.create({
    data: {
      name: "Coffee Dreamer Cafe Revamp",
      folderType: "Opportunity",
      client: "Coffee Dreamer Sdn Bhd",
      spaceId: spaces["sales"].id,
      status: "ON_HOLD",
      picId: salesLead.id,
      createdById: salesLead.id,
      dueDate: future60,
    },
  });

  await prisma.folder.create({
    data: {
      name: "Petronas Training Centre DLP",
      folderType: "After Sales",
      client: "Petronas",
      spaceId: spaces["customer-success"].id,
      status: "ACTIVE",
      picId: csLead.id,
      createdById: pmLead.id,
      dueDate: future30,
    },
  });

  await prisma.folder.create({
    data: {
      name: "Kuala Lumpur Hotel Cluster Pitch",
      folderType: "Business Development",
      client: "Internal",
      spaceId: spaces["business-dev"].id,
      status: "IN_PROGRESS",
      picId: director.id,
      createdById: director.id,
      dueDate: future30,
    },
  });

  console.log("✅ Folders created");

  // ── Tasks ─────────────────────────────────────────────────────────────────
  const detailedDesignStage = designWorkflow.stageInstances.find((s) => s.name === "Detailed Design");
  const sitePrepStage = pmWorkflow.stageInstances.find((s) => s.name === "Site Preparation");

  if (detailedDesignStage) {
    await prisma.task.createMany({
      data: [
        { folderId: royalDesignFolder.id, stageInstanceId: detailedDesignStage.id, subworkflowName: "Working Drawings", name: "Floor plan layout", status: "COMPLETED", priority: "HIGH", assignedToId: designLead.id, dueDate: past10, completedAt: past10, order: 0 },
        { folderId: royalDesignFolder.id, stageInstanceId: detailedDesignStage.id, subworkflowName: "Working Drawings", name: "Elevation drawings", status: "IN_PROGRESS", priority: "HIGH", assignedToId: member3.id, dueDate: future30, order: 1 },
        { folderId: royalDesignFolder.id, stageInstanceId: detailedDesignStage.id, subworkflowName: "Working Drawings", name: "Material schedule", status: "NOT_STARTED", priority: "MEDIUM", assignedToId: member1.id, dueDate: future30, order: 2 },
        { folderId: royalDesignFolder.id, stageInstanceId: detailedDesignStage.id, subworkflowName: "Working Drawings", name: "Client approval of drawings", status: "NOT_STARTED", priority: "CRITICAL", assignedToId: designLead.id, dueDate: future60, order: 3 },
      ],
    });
  }

  if (sitePrepStage) {
    await prisma.task.createMany({
      data: [
        { folderId: royalPMFolder.id, stageInstanceId: sitePrepStage.id, subworkflowName: "Setup & Protection", name: "Site survey", status: "COMPLETED", priority: "HIGH", assignedToId: pmLead.id, dueDate: past10, completedAt: past10, order: 0 },
        { folderId: royalPMFolder.id, stageInstanceId: sitePrepStage.id, subworkflowName: "Setup & Protection", name: "Protection of existing items", status: "IN_PROGRESS", priority: "HIGH", assignedToId: member2.id, dueDate: future30, order: 1 },
        { folderId: royalPMFolder.id, stageInstanceId: sitePrepStage.id, subworkflowName: "Setup & Protection", name: "Hacking / Demolition works", status: "BLOCKED", priority: "MEDIUM", assignedToId: member2.id, dueDate: future30, order: 2 },
      ],
    });
  }

  console.log("✅ Tasks created");

  // ── Issues ────────────────────────────────────────────────────────────────
  const issue1 = await prisma.issueTicket.create({
    data: {
      ticketNumber: "TKT-001",
      spaceId: spaces["design"].id,
      folderId: royalDesignFolder.id,
      stageInstanceId: detailedDesignStage?.id,
      title: "Client requested changes to lobby design after approval",
      description: "Client called requesting changes to the lobby ceiling design. This may affect the approved drawings and BQ.",
      issueType: "CLIENT_INSTRUCTION",
      status: "OPEN",
      priority: "HIGH",
      raisedById: designLead.id,
      responsibleId: designLead.id,
      decisionNeededFrom: "Director",
      dueDate: future30,
    },
  });

  const issue3 = await prisma.issueTicket.create({
    data: {
      ticketNumber: "TKT-002",
      spaceId: spaces["project-management"].id,
      folderId: royalPMFolder.id,
      stageInstanceId: sitePrepStage?.id,
      title: "Demolition work blocked — structural wall identified",
      description: "Contractor discovered the wall marked for hacking is load-bearing. Need structural engineer assessment before proceeding.",
      issueType: "SITE_PROBLEM",
      status: "WAITING_FOR_DECISION",
      priority: "CRITICAL",
      raisedById: pmLead.id,
      responsibleId: pmLead.id,
      decisionNeededFrom: "Director + Structural Engineer",
      dueDate: future30,
    },
  });

  const issue2 = await prisma.issueTicket.create({
    data: {
      ticketNumber: "TKT-003",
      spaceId: spaces["project-management"].id,
      folderId: royalPMFolder.id,
      title: "Tile material out of stock — need alternative",
      description: "Selected Porcelain tile (600x600 Italian import) is out of stock. Lead time 8 weeks.",
      issueType: "MATERIAL_ISSUE",
      status: "IN_REVIEW",
      priority: "HIGH",
      raisedById: member2.id,
      responsibleId: pmLead.id,
      dueDate: future30,
    },
  });

  await prisma.issueTicket.create({
    data: {
      ticketNumber: "TKT-004",
      spaceId: spaces["design"].id,
      folderId: royalDesignFolder.id,
      title: "RFI: Ceiling height confirmation for ballroom",
      description: "Need to confirm final ceiling height for ballroom area before finalising electrical drawings.",
      issueType: "RFI",
      status: "OPEN",
      priority: "MEDIUM",
      raisedById: member3.id,
      responsibleId: designLead.id,
      dueDate: future30,
    },
  });

  console.log("✅ Issue tickets created");

  // ── Decisions ─────────────────────────────────────────────────────────────
  await prisma.decision.create({
    data: {
      spaceId: spaces["design"].id,
      folderId: royalDesignFolder.id,
      stageInstanceId: detailedDesignStage?.id,
      issueId: issue1.id,
      title: "Lobby ceiling design — approved with minor revisions",
      description: "Client accepted the original concept with minor modification to pendant light placement.",
      status: "APPROVED",
      approvedById: director.id,
      decisionDate: past10,
      costImpact: "None",
      timeImpact: "+3 days for drawing revision",
      qualityImpact: "Improved as per client preference",
    },
  });

  await prisma.decision.create({
    data: {
      spaceId: spaces["project-management"].id,
      folderId: royalPMFolder.id,
      issueId: issue2.id,
      title: "Alternative tile — Approved Homogeneous 600x600 Domestic",
      description: "Approved substitution of Italian porcelain with local homogeneous tile of equivalent spec.",
      status: "APPROVED",
      approvedById: director.id,
      decisionDate: past10,
      costImpact: "-RM 8,500 (cheaper alternative)",
      timeImpact: "No delay",
      qualityImpact: "Equivalent quality confirmed by QS",
    },
  });

  console.log("✅ Decisions created");

  // ── Documents ─────────────────────────────────────────────────────────────
  const docDefs = [
    { folderId: royalDesignFolder.id, name: "Royal Chulan — Concept Design Presentation v2.pdf", category: "CLIENT_APPROVAL" as const, version: 2, uploadedById: designLead.id },
    { folderId: royalDesignFolder.id, name: "Royal Chulan — Floor Plan L1 v3.dwg", category: "DRAWING" as const, version: 3, uploadedById: member3.id },
    { folderId: royalDesignFolder.id, name: "Royal Chulan — LOA Signed.pdf", category: "CONTRACT_LOA" as const, version: 1, uploadedById: salesLead.id },
    { folderId: royalPMFolder.id, name: "Royal Chulan — Site Survey Report.pdf", category: "SITE_PHOTO" as const, version: 1, uploadedById: pmLead.id },
    { folderId: royalPMFolder.id, name: "Royal Chulan — BQ Approved v2.xlsx", category: "QUOTATION" as const, version: 2, uploadedById: pmLead.id },
  ];

  for (const doc of docDefs) {
    await prisma.document.create({ data: doc });
  }
  console.log("✅ Documents created");

  // ── Handover Checklist ────────────────────────────────────────────────────
  await prisma.handoverChecklistItem.createMany({
    data: [
      { folderId: royalDesignFolder.id, text: "All working drawings approved by client", isCompleted: false, order: 0 },
      { folderId: royalDesignFolder.id, text: "BQ signed off", isCompleted: true, order: 1 },
      { folderId: royalDesignFolder.id, text: "Material schedule finalised", isCompleted: false, order: 2 },
      { folderId: royalDesignFolder.id, text: "All open issues resolved or transferred", isCompleted: false, order: 3 },
      { folderId: royalDesignFolder.id, text: "Subcon list confirmed", isCompleted: true, order: 4 },
    ],
  });

  // ── Activity Logs ─────────────────────────────────────────────────────────
  await prisma.activityLog.createMany({
    data: [
      { folderId: royalDesignFolder.id, userId: designLead.id, action: "Folder created from conversion", details: "Converted from Sales folder: Royal Chulan Lead / Opportunity" },
      { folderId: royalDesignFolder.id, userId: member3.id, action: "Task updated", details: "Elevation drawings moved to In Progress" },
      { folderId: royalPMFolder.id, userId: pmLead.id, action: "Issue raised", details: "TKT-002: Structural wall identified during demolition" },
      { folderId: royalSalesFolder.id, userId: salesLead.id, action: "Folder converted", details: "Converted to Design Space — Royal Chulan Design Project" },
    ],
  });

  // ── Archived Folder ───────────────────────────────────────────────────────
  const archivedFolder = await prisma.folder.create({
    data: {
      name: "Bangsar Condo Renovation 2024",
      folderType: "Construction Project",
      client: "Mr. Daniel Lee",
      spaceId: spaces["project-management"].id,
      status: "ARCHIVED",
      isArchived: true,
      picId: pmLead.id,
      createdById: pmLead.id,
    },
  });

  await prisma.archiveRecord.create({
    data: {
      folderId: archivedFolder.id,
      archivedById: pmLead.id,
      closeReason: "Project completed and DLP expired",
      finalStatus: "COMPLETED",
      notes: "All works completed. Client satisfied. DLP 12 months ended May 2025.",
    },
  });

  console.log("✅ Archive record created");
  console.log("\n🎉 Seed complete!");
  console.log("\nLogin credentials:");
  console.log("  Admin:    admin@mahareka.com / admin123");
  console.log("  Director: director@mahareka.com / admin123");
  console.log("  Sales:    sales.lead@mahareka.com / user123");
  console.log("  Design:   design.lead@mahareka.com / user123");
  console.log("  PM:       pm.lead@mahareka.com / user123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
