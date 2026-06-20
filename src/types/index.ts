export type UserRole =
  | "ADMIN"
  | "DIRECTOR"
  | "SPACE_LEAD"
  | "FOLDER_PIC"
  | "TEAM_MEMBER"
  | "VIEWER";

export type FolderStatus =
  | "ACTIVE"
  | "IN_PROGRESS"
  | "ON_HOLD"
  | "PENDING_HANDOVER"
  | "CONVERTED"
  | "COMPLETED"
  | "ARCHIVED";

export type TaskStatus =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "WAITING"
  | "BLOCKED"
  | "COMPLETED";

export type IssueStatus =
  | "OPEN"
  | "IN_REVIEW"
  | "WAITING_FOR_DECISION"
  | "WAITING_FOR_CLIENT"
  | "WAITING_FOR_SUBCON"
  | "RESOLVED"
  | "CLOSED";

export type IssueType =
  | "ISSUE"
  | "RFI"
  | "DECISION_REQUIRED"
  | "CLARIFICATION"
  | "SITE_PROBLEM"
  | "DESIGN_CONFLICT"
  | "MATERIAL_ISSUE"
  | "SUBCON_ISSUE"
  | "CLIENT_INSTRUCTION"
  | "VARIATION_VO"
  | "DEFECT"
  | "RISK";

export type DecisionStatus = "PENDING" | "APPROVED" | "REJECTED" | "SUPERSEDED";

export type Priority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type DocumentCategory =
  | "QUOTATION"
  | "INVOICE"
  | "CONTRACT_LOA"
  | "DRAWING"
  | "SITE_PHOTO"
  | "CLIENT_APPROVAL"
  | "SUBCON_QUOTATION"
  | "MATERIAL_REFERENCE"
  | "PROGRESS_CLAIM"
  | "HANDOVER_DOCUMENT"
  | "DEFECT_PHOTO"
  | "OTHER";

export const ISSUE_TYPE_LABELS: Record<IssueType, string> = {
  ISSUE: "Issue",
  RFI: "RFI",
  DECISION_REQUIRED: "Decision Required",
  CLARIFICATION: "Clarification",
  SITE_PROBLEM: "Site Problem",
  DESIGN_CONFLICT: "Design Conflict",
  MATERIAL_ISSUE: "Material Issue",
  SUBCON_ISSUE: "Subcon Issue",
  CLIENT_INSTRUCTION: "Client Instruction",
  VARIATION_VO: "Variation / VO",
  DEFECT: "Defect",
  RISK: "Risk",
};

export const ISSUE_STATUS_LABELS: Record<IssueStatus, string> = {
  OPEN: "Open",
  IN_REVIEW: "In Review",
  WAITING_FOR_DECISION: "Waiting for Decision",
  WAITING_FOR_CLIENT: "Waiting for Client",
  WAITING_FOR_SUBCON: "Waiting for Subcon",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  NOT_STARTED: "Not Started",
  IN_PROGRESS: "In Progress",
  WAITING: "Waiting",
  BLOCKED: "Blocked",
  COMPLETED: "Completed",
};

export const FOLDER_STATUS_LABELS: Record<FolderStatus, string> = {
  ACTIVE: "Active",
  IN_PROGRESS: "In Progress",
  ON_HOLD: "On Hold",
  PENDING_HANDOVER: "Pending Handover",
  CONVERTED: "Converted",
  COMPLETED: "Completed",
  ARCHIVED: "Archived",
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  QUOTATION: "Quotation",
  INVOICE: "Invoice",
  CONTRACT_LOA: "Contract / LOA",
  DRAWING: "Drawing",
  SITE_PHOTO: "Site Photo",
  CLIENT_APPROVAL: "Client Approval",
  SUBCON_QUOTATION: "Subcon Quotation",
  MATERIAL_REFERENCE: "Material Reference",
  PROGRESS_CLAIM: "Progress Claim",
  HANDOVER_DOCUMENT: "Handover Document",
  DEFECT_PHOTO: "Defect Photo",
  OTHER: "Other",
};

export const DECISION_STATUS_LABELS: Record<DecisionStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  SUPERSEDED: "Superseded",
};
