import { getBoardConfig, type Project } from "@/lib/project-dashboard";

export type IssueType = "Epic" | "Feature" | "Task" | "Subtask" | "Bug";
export type IssuePriority = "Highest" | "High" | "Medium" | "Low" | "Lowest";

export type SprintItem = {
  id: string;
  code: string;
  name: string;
  goal: string;
  start: string;
  end: string;
  status: "planned" | "active" | "closed";
};

export type IssueLinkRelation = "blocks" | "blocked_by" | "relates" | "duplicates" | "clones";

export type IssueLink = {
  type: IssueLinkRelation;
  key: string;
};

export type IssueAttachment = {
  id: string;
  name: string;
  size?: string;
  url?: string;
};

export type IssueComment = {
  id: number;
  author: string;
  initials: string;
  text: string;
  time: string;
  replyTo?: number;
  edited?: boolean;
};

export type IssueHistoryEntry = {
  text: string;
  time: string;
  author?: string;
};

export type Issue = {
  id: string;
  key: string;
  title: string;
  status: string;
  type: IssueType;
  priority: IssuePriority;
  assignee: string;
  initials: string;
  color: string;
  comments: number;
  attachments: number;
  votes: number;
  tags: string[];
  ai?: string;
  description: string;
  env: string;
  release: string;
  sprint?: string;
  points?: string;
  parent?: string;
  workingOn?: string;
  touches?: string[];
  links?: IssueLink[];
  attachmentList?: IssueAttachment[];
  commentList?: IssueComment[];
  history?: IssueHistoryEntry[];
  watching?: boolean;
};

export type NotificationItem = {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
  projectId?: string;
  issueId?: string;
  kind: "mention" | "handoff" | "agent" | "sprint";
};

export type DealItem = {
  id: string;
  company: string;
  project: string;
  value: string;
  amountNumber: number;
  paid: string;
  stage: string;
  color: string;
  progress: number;
  docNumber: string;
  date: string;
  milestones: { label: string; amount: string }[];
};

export const seedNotifications: NotificationItem[] = [
  {
    id: "n-1",
    title: "Alex Morgan handed off APP-126 to QA",
    detail: "Passkey login & profile refresh ready for verification in Staging / QA",
    time: "12m ago",
    read: false,
    projectId: "app",
    issueId: "qa",
    kind: "handoff",
  },
  {
    id: "n-2",
    title: "Claude Code updated APP-119 via MCP",
    detail: "Prepared transactional email templates and attached test matrix",
    time: "45m ago",
    read: false,
    projectId: "app",
    issueId: "email",
    kind: "agent",
  },
  {
    id: "n-3",
    title: "Maya Chen mentioned you in APP-108",
    detail: "@Kittitee please confirm receipt tax breakdown layout",
    time: "2h ago",
    read: true,
    projectId: "app",
    issueId: "checkout",
    kind: "mention",
  },
];

export const seedDeals: DealItem[] = [
  {
    id: "deal-1",
    company: "Fern & Field Co.",
    project: "Storefront refresh",
    value: "฿480,000",
    amountNumber: 480000,
    paid: "2 / 3",
    stage: "Contract active",
    color: "avatar-mint",
    progress: 67,
    docNumber: "NO. QT-2026-018",
    date: "12 November 2026",
    milestones: [
      { label: "Contract signing · 30%", amount: "฿144,000" },
      { label: "UAT delivery · 40%", amount: "฿192,000" },
      { label: "Production launch · 30%", amount: "฿144,000" },
    ],
  },
  {
    id: "deal-2",
    company: "Morrow Studio",
    project: "Client portal",
    value: "฿265,000",
    amountNumber: 265000,
    paid: "1 / 3",
    stage: "Proposal sent",
    color: "avatar-coral",
    progress: 33,
    docNumber: "NO. QT-2026-021",
    date: "24 November 2026",
    milestones: [
      { label: "Discovery & IA · 30%", amount: "฿79,500" },
      { label: "Beta portal · 40%", amount: "฿106,000" },
      { label: "Final hand-off · 30%", amount: "฿79,500" },
    ],
  },
  {
    id: "deal-3",
    company: "Sunday Supply",
    project: "Mobile app v2",
    value: "฿720,000",
    amountNumber: 720000,
    paid: "0 / 4",
    stage: "Draft quotation",
    color: "avatar-sky",
    progress: 8,
    docNumber: "NO. QT-2026-025",
    date: "04 December 2026",
    milestones: [
      { label: "Kickoff deposit · 25%", amount: "฿180,000" },
      { label: "Core flows · 25%", amount: "฿180,000" },
      { label: "Store submission · 25%", amount: "฿180,000" },
      { label: "Post-launch care · 25%", amount: "฿180,000" },
    ],
  },
];

export type WorkspaceView =
  | "Board"
  | "Backlog & Sprints"
  | "Delivery Pipeline"
  | "Project Brief"
  | "Sales & Billing"
  | "Manager Insights"
  | "MCP & AI Integration"
  | "Team & Seat-Day Billing";

export const columns = ["To Do", "In Progress", "In Review", "Testing (UAT)", "Done"];

export const pipelineColumns = [
  "Development",
  "Staging / QA",
  "Testing (UAT)",
  "Production (Released)",
];

export const people = ["Alex Morgan", "Maya Chen", "Sam Rivera", "Nat Srisai"];

export const peopleAvatars: Record<string, [string, string]> = {
  "Alex Morgan": ["AM", "avatar-mint"],
  "Maya Chen": ["MC", "avatar-coral"],
  "Sam Rivera": ["SR", "avatar-lilac"],
  "Nat Srisai": ["NS", "avatar-sky"],
};

export const defaultProject: Project = {
  id: "app",
  name: "Storefront refresh",
  key: "APP",
  template: "Kanban",
  boardConfig: getBoardConfig("Kanban"),
  wipLimits: { "In Progress": 4, "In Review": 3 },
  role: "Project admin",
  openIssues: 7,
  assignedIssues: 3,
  lastUpdated: "Updated 12 min ago",
  updatedAt: 202611161200,
  favorite: true,
  color: "symbol-green",
  sample: true,
};

export const seedProjects: Project[] = [
  defaultProject,
  {
    id: "client",
    name: "Client portal",
    key: "CLT",
    template: "Scrum",
    boardConfig: getBoardConfig("Scrum"),
    role: "Member",
    openIssues: 12,
    assignedIssues: 4,
    sprintStatus: "Sprint 08 · 6 days left",
    lastUpdated: "Updated 1 hour ago",
    updatedAt: 202611161100,
    favorite: false,
    color: "symbol-coral",
    sample: true,
  },
  {
    id: "mobile",
    name: "Mobile app v2",
    key: "MOB",
    template: "Scrum",
    boardConfig: getBoardConfig("Scrum"),
    role: "Project admin",
    openIssues: 18,
    assignedIssues: 6,
    sprintStatus: "Sprint 14 · 2 days left",
    lastUpdated: "Updated yesterday",
    updatedAt: 202611151000,
    favorite: true,
    color: "symbol-blue",
    sample: true,
  },
  {
    id: "marketing",
    name: "Marketing site",
    key: "MKT",
    template: "Delivery Pipeline",
    boardConfig: getBoardConfig("Delivery Pipeline"),
    role: "Member",
    openIssues: 9,
    assignedIssues: 2,
    lastUpdated: "Updated Oct 29",
    updatedAt: 202610291200,
    favorite: false,
    color: "symbol-green",
    sample: true,
  },
  {
    id: "onboarding",
    name: "Customer onboarding",
    key: "ONB",
    template: "Kanban",
    boardConfig: getBoardConfig("Kanban"),
    role: "Member",
    openIssues: 5,
    assignedIssues: 1,
    lastUpdated: "Updated Oct 27",
    updatedAt: 202610271200,
    favorite: false,
    color: "symbol-coral",
    sample: true,
  },
  {
    id: "operations",
    name: "Operations hub",
    key: "OPS",
    template: "Delivery Pipeline",
    boardConfig: getBoardConfig("Delivery Pipeline"),
    role: "Project admin",
    openIssues: 14,
    assignedIssues: 3,
    lastUpdated: "Updated Oct 24",
    updatedAt: 202610241200,
    favorite: false,
    color: "symbol-blue",
    sample: true,
  },
];

export const seedIssues: Issue[] = [
  {
    id: "auth",
    key: "APP-104",
    title: "Add passkey authentication for returning customers",
    status: "In Progress",
    type: "Feature",
    priority: "High",
    assignee: "Alex Morgan",
    initials: "AM",
    color: "avatar-mint",
    comments: 8,
    attachments: 2,
    votes: 12,
    tags: ["Identity", "Web app"],
    description:
      "Make signing in effortless and more secure for returning customers.\n\n## Acceptance criteria\n- [ ] Support platform passkeys\n- [ ] Keep email as a fallback\n- [ ] Add recovery guidance",
    env: "Development",
    release: "v1.4.0",
  },
  {
    id: "checkout",
    key: "APP-108",
    title: "Redesign checkout confirmation and receipts",
    status: "To Do",
    type: "Feature",
    priority: "Medium",
    assignee: "Maya Chen",
    initials: "MC",
    color: "avatar-coral",
    comments: 3,
    attachments: 1,
    votes: 7,
    tags: ["Payments", "UX"],
    description: "Bring the new checkout experience through to a clear, reassuring confirmation.",
    env: "Development",
    release: "v1.4.0",
  },
  {
    id: "mobile",
    key: "APP-112",
    title: "Resolve image cropping on smaller mobile screens",
    status: "To Do",
    type: "Bug",
    priority: "Low",
    assignee: "Sam Rivera",
    initials: "SR",
    color: "avatar-lilac",
    comments: 2,
    attachments: 0,
    votes: 3,
    tags: ["Mobile"],
    description: "Some product images crop unexpectedly on narrow mobile viewports.",
    env: "Development",
    release: "v1.5.0",
  },
  {
    id: "email",
    key: "APP-119",
    title: "Send transactional updates to customers",
    status: "In Progress",
    type: "Task",
    priority: "Medium",
    assignee: "Nat Srisai",
    initials: "NS",
    color: "avatar-sky",
    comments: 5,
    attachments: 0,
    votes: 5,
    tags: ["Email"],
    description: "Prepare transactional email templates for customer audiences.",
    env: "Staging / QA",
    release: "v1.4.0",
    ai: "Claude Code",
  },
  {
    id: "billing",
    key: "APP-121",
    title: "Confirm seat-day totals against billing summary",
    status: "In Review",
    type: "Task",
    priority: "High",
    assignee: "Alex Morgan",
    initials: "AM",
    color: "avatar-mint",
    comments: 4,
    attachments: 1,
    votes: 8,
    tags: ["Billing"],
    description: "Confirm the workspace summary matches daily active seat usage.",
    env: "Staging / QA",
    release: "v1.4.0",
    ai: "Cursor",
  },
  {
    id: "qa",
    key: "APP-126",
    title: "Hand off customer profile refresh for QA review",
    status: "In Review",
    type: "Feature",
    priority: "Medium",
    assignee: "Nat Srisai",
    initials: "NS",
    color: "avatar-sky",
    comments: 6,
    attachments: 2,
    votes: 4,
    tags: ["Profiles", "API"],
    description:
      "The refresh endpoint is ready for QA verification.\n\n## QA checklist\n- [ ] Verify empty state\n- [ ] Check refresh feedback",
    env: "Staging / QA",
    release: "v1.4.0",
    ai: "Claude Code",
  },
  {
    id: "search",
    key: "APP-097",
    title: "Search results now include project documentation",
    status: "Testing (UAT)",
    type: "Feature",
    priority: "Low",
    assignee: "Maya Chen",
    initials: "MC",
    color: "avatar-coral",
    comments: 2,
    attachments: 0,
    votes: 6,
    tags: ["Search"],
    description: "Include project brief documents alongside issue search results.",
    env: "Testing (UAT)",
    release: "v1.3.2",
    ai: "Claude Code",
  },
  {
    id: "deploy",
    key: "APP-089",
    title: "Improve deployment history and release notes",
    status: "Done",
    type: "Task",
    priority: "Low",
    assignee: "Sam Rivera",
    initials: "SR",
    color: "avatar-lilac",
    comments: 1,
    attachments: 1,
    votes: 2,
    tags: ["Release"],
    description: "Release notes now clearly show recent deployments and contributors.",
    env: "Production (Released)",
    release: "v1.3.1",
  },
  {
    id: "export",
    key: "APP-091",
    title: "Add a downloadable CSV to the insights report",
    status: "Done",
    type: "Feature",
    priority: "Medium",
    assignee: "Alex Morgan",
    initials: "AM",
    color: "avatar-mint",
    comments: 3,
    attachments: 0,
    votes: 2,
    tags: ["Insights"],
    description: "Give managers a simple way to export a weekly throughput snapshot.",
    env: "Production (Released)",
    release: "v1.3.0",
    ai: "Cursor",
  },
];

export function statusClass(status: string): string {
  if (status === "In Progress" || status === "Development") return "dot-blue";
  if (status === "In Review" || status === "Staging / QA") return "dot-amber";
  if (status === "Testing (UAT)") return "dot-violet";
  if (status === "Done" || status.includes("Production")) return "dot-green";
  return "dot-gray";
}

export function getProjectSampleIssues(project: Project): Issue[] {
  const first = project.boardConfig[0] ?? "To Do";
  const second = project.boardConfig[1] ?? first;
  const third = project.boardConfig[2] ?? second;
  const activeSprintName = project.template === "Scrum" ? (project.sprintStatus?.split("·")[0]?.trim() || "Sprint 1") : undefined;
  return [
    {
      id: `${project.id}-1`,
      key: `${project.key}-101`,
      title: `Set up ${project.name.toLowerCase()} delivery workflow`,
      status: second,
      type: "Feature",
      priority: "High",
      assignee: "Alex Morgan",
      initials: "AM",
      color: "avatar-mint",
      comments: 2,
      attachments: 1,
      votes: 4,
      tags: [project.template],
      ai: "Claude Code",
      description: `Initial ${project.template} workflow setup for ${project.name}.`,
      env: "Development",
      release: "v1.0.0",
      points: "5",
      ...(activeSprintName ? { sprint: activeSprintName } : {}),
    },
    {
      id: `${project.id}-2`,
      key: `${project.key}-102`,
      title: "Review acceptance checklist with QA",
      status: third,
      type: "Task",
      priority: "Medium",
      assignee: "Maya Chen",
      initials: "MC",
      color: "avatar-coral",
      comments: 1,
      attachments: 0,
      votes: 2,
      tags: ["QA"],
      description: "Verify hand-off rules and status definitions in the project brief.",
      env: "Staging / QA",
      release: "v1.0.0",
      points: "3",
      ...(activeSprintName ? { sprint: activeSprintName } : {}),
    },
    {
      id: `${project.id}-3`,
      key: `${project.key}-103`,
      title: `Prepare backlog grooming notes for ${project.key}`,
      status: first,
      type: "Task",
      priority: "Low",
      assignee: "Nat Srisai",
      initials: "NS",
      color: "avatar-sky",
      comments: 0,
      attachments: 0,
      votes: 1,
      tags: ["Planning"],
      description: "Collect open customer feedback and prioritize next items.",
      env: "Development",
      release: "v1.1.0",
      points: "2",
    },
  ];
}
