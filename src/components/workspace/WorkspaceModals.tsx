import { useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Clock3,
  Code2,
  Eye,
  FileCode2,
  GitBranch,
  Info,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Maximize2,
  MessageSquare,
  Minimize2,
  Paperclip,
  Pencil,
  Play,
  Plus,
  Quote,
  Search,
  Sparkles,
  SquareKanban,
  Strikethrough,
  Trash2,
  X,
} from "lucide-react";

import type { Project } from "@/lib/project-dashboard";
import {
  people,
  peopleAvatars,
  pipelineColumns,
  type Issue,
  type IssuePriority,
  type IssueType,
  type SprintItem,
  type WorkspaceView,
} from "@/lib/workspace-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RichTextEditor, markdownToHtml } from "@/components/workspace/RichTextEditor";
import { runWorkrailAi } from "@/lib/ai-service";
import { useWorkspaceStore } from "@/lib/workspace-store";

export function GlobalSearchModal({
  projects,
  issues,
  issueProjects,
  onClose,
  onOpenProject,
  onOpenIssue,
  onNavigate,
}: {
  projects: Project[];
  issues: Issue[];
  issueProjects?: Record<string, Project>;
  onClose: () => void;
  onOpenProject: (project: Project) => void;
  onOpenIssue: (id: string, project?: Project) => void;
  onNavigate: (target: WorkspaceView) => void;
}) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const normalized = query.trim().toLowerCase();
  const matchingProjects = projects
    .filter((project) => !normalized || `${project.name} ${project.key}`.toLowerCase().includes(normalized))
    .slice(0, 5);
  const matchingIssues = issues
    .filter((issue) => !normalized || `${issue.key} ${issue.title} ${issue.assignee} ${issue.tags.join(" ")}`.toLowerCase().includes(normalized))
    .slice(0, 6);
  const pages = (
    [
      { title: "Projects", icon: <SquareKanban size={14} />, target: "Board" },
      { title: "Backlog & Sprints", icon: <CalendarDays size={14} />, target: "Backlog & Sprints" },
      { title: "Delivery Pipeline", icon: <GitBranch size={14} />, target: "Delivery Pipeline" },
      { title: "Project Brief", icon: <FileCode2 size={14} />, target: "Project Brief" },
      { title: "Manager Insights", icon: <Activity size={14} />, target: "Manager Insights" },
      { title: "Agent & MCP access", icon: <Code2 size={14} />, target: "MCP & AI Integration" },
      { title: "Users & Members", icon: <Sparkles size={14} />, target: "Users & Members" },
    ] satisfies { title: string; icon: ReactNode; target: WorkspaceView }[]
  ).filter((page) => !normalized || page.title.toLowerCase().includes(normalized));

  const flatActions: (() => void)[] = [
    ...matchingProjects.map((project) => () => onOpenProject(project)),
    ...matchingIssues.map((issue) => () => onOpenIssue(issue.id, issueProjects?.[issue.id])),
    ...pages.map((page) => () => onNavigate(page.target)),
  ];

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowDown") {
        if (flatActions.length > 0) {
          event.preventDefault();
          setActiveIndex((prev) => (prev + 1) % flatActions.length);
        }
      } else if (event.key === "ArrowUp") {
        if (flatActions.length > 0) {
          event.preventDefault();
          setActiveIndex((prev) => (prev - 1 + flatActions.length) % flatActions.length);
        }
      } else if (event.key === "Enter") {
        const action = flatActions[activeIndex];
        if (action) {
          event.preventDefault();
          action();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <div
      className="modal-scrim search-scrim"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="global-search-modal" role="dialog" aria-modal="true" aria-label="Global search">
        <div className="global-search-input">
          <Search size={17} />
          <Input
            autoFocus
            aria-label="Search issues, projects, and pages"
            placeholder={t.modals.searchPlaceholder}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <kbd>ESC</kbd>
        </div>
        <div className="global-search-results">
          {matchingProjects.length > 0 && (
            <div>
              <span className="search-group-label">{t.modals.searchSectionProjects}</span>
              {matchingProjects.map((project, idx) => (
                <button
                  key={project.id}
                  className={activeIndex === idx ? "is-highlighted" : ""}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => onOpenProject(project)}
                >
                  <span className={`project-symbol ${project.color}`}>{project.name.slice(0, 1)}</span>
                  <span>
                    <strong>{project.name}</strong>
                    <small>
                      {project.key} · {project.template}
                    </small>
                  </span>
                  <ChevronRight size={14} />
                </button>
              ))}
            </div>
          )}
          {matchingIssues.length > 0 && (
            <div>
              <span className="search-group-label">{t.modals.searchSectionIssues}</span>
              {matchingIssues.map((issue, idx) => {
                const flatIdx = matchingProjects.length + idx;
                const issueProj = issueProjects?.[issue.id];
                return (
                  <button
                    key={`${issueProj?.id ?? "p"}-${issue.id}`}
                    className={activeIndex === flatIdx ? "is-highlighted" : ""}
                    onMouseEnter={() => setActiveIndex(flatIdx)}
                    onClick={() => onOpenIssue(issue.id, issueProj)}
                  >
                    <span className={`type-icon type-${issue.type.toLowerCase()}`}>
                      {issue.type === "Bug" ? "◆" : issue.type === "Feature" ? "✦" : "≡"}
                    </span>
                    <span>
                      <strong>{issue.title}</strong>
                      <small>
                        {issue.key}
                        {issueProj ? ` (${issueProj.name})` : ""} · {issue.status} · {issue.assignee}
                      </small>
                    </span>
                    <ChevronRight size={14} />
                  </button>
                );
              })}
            </div>
          )}
          {pages.length > 0 && (
            <div>
              <span className="search-group-label">{t.modals.searchSectionPages}</span>
              {pages.map((page, idx) => {
                const flatIdx = matchingProjects.length + matchingIssues.length + idx;
                return (
                  <button
                    key={page.title}
                    className={activeIndex === flatIdx ? "is-highlighted" : ""}
                    onMouseEnter={() => setActiveIndex(flatIdx)}
                    onClick={() => onNavigate(page.target)}
                  >
                    {page.icon}
                    <span>
                      <strong>{page.title}</strong>
                    </span>
                    <ChevronRight size={14} />
                  </button>
                );
              })}
            </div>
          )}
          {matchingProjects.length + matchingIssues.length + pages.length === 0 && (
            <div className="global-search-empty">
              <Search size={18} />
              <span>{t.modals.noResults}</span>
            </div>
          )}
        </div>
        <div className="global-search-footer">
          <span>↑↓ Navigate · Enter Open · Search by project, key, issue, or page</span>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </section>
    </div>
  );
}

const typeDescriptions: Record<IssueType, string> = {
  Epic: "Epic — a large body of work that spans multiple issues or sprints.",
  Feature: "Feature — a new capability or customer-facing improvement.",
  Task: "Task — one piece of work someone can pick up and finish.",
  Subtask: "Subtask — a smaller step nested under a parent issue.",
  Bug: "Bug — unexpected behavior or a defect to investigate and fix.",
};

export function CreateIssueModal({
  projectName,
  projectKey,
  columns: projectColumns,
  defaultStatus,
  sprints,
  onClose,
  onCreate,
}: {
  projectName: string;
  projectKey: string;
  columns: string[];
  defaultStatus?: string | undefined;
  sprints: SprintItem[];
  onClose: () => void;
  onCreate: (data: FormData) => void;
}) {
  const { t } = useI18n();
  const initialStatus = defaultStatus && projectColumns.includes(defaultStatus)
    ? defaultStatus
    : projectColumns[1] ?? projectColumns[0] ?? "To Do";
  const [issueType, setIssueType] = useState<IssueType>("Task");
  const [priority, setPriority] = useState<IssuePriority>("Medium");
  const [description, setDescription] = useState("");

  return (
    <div
      className="modal-scrim"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        className="create-modal create-issue-rich"
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          onCreate(formData);
        }}
      >
        <input type="hidden" name="type" value={issueType} />
        <input type="hidden" name="priority" value={priority} />
        <div className="modal-header">
          <div>
            <span className="eyebrow">
              {projectKey} · CREATE_ISSUE · {projectName.toUpperCase()}
            </span>
            <h2>{t.board.newIssue}</h2>
          </div>
          <Button size="icon" variant="ghost" type="button" title="Close" onClick={onClose}>
            <X size={18} />
          </Button>
        </div>

        <div className="ci-section">
          <span className="ci-label">{t.modals.issueType}</span>
          <div className="ci-type-bar" role="radiogroup" aria-label="Issue type">
            {(["Epic", "Feature", "Task", "Subtask", "Bug"] as IssueType[]).map((item) => (
              <button
                type="button"
                key={item}
                className={issueType === item ? "is-selected" : ""}
                aria-pressed={issueType === item}
                onClick={() => setIssueType(item)}
              >
                <span className={`type-icon type-${item.toLowerCase()}`}>
                  {item === "Bug" ? "◆" : item === "Feature" ? "✦" : item === "Epic" ? "⚡" : item === "Subtask" ? "↳" : "≡"}
                </span>
                {item.toLowerCase()}
              </button>
            ))}
          </div>
          <p className="ci-hint">{typeDescriptions[issueType]}</p>
        </div>

        <label className="ci-section">
          <span className="ci-label">{t.modals.issueTitle}</span>
          <input name="title" className="cp-input" autoFocus placeholder={t.modals.issueTitle} required />
        </label>

        <div className="ci-section">
          <span className="ci-label">{t.modals.issuePriority}</span>
          <div className="ci-priority-row" role="radiogroup" aria-label="Priority">
            {(["Highest", "High", "Medium", "Low", "Lowest"] as IssuePriority[]).map((item) => (
              <button
                type="button"
                key={item}
                className={priority === item ? "is-selected" : ""}
                aria-pressed={priority === item}
                onClick={() => setPriority(item)}
              >
                <span className={`priority-dot priority-${item.toLowerCase()}`}>
                  {item === "Highest" ? "«" : item === "High" ? "↑" : item === "Low" ? "↓" : item === "Lowest" ? "»" : "="}
                </span>
                {item}
              </button>
            ))}
          </div>
          {priority === "Medium" && <p className="ci-hint">The default</p>}
        </div>

        <div className="form-grid">
          <label className="form-label">
            Status
            <select name="status" defaultValue={initialStatus}>
              {projectColumns.map((column) => (
                <option key={column}>{column}</option>
              ))}
            </select>
          </label>
          <label className="form-label">
            Assignee
            <select name="assignee" defaultValue="">
              <option value="">— unassigned</option>
              {people.map((person) => (
                <option key={person} value={person}>
                  {person}
                </option>
              ))}
            </select>
          </label>
          <label className="form-label">
            Sprint
            <select name="sprint" defaultValue="">
              <option value="">— backlog</option>
              {sprints.map((sprint) => (
                <option key={sprint.id} value={sprint.name}>
                  {sprint.name}
                </option>
              ))}
            </select>
          </label>
          <label className="form-label">
            Points
            <Input name="points" type="number" min={0} max={100} placeholder="e.g. 3" />
          </label>
        </div>

        <div className="form-grid">
          <label className="form-label ci-parent-field">
            Parent (optional)
            <Input name="parent" placeholder={`${projectKey}-1`} />
          </label>
          <label className="form-label ci-parent-field">
            Labels (comma-separated)
            <Input name="tags" placeholder="e.g. Identity, API, UX" />
          </label>
        </div>

        <div className="ci-section">
          <span className="ci-label">{t.modals.issueDescription}</span>
          <RichTextEditor
            name="description"
            value={description}
            onChange={setDescription}
            placeholder="Describe the work... paste or drop images and files"
            minHeight={148}
            showFooterHint
          />
        </div>

        <div className="modal-actions">
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            <Plus size={15} /> Create issue
          </Button>
        </div>
      </form>
    </div>
  );
}

function getSprintDays(start: string, end: string): number {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 14;
  return Math.max(1, Math.round((e - s) / 86_400_000) + 1);
}

export function SprintsModal({
  projectKey,
  sprints,
  boardColumns,
  wipLimits,
  onClose,
  onCreateSprint,
  onUpdateSprint,
  onUpdateBoardSettings,
  onOpenSprintIssues,
  onRequestStartSprint,
  onDeleteSprint,
}: {
  projectKey: string;
  sprints: SprintItem[];
  boardColumns?: string[];
  wipLimits?: Record<string, number> | undefined;
  onClose: () => void;
  onCreateSprint: (sprint: Omit<SprintItem, "id" | "status" | "code">) => void;
  onUpdateSprint?: (sprintId: string, updates: { name: string; goal: string; start: string; end: string }) => void;
  onUpdateBoardSettings?: (columns: string[], nextWipLimits: Record<string, number>) => void;
  onOpenSprintIssues: () => void;
  onRequestStartSprint: (sprint: SprintItem) => void;
  onDeleteSprint?: (sprint: SprintItem) => void;
}) {
  const { t, language } = useI18n();
  const [settingsTab, setSettingsTab] = useState<"sprints" | "columns">("sprints");
  const [editingSprintId, setEditingSprintId] = useState<string | null>(null);
  const [name, setName] = useState(`Sprint ${sprints.length + 1}`);
  const [goal, setGoal] = useState("");
  const [start, setStart] = useState("2026-12-01");
  const [end, setEnd] = useState("2026-12-14");

  const [columnsDraft, setColumnsDraft] = useState<string[]>(boardColumns ?? ["To Do", "In Progress", "In Review", "Done"]);
  const [wipDraft, setWipDraft] = useState<Record<string, number>>(wipLimits ?? {});
  const [newColumnName, setNewColumnName] = useState("");

  const resetSprintForm = () => {
    setEditingSprintId(null);
    setName(`Sprint ${sprints.length + 1}`);
    setGoal("");
    setStart("2026-12-01");
    setEnd("2026-12-14");
  };

  return (
    <div
      className="modal-scrim"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="create-project-modal sprints-modal" role="dialog" aria-modal="true" aria-labelledby="sprints-modal-title">
        <div className="create-project-head">
          <div>
            <span className="eyebrow">
              {projectKey} · {language === "th" ? "การจัดการโปรเจกต์" : "PROJECT ADMIN"}
            </span>
            <h2 id="sprints-modal-title">{language === "th" ? "ตั้งค่าโปรเจกต์ & สปรินต์" : "Project Settings & Sprints"}</h2>
          </div>
          <Button type="button" variant="ghost" size="icon" title="Close" onClick={onClose}>
            <X size={18} />
          </Button>
        </div>

        {onUpdateBoardSettings && (
          <div className="segmented" role="tablist" style={{ marginBottom: "14px", width: "fit-content" }}>
            <button
              type="button"
              role="tab"
              aria-selected={settingsTab === "sprints"}
              className={settingsTab === "sprints" ? "segment-active" : ""}
              onClick={() => setSettingsTab("sprints")}
            >
              {language === "th" ? "สปรินต์" : "Sprints"}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={settingsTab === "columns"}
              className={settingsTab === "columns" ? "segment-active" : ""}
              onClick={() => setSettingsTab("columns")}
            >
              {language === "th" ? "คอลัมน์ & WIP Limits" : "Columns & WIP Limits"}
            </button>
          </div>
        )}

        {settingsTab === "sprints" ? (
          <>
            <div className="sprints-list-box">
              {sprints.length === 0 ? (
                <div className="sprints-empty-box">No sprints yet</div>
              ) : (
                sprints.map((sprint) => (
                  <div key={sprint.id} className={`sprint-list-row ${editingSprintId === sprint.id ? "is-editing" : ""}`}>
                    <div>
                      <strong>
                        {sprint.code} · {sprint.name}
                      </strong>
                      <small>
                        {sprint.start} → {sprint.end}
                        {sprint.goal ? ` · ${sprint.goal}` : ""}
                      </small>
                    </div>
                    <div className="sprint-row-actions">
                      <span className={`sprint-status-pill status-${sprint.status}`}>
                        <i />{" "}
                        {sprint.status === "active"
                          ? language === "th"
                            ? "กำลังรัน"
                            : "Active"
                          : sprint.status === "closed"
                            ? language === "th"
                              ? "ปิดแล้ว"
                              : "Closed"
                            : language === "th"
                              ? "ยังไม่เริ่ม"
                              : "Not started"}
                      </span>
                      <Button type="button" size="sm" variant="outline" className="pill-control" onClick={onOpenSprintIssues}>
                        {language === "th" ? "ดูงานในสปรินต์" : "View issues"} <ArrowRight size={13} />
                      </Button>
                      {sprint.status === "planned" && (
                        <Button type="button" size="sm" className="create-button" onClick={() => onRequestStartSprint(sprint)}>
                          <Play size={12} /> {language === "th" ? "เริ่มสปรินต์" : "Start"}
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="icon"
                        variant={editingSprintId === sprint.id ? "secondary" : "outline"}
                        className="pill-control"
                        title={`Edit ${sprint.name}`}
                        onClick={() => {
                          setEditingSprintId(sprint.id);
                          setName(sprint.name);
                          setGoal(sprint.goal || "");
                          setStart(sprint.start);
                          setEnd(sprint.end);
                        }}
                      >
                        <Pencil size={13} />
                      </Button>
                      {sprint.status === "planned" && onDeleteSprint && (
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="pill-control"
                          title={`Delete ${sprint.name}`}
                          onClick={() => {
                            if (editingSprintId === sprint.id) resetSprintForm();
                            onDeleteSprint(sprint);
                          }}
                        >
                          <Trash2 size={13} />
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <form
              className="new-sprint-form"
              onSubmit={(event) => {
                event.preventDefault();
                const cleanName = name.trim();
                if (!cleanName) return;
                if (editingSprintId && onUpdateSprint) {
                  onUpdateSprint(editingSprintId, { name: cleanName, goal: goal.trim(), start, end });
                  resetSprintForm();
                } else {
                  onCreateSprint({ name: cleanName, goal: goal.trim(), start, end });
                  setName(`Sprint ${sprints.length + 2}`);
                  setGoal("");
                }
              }}
            >
              <span className="eyebrow">
                {editingSprintId
                  ? language === "th"
                    ? "แก้ไขสปรินต์"
                    : "EDIT SPRINT"
                  : t.board.newSprint}
              </span>
              <div className="form-grid">
                <label className="form-label">
                  {language === "th" ? "ชื่อสปรินต์" : "Name"}
                  <Input value={name} onChange={(event) => setName(event.target.value)} required />
                </label>
                <label className="form-label">
                  {language === "th" ? "เป้าหมาย (ไม่บังคับ)" : "Goal (optional)"}
                  <Input
                    value={goal}
                    onChange={(event) => setGoal(event.target.value)}
                    placeholder={language === "th" ? "เป้าหมายของสปรินต์นี้" : "Sprint objective"}
                  />
                </label>
                <label className="form-label">
                  {language === "th" ? "วันเริ่มต้น" : "Start"}
                  <Input type="date" value={start} onChange={(event) => setStart(event.target.value)} required />
                </label>
                <label className="form-label">
                  {language === "th" ? "วันสิ้นสุด" : "End"}
                  <Input type="date" value={end} onChange={(event) => setEnd(event.target.value)} required />
                </label>
              </div>
              <p className="cp-hint">
                {language === "th"
                  ? "เริ่มในวันถัดจากสปรินต์ล่าสุด ระยะเวลาเท่ากัน สามารถกำหนดวันที่เองได้"
                  : "Starts the day after the latest sprint ends, same length. Dates may overlap other sprints."}
              </p>
              <div className="sprints-form-actions">
                {editingSprintId && (
                  <Button type="button" variant="outline" onClick={resetSprintForm}>
                    {t.common.cancel}
                  </Button>
                )}
                <Button type="submit" className="create-button">
                  {editingSprintId ? (
                    <>
                      <Check size={15} /> {language === "th" ? "บันทึกการแก้ไข" : "Save changes"}
                    </>
                  ) : (
                    <>
                      <Plus size={15} /> {language === "th" ? "สร้างสปรินต์" : "Create sprint"}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </>
        ) : (
          <div className="columns-settings-panel">
            <p className="cp-hint" style={{ marginBottom: "10px" }}>
              {language === "th"
                ? "กำหนดชื่อคอลัมน์บนบอร์ดและขีดจำกัดงานที่ทำพร้อมกัน (WIP limit)"
                : "Customize board columns and optional Work-In-Progress (WIP) limits per lane."}
            </p>
            <div className="columns-settings-list">
              {columnsDraft.map((col, idx) => (
                <div key={`${col}-${idx}`} className="columns-settings-row">
                  <input
                    className="cp-input"
                    aria-label={`Column ${idx + 1} name`}
                    value={col}
                    onChange={(e) => {
                      const val = e.target.value;
                      setColumnsDraft((prev) => prev.map((c, i) => (i === idx ? val : c)));
                    }}
                  />
                  <label className="wip-limit-field">
                    <span>WIP</span>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      className="cp-input"
                      placeholder="∞"
                      aria-label={`WIP limit for ${col}`}
                      value={wipDraft[col] ?? ""}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setWipDraft((prev) => {
                          const next = { ...prev };
                          if (!raw || Number(raw) <= 0) delete next[col];
                          else next[col] = Number(raw);
                          return next;
                        });
                      }}
                    />
                  </label>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    disabled={columnsDraft.length <= 2}
                    title="Remove column"
                    onClick={() => setColumnsDraft((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
              ))}
            </div>
            <div className="columns-add-row">
              <input
                className="cp-input"
                placeholder={language === "th" ? "เพิ่มคอลัมน์ใหม่..." : "Add new column..."}
                value={newColumnName}
                onChange={(e) => setNewColumnName(e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const clean = newColumnName.trim();
                  if (!clean || columnsDraft.includes(clean)) return;
                  setColumnsDraft((prev) => [...prev, clean]);
                  setNewColumnName("");
                }}
              >
                <Plus size={14} /> {language === "th" ? "เพิ่มคอลัมน์" : "Add column"}
              </Button>
            </div>
            <div className="sprints-form-actions" style={{ marginTop: "14px" }}>
              <Button type="button" variant="outline" onClick={onClose}>
                {t.common.cancel}
              </Button>
              <Button
                type="button"
                className="create-button"
                onClick={() => {
                  const cleaned = columnsDraft.map((c) => c.trim()).filter(Boolean);
                  if (cleaned.length >= 2) {
                    onUpdateBoardSettings?.(cleaned, wipDraft);
                    onClose();
                  }
                }}
              >
                <Check size={14} /> {language === "th" ? "บันทึกการตั้งค่าบอร์ด" : "Save board settings"}
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export function CompleteSprintModal({
  projectKey,
  sprint,
  sprintIssues,
  plannedSprints,
  onClose,
  onConfirmComplete,
}: {
  projectKey: string;
  sprint: SprintItem;
  sprintIssues: Issue[];
  plannedSprints: SprintItem[];
  onClose: () => void;
  onConfirmComplete: (moveIncompleteToSprintName: string) => void;
}) {
  const { language } = useI18n();
  const [rolloverTarget, setRolloverTarget] = useState<string>(plannedSprints[0]?.name ?? "");
  const doneIssues = sprintIssues.filter((i) => i.status === "Done");
  const openIssues = sprintIssues.filter((i) => i.status !== "Done");

  return (
    <div
      className="modal-scrim"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="create-project-modal sprints-modal" role="dialog" aria-modal="true" aria-labelledby="complete-sprint-title">
        <div className="create-project-head">
          <div>
            <span className="eyebrow">
              COMPLETE SPRINT · {sprint.code} · {projectKey}
            </span>
            <h2 id="complete-sprint-title">
              {language === "th" ? `สรุปผลการปิด ${sprint.name}` : `Complete ${sprint.name}`}
            </h2>
          </div>
          <Button type="button" variant="ghost" size="icon" title="Close" onClick={onClose}>
            <X size={18} />
          </Button>
        </div>

        <div className="start-sprint-summary">
          <div className="start-sprint-stats">
            <div>
              <strong>{doneIssues.length}</strong>
              <small>{language === "th" ? "งานที่เสร็จ" : "completed"}</small>
            </div>
            <div>
              <strong>{openIssues.length}</strong>
              <small>{language === "th" ? "งานที่ค้าง" : "incomplete"}</small>
            </div>
            <div>
              <strong>
                {sprintIssues.length > 0 ? `${Math.round((doneIssues.length / sprintIssues.length) * 100)}%` : "100%"}
              </strong>
              <small>{language === "th" ? "อัตราสำเร็จ" : "completion"}</small>
            </div>
          </div>
        </div>

        {openIssues.length > 0 && (
          <div className="ci-section">
            <label className="form-label">
              {language === "th"
                ? `ย้ายงานที่ยังไม่เสร็จ (${openIssues.length} รายการ) ไปยัง:`
                : `Move ${openIssues.length} incomplete issue(s) to:`}
              <select value={rolloverTarget} onChange={(e) => setRolloverTarget(e.target.value)}>
                <option value="">{language === "th" ? "— แบ็กล็อก (Product backlog)" : "— Product backlog"}</option>
                {plannedSprints.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.code} · {s.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="drawer-linked-list" style={{ marginTop: "8px" }}>
              {openIssues.map((item) => (
                <div key={item.id} className="drawer-linked-row">
                  <code>{item.key}</code>
                  <span>{item.title}</span>
                  <small>{item.status}</small>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="sprints-form-actions">
          <Button type="button" variant="outline" onClick={onClose}>
            {language === "th" ? "ยกเลิก" : "Cancel"}
          </Button>
          <Button
            type="button"
            className="create-button"
            onClick={() => onConfirmComplete(rolloverTarget)}
          >
            <Check size={14} /> {language === "th" ? "ยืนยันปิดสปรินต์" : "Complete sprint"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function StartSprintModal({
  projectKey,
  sprint,
  sprintIssues,
  onClose,
  onConfirmStart,
}: {
  projectKey: string;
  sprint: SprintItem;
  sprintIssues: Issue[];
  onClose: () => void;
  onConfirmStart: (updates: { name: string; goal: string; start: string; end: string }) => void;
}) {
  const { t, language } = useI18n();
  const [name, setName] = useState(sprint.name);
  const [duration, setDuration] = useState("2 weeks");
  const [start, setStart] = useState(sprint.start);
  const [end, setEnd] = useState(sprint.end);
  const [goal, setGoal] = useState(sprint.goal);

  const days = getSprintDays(start, end);
  const totalPoints = sprintIssues.reduce((sum, issue) => sum + (Number(issue.points) || 0), 0);

  const applyDuration = (nextDuration: string) => {
    setDuration(nextDuration);
    const weeks = nextDuration === "1 week" ? 1 : nextDuration === "2 weeks" ? 2 : nextDuration === "3 weeks" ? 3 : nextDuration === "4 weeks" ? 4 : 0;
    if (weeks > 0) {
      const startDate = new Date(start);
      if (!Number.isNaN(startDate.getTime())) {
        const endDate = new Date(startDate.getTime() + (weeks * 7 - 1) * 86_400_000);
        setEnd(endDate.toISOString().slice(0, 10));
      }
    }
  };

  return (
    <div
      className="modal-scrim"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        className="create-project-modal sprints-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="start-sprint-title"
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) return;
          onConfirmStart({ name: name.trim(), goal: goal.trim(), start, end });
        }}
      >
        <div className="create-project-head">
          <div>
            <span className="eyebrow">
              SPRINT OVERVIEW · {sprint.code} · {projectKey}
            </span>
            <h2 id="start-sprint-title">{t.board.startSprint}</h2>
          </div>
          <Button type="button" variant="ghost" size="icon" title="Close" onClick={onClose}>
            <X size={18} />
          </Button>
        </div>

        <div className="start-sprint-summary">
          <div className="start-sprint-title-line">
            <strong>{name || sprint.name}</strong>
            <span className="sprint-status-pill status-planned">
              <i /> Not started
            </span>
          </div>
          <div className="start-sprint-stats">
            <div>
              <strong>{sprintIssues.length}</strong>
              <small>issues</small>
            </div>
            <div>
              <strong>{totalPoints}</strong>
              <small>story points</small>
            </div>
            <div>
              <strong>{days}</strong>
              <small>days</small>
            </div>
          </div>
        </div>

        <div className="form-grid">
          <label className="form-label">
            Name
            <Input value={name} onChange={(event) => setName(event.target.value)} required />
          </label>
          <label className="form-label">
            Duration
            <select value={duration} onChange={(event) => applyDuration(event.target.value)}>
              <option>1 week</option>
              <option>2 weeks</option>
              <option>3 weeks</option>
              <option>4 weeks</option>
              <option>Custom</option>
            </select>
          </label>
          <label className="form-label">
            Start
            <Input type="date" value={start} onChange={(event) => setStart(event.target.value)} required />
          </label>
          <label className="form-label">
            End
            <Input type="date" value={end} onChange={(event) => setEnd(event.target.value)} required />
          </label>
        </div>

        <label className="form-label">
          Goal (optional)
          <Textarea value={goal} onChange={(event) => setGoal(event.target.value)} rows={2} placeholder="What should this sprint achieve?" />
        </label>

        {sprintIssues.length === 0 && (
          <div className="sprint-warning-banner">
            <AlertTriangle size={15} /> This sprint has no issues yet
          </div>
        )}

        <div className="ci-section">
          <span className="ci-label">Issues in this sprint</span>
          {sprintIssues.length === 0 ? (
            <div className="sprints-empty-box">Plan issues into this sprint from the backlog, or start without any issues</div>
          ) : (
            <div className="drawer-linked-list">
              {sprintIssues.map((item) => (
                <div key={item.id} className="drawer-linked-row">
                  <code>{item.key}</code>
                  <span>{item.title}</span>
                  <small>{item.points ? `${item.points} pts` : item.status}</small>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="sprints-form-actions">
          <Button type="button" variant="outline" className="pill-control" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="create-button">
            <Play size={14} /> Start sprint
          </Button>
        </div>
      </form>
    </div>
  );
}

type ViewMode = "rendered" | "markdown" | "raw";

const priorityMeta: { value: IssuePriority; hint: string }[] = [
  { value: "Highest", hint: "Urgent — production is broken" },
  { value: "High", hint: "Needs to be done this round" },
  { value: "Medium", hint: "The default" },
  { value: "Low", hint: "When there is time" },
  { value: "Lowest", hint: "Can wait" },
];

export function IssueDrawer({
  issue,
  projectName,
  projectColumns,
  allIssues,
  sprints,
  onClose,
  onChange,
  onDelete,
  onCopy,
  onOpenIssue,
  onCreateSubtask,
  onUpdateSubtask,
  onDeleteSubtask,
}: {
  issue: Issue;
  projectName: string;
  projectColumns: string[];
  allIssues: Issue[];
  sprints: SprintItem[];
  onClose: () => void;
  onChange: (changes: Partial<Issue>) => void;
  onDelete: () => void;
  onCopy: (text: string, message?: string) => void;
  onOpenIssue?: (issueId: string) => void;
  onCreateSubtask?: (data: { title: string; assignee?: string; priority?: IssuePriority; status?: string }) => Issue | null;
  onUpdateSubtask?: (subtaskId: string, changes: Partial<Issue>) => void;
  onDeleteSubtask?: (subtaskId: string, key: string) => void;
}) {
  const { t, language } = useI18n();
  const { sessionAiKey, setNotice } = useWorkspaceStore();
  const [viewMode, setViewMode] = useState<ViewMode>("rendered");
  const [aiDrafting, setAiDrafting] = useState(false);
  const [aiSuggesting, setAiSuggesting] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [priorityOpen, setPriorityOpen] = useState(false);
  const [moreFieldsOpen, setMoreFieldsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(true);
  const [pointsDraft, setPointsDraft] = useState(issue.points ?? "");
  const [editingDescription, setEditingDescription] = useState(false);
  const [descriptionDraft, setDescriptionDraft] = useState(issue.description);
  const [editingWorkingOn, setEditingWorkingOn] = useState(false);
  const [workingOnDraft, setWorkingOnDraft] = useState("");
  const [touchesDraft, setTouchesDraft] = useState("");
  const [linkInput, setLinkInput] = useState("");
  const [linkRelation, setLinkRelation] = useState<"blocks" | "blocked_by" | "relates" | "duplicates" | "clones">("relates");
  const [newTagInput, setNewTagInput] = useState("");
  const [comment, setComment] = useState("");
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [addingSubtask, setAddingSubtask] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [newSubtaskAssignee, setNewSubtaskAssignee] = useState("");
  const [newSubtaskPriority, setNewSubtaskPriority] = useState<IssuePriority>("Medium");
  const attachmentInputRef = useRef<HTMLInputElement | null>(null);

  const watching = Boolean(issue.watching);
  const workingOn = issue.workingOn ?? "";
  const touches = issue.touches ?? (issue.id === "auth" ? ["auth/limiter.ts", "POST /login"] : []);
  const issueLinks = issue.links ?? (issue.id === "auth" ? [{ type: "relates" as const, key: "APP-108" }] : []);
  const attachmentList = issue.attachmentList ?? [];
  const postedComments = issue.commentList ?? [];
  const history = issue.history ?? [{ text: `created ${issue.key}`, time: "17 Nov, 11:41" }];

  useEffect(() => {
    setPointsDraft(issue.points ?? "");
    setDescriptionDraft(issue.description);
    setEditingDescription(false);
    setEditingWorkingOn(false);
    setAddingSubtask(false);
    setNewSubtaskTitle("");
    setEditingCommentId(null);
    setConfirmDeleteOpen(false);
  }, [issue.id, issue.points, issue.description]);

  const recordChange = (label: string, changes: Partial<Issue>) => {
    const nextHistory = [{ text: label, time: "Just now" }, ...history];
    onChange({ ...changes, history: nextHistory });
  };

  const saveDescription = () => {
    recordChange("updated description", { description: descriptionDraft });
    setEditingDescription(false);
  };

  const submitComment = () => {
    if (!comment.trim()) return;
    const text = comment.trim();
    const nextId = (postedComments.at(-1)?.id ?? 0) + 1;
    const nextList = [
      ...postedComments,
      {
        id: nextId,
        author: "Kittitee Sitthisom",
        initials: "KS",
        text,
        time: "Just now",
        ...(replyingTo ? { replyTo: replyingTo } : {}),
      },
    ];
    onChange({
      commentList: nextList,
      comments: issue.comments + 1,
      watching: true,
      history: [{ text: `commented: "${text.slice(0, 40)}"`, time: "Just now" }, ...history],
    });
    setComment("");
    setReplyingTo(null);
  };

  const handleAttachFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added = Array.from(files).map((f, idx) => ({
      id: `att-${Date.now()}-${idx}`,
      name: f.name,
      size: f.size > 1024 ? `${Math.round(f.size / 1024)} KB` : `${f.size} B`,
    }));
    const nextList = [...attachmentList, ...added];
    recordChange(`attached ${added.map((a) => a.name).join(", ")}`, {
      attachmentList: nextList,
      attachments: issue.attachments + added.length,
    });
  };

  const subTasks = allIssues.filter((item) => item.parent === issue.key);
  const parentIssue = issue.parent ? allIssues.find((item) => item.key === issue.parent) : undefined;
  const doneSubtasksCount = subTasks.filter((sub) => sub.status === "Done").length;
  const subtaskProgressPct = subTasks.length > 0 ? Math.round((doneSubtasksCount / subTasks.length) * 100) : 0;

  const submitNewSubtask = () => {
    const clean = newSubtaskTitle.trim();
    if (!clean || !onCreateSubtask) return;
    const created = onCreateSubtask({
      title: clean,
      assignee: newSubtaskAssignee,
      priority: newSubtaskPriority,
      status: projectColumns[0] ?? "To Do",
    });
    if (created) {
      onChange({
        history: [{ text: `added subtask ${created.key}: "${created.title}"`, time: "Just now" }, ...history],
      });
      setNewSubtaskTitle("");
    }
  };

  const frontmatterText = [
    "---",
    `id: ${issue.key}`,
    `type: ${issue.type.toLowerCase()}`,
    `priority: ${issue.priority.toLowerCase()}`,
    `status: ${issue.status}`,
    `assignee: ${issue.assignee === "Unassigned" ? "null" : issue.assignee}`,
    `points: ${issue.points || "null"}`,
    `sprint: ${issue.sprint || "null"}`,
    `parent: ${issue.parent || "null"}`,
    `labels: [${issue.tags.map((tag) => `"${tag}"`).join(", ")}]`,
    `links: [${issueLinks.map((lnk) => `"${lnk.type}:${lnk.key}"`).join(", ")}]`,
    `updated_by_agent: ${issue.ai ? `"${issue.ai}"` : "null"}`,
    `version: ${history.length}`,
    "---",
    "",
    `# ${issue.title}`,
    "",
    issue.description,
  ].join("\n");

  const renderDescriptionLines = (text: string) => {
    if (!text || !text.trim()) {
      return <p className="drawer-empty-desc">No description yet. Click the edit button to add details.</p>;
    }
    return (
      <div
        className="rte-rendered-content"
        dangerouslySetInnerHTML={{ __html: markdownToHtml(text) }}
      />
    );
  };

  return (
    <div
      className="drawer-scrim"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside className={`issue-drawer ${expanded ? "is-expanded" : ""}`}>
        <div className="drawer-toolbar">
          <div className="drawer-toolbar-left">
            <span className={`type-icon type-${issue.type.toLowerCase()}`}>
              {issue.type === "Bug" ? "◆" : issue.type === "Feature" ? "✦" : issue.type === "Epic" ? "⚡" : issue.type === "Subtask" ? "↳" : "≡"}
            </span>
            <div className="drawer-breadcrumb">
              <span>{projectName}</span>
              {parentIssue && (
                <>
                  <span>/</span>
                  <button
                    type="button"
                    className="cu-parent-crumb"
                    title={`Back to parent: ${parentIssue.title}`}
                    onClick={() => onOpenIssue?.(parentIssue.id)}
                  >
                    {parentIssue.key}: {parentIssue.title}
                  </button>
                </>
              )}
              <span>/</span>
              <strong className="drawer-key">{issue.key}</strong>
            </div>
            <Button size="icon" variant="ghost" title="Copy issue key" onClick={() => onCopy(issue.key, `Copied ${issue.key}`)}>
              <FileCode2 size={15} />
            </Button>
            <Button size="icon" variant="ghost" title="Issue file info" onClick={() => onCopy(`issues/${issue.key}.md`, "File path copied")}>
              <Info size={15} />
            </Button>
            {issue.ai && (
              <span className="mcp-badge">
                <Sparkles size={12} /> via MCP · {issue.ai}
              </span>
            )}
          </div>

          <div className="drawer-toolbar-right">
            <Button
              variant={watching ? "secondary" : "outline"}
              size="sm"
              className="pill-control"
              onClick={() => onChange({ watching: !watching })}
            >
              <Eye size={14} /> Watch <span className="watch-count">{watching ? 1 : 0}</span>
            </Button>
            <div className="segmented mode-switch" role="tablist" aria-label="Issue view mode">
              <button className={viewMode === "rendered" ? "segment-active" : ""} onClick={() => setViewMode("rendered")}>
                Rendered
              </button>
              <button className={viewMode === "markdown" ? "segment-active" : ""} onClick={() => setViewMode("markdown")}>
                Markdown
              </button>
              <button className={viewMode === "raw" ? "segment-active" : ""} onClick={() => setViewMode("raw")}>
                <FileCode2 size={13} /> View .md
              </button>
            </div>
            <Button variant="outline" size="icon" className="pill-control" title={expanded ? "Restore width" : "Expand"} onClick={() => setExpanded(!expanded)}>
              {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </Button>
            <Button variant="outline" size="icon" className="pill-control" title="Close issue" onClick={onClose}>
              <X size={16} />
            </Button>
          </div>
        </div>

        <div className="drawer-content">
          <div className="drawer-primary">
            <div className="drawer-title-row">
              <input
                className="drawer-title-input"
                aria-label="Issue title"
                value={issue.title}
                onChange={(event) => onChange({ title: event.target.value })}
              />
              <Button size="icon" variant="ghost" title="Edit Markdown" onClick={() => setViewMode("markdown")}>
                <Pencil size={15} />
              </Button>
            </div>

            <div className="drawer-file-pills">
              <span className="file-path-pill">issues/{issue.key}.md</span>
              <span className="status-pill">
                <i className="status-dot dot-blue" /> {issue.status}
              </span>
              {parentIssue && (
                <button
                  type="button"
                  className="cu-parent-pill"
                  onClick={() => onOpenIssue?.(parentIssue.id)}
                >
                  ↳ Subtask of <strong>{parentIssue.key}</strong> ({parentIssue.title})
                </button>
              )}
            </div>

            <section className="drawer-description-section">
              {viewMode === "rendered" && (
                <>
                  <div className="description-heading">
                    <h3>
                      <FileCode2 size={15} /> {t.modals.description}
                    </h3>
                    {!editingDescription && (
                      <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="pill-control ai-assist-btn"
                          disabled={aiDrafting}
                          onClick={async () => {
                            setAiDrafting(true);
                            const res = await runWorkrailAi({
                              task: "issue_description",
                              prompt: `Title: ${issue.title}\nType: ${issue.type}\nPriority: ${issue.priority}\nExisting notes: ${issue.description}`,
                              language,
                              ...(sessionAiKey ? { customApiKey: sessionAiKey } : {}),
                            });
                            setAiDrafting(false);
                            setDescriptionDraft(res.text);
                            setEditingDescription(true);
                            setNotice(
                              res.provider === "gemini"
                                ? language === "th"
                                  ? "Gemini ช่วยร่างรายละเอียดแล้ว"
                                  : "Drafted description via Gemini AI"
                                : language === "th"
                                  ? "ร่างรายละเอียดด้วย AI Assistant แล้ว"
                                  : "Drafted description with AI Assistant",
                            );
                          }}
                        >
                          {aiDrafting ? <Loader2 size={13} className="auth-v2-spin" /> : <Sparkles size={13} />}
                          {language === "th" ? "AI ร่างรายละเอียด" : "AI Draft"}
                        </Button>
                        <Button
                          size="icon"
                          variant="outline"
                          className="pill-control"
                          title="Edit description"
                          onClick={() => {
                            setDescriptionDraft(issue.description);
                            setEditingDescription(true);
                          }}
                        >
                          <Pencil size={14} />
                        </Button>
                      </div>
                    )}
                  </div>
                  {editingDescription ? (
                    <div className="inline-desc-editor">
                      <RichTextEditor
                        ariaLabel="Edit issue description"
                        value={descriptionDraft}
                        onChange={setDescriptionDraft}
                        placeholder="Describe the work... paste or drop images and files"
                        minHeight={200}
                        showFooterHint
                        onKeyDown={(event) => {
                          if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
                            event.preventDefault();
                            saveDescription();
                          }
                        }}
                      />
                      <div className="inline-desc-actions">
                        <Button type="button" size="sm" className="create-button" onClick={saveDescription}>
                          <Check size={14} /> Save description
                        </Button>
                        <Button type="button" size="sm" variant="outline" className="pill-control" onClick={() => setEditingDescription(false)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="rendered-markdown">{renderDescriptionLines(issue.description)}</div>
                  )}
                </>
              )}

              {viewMode === "markdown" && (
                <>
                  <div className="markdown-edit-bar">
                    <Button size="sm" variant="outline" className="pill-control" onClick={() => onChange({ attachments: issue.attachments + 1 })}>
                      <Paperclip size={14} /> Attach file
                    </Button>
                    <span>markdown · @ mentions someone · paste or drop files here · images show inline, other files as links</span>
                  </div>
                  <Textarea
                    className="drawer-markdown drawer-markdown-tall"
                    aria-label="Edit issue Markdown"
                    value={issue.description}
                    onChange={(event) => onChange({ description: event.target.value })}
                    spellCheck={false}
                  />
                </>
              )}

              {viewMode === "raw" && (
                <>
                  <p className="drawer-muted-line">
                    The issue as the file workrail stores: frontmatter fields on top, the description below. Handy for AI agents, scripts and people who like plain text; editing stays in the other tabs.
                  </p>
                  <pre className="raw-frontmatter-block">{frontmatterText}</pre>
                </>
              )}
            </section>

            {/* ClickUp-style Subtasks Section */}
            <section className="cu-subtasks-section">
              <div className="cu-subtasks-header">
                <div className="cu-subtasks-title-group">
                  <h3>{t.modals.subtasks}</h3>
                  <span className="soft-pill">
                    {doneSubtasksCount}/{subTasks.length}
                  </span>
                  {subTasks.length > 0 && (
                    <div className="cu-subtask-progress" title={`${subtaskProgressPct}% completed`}>
                      <div className="cu-subtask-progress-track">
                        <i style={{ width: `${subtaskProgressPct}%` }} />
                      </div>
                      <small>{subtaskProgressPct}%</small>
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                  {onCreateSubtask && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="pill-control ai-assist-btn"
                      disabled={aiSuggesting}
                      onClick={async () => {
                        setAiSuggesting(true);
                        const res = await runWorkrailAi({
                          task: "issue_subtasks",
                          prompt: `Issue: ${issue.key} - ${issue.title}\nDescription: ${issue.description}`,
                          language,
                          ...(sessionAiKey ? { customApiKey: sessionAiKey } : {}),
                        });
                        setAiSuggesting(false);
                        const list = res.subtasks ?? [];
                        list.forEach((title) => {
                          onCreateSubtask({
                            title,
                            priority: issue.priority,
                            status: projectColumns[0] ?? "To Do",
                          });
                        });
                        if (list.length > 0) {
                          onChange({
                            history: [
                              { text: `AI suggested ${list.length} subtasks (${res.provider})`, time: "Just now" },
                              ...history,
                            ],
                          });
                        }
                      }}
                    >
                      {aiSuggesting ? <Loader2 size={13} className="auth-v2-spin" /> : <Sparkles size={13} />}
                      {language === "th" ? "AI แนะนำงานย่อย" : "AI Suggest"}
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="pill-control"
                    onClick={() => setAddingSubtask(true)}
                  >
                    <Plus size={14} /> Add subtask
                  </Button>
                </div>
              </div>

              {subTasks.length > 0 && (
                <div className="cu-subtasks-table">
                  <div className="cu-subtasks-thead">
                    <span>Name</span>
                    <span>Assignee</span>
                    <span>Priority</span>
                    <span>Status</span>
                    <span />
                  </div>
                  {subTasks.map((sub) => {
                    const isDone = sub.status === "Done";
                    return (
                      <div key={sub.id} className={`cu-subtask-row ${isDone ? "is-done" : ""}`}>
                        <div className="cu-subtask-main">
                          <button
                            type="button"
                            className={`cu-subtask-check ${isDone ? "is-checked" : ""}`}
                            title={isDone ? "Mark as To Do" : "Mark as Done"}
                            onClick={() =>
                              onUpdateSubtask?.(sub.id, {
                                status: isDone ? projectColumns[0] ?? "To Do" : "Done",
                              })
                            }
                          >
                            {isDone && <Check size={11} />}
                          </button>
                          <button
                            type="button"
                            className="cu-subtask-open-btn"
                            onClick={() => onOpenIssue?.(sub.id)}
                            title="Click to open subtask details"
                          >
                            <code className="cu-subtask-key">{sub.key}</code>
                            <span className="cu-subtask-name">{sub.title}</span>
                            <ArrowRight size={13} className="cu-subtask-open-arrow" />
                          </button>
                        </div>

                        <div className="cu-subtask-cell">
                          <select
                            className="cu-subtask-select"
                            aria-label={`Assignee for ${sub.key}`}
                            value={sub.assignee === "Unassigned" ? "" : sub.assignee}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (!val) {
                                onUpdateSubtask?.(sub.id, {
                                  assignee: "Unassigned",
                                  initials: "—",
                                  color: "avatar-extra",
                                });
                              } else {
                                const info = peopleAvatars[val] ?? ["AM", "avatar-mint"];
                                onUpdateSubtask?.(sub.id, {
                                  assignee: val,
                                  initials: info[0],
                                  color: info[1],
                                });
                              }
                            }}
                          >
                            <option value="">Unassigned</option>
                            {people.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="cu-subtask-cell">
                          <select
                            className="cu-subtask-select"
                            aria-label={`Priority for ${sub.key}`}
                            value={sub.priority}
                            onChange={(e) =>
                              onUpdateSubtask?.(sub.id, {
                                priority: e.target.value as IssuePriority,
                              })
                            }
                          >
                            {(["Highest", "High", "Medium", "Low", "Lowest"] as IssuePriority[]).map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="cu-subtask-cell">
                          <select
                            className="cu-subtask-select cu-subtask-status-select"
                            aria-label={`Status for ${sub.key}`}
                            value={sub.status}
                            onChange={(e) =>
                              onUpdateSubtask?.(sub.id, {
                                status: e.target.value,
                              })
                            }
                          >
                            {projectColumns.map((col) => (
                              <option key={col} value={col}>
                                {col}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="cu-subtask-actions">
                          <button
                            type="button"
                            className="cu-subtask-icon-btn"
                            title="Open subtask"
                            onClick={() => onOpenIssue?.(sub.id)}
                          >
                            <ArrowRight size={13} />
                          </button>
                          <button
                            type="button"
                            className="cu-subtask-icon-btn cu-subtask-del-btn"
                            title="Delete subtask"
                            onClick={() => onDeleteSubtask?.(sub.id, sub.key)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {addingSubtask ? (
                <div className="cu-subtask-creator">
                  <span className="cu-subtask-creator-icon">↳</span>
                  <input
                    type="text"
                    className="cp-input cu-subtask-input"
                    autoFocus
                    placeholder="Subtask name... (press Enter to save, Esc to cancel)"
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        submitNewSubtask();
                      } else if (e.key === "Escape") {
                        setAddingSubtask(false);
                        setNewSubtaskTitle("");
                      }
                    }}
                  />
                  <select
                    className="cu-subtask-select"
                    value={newSubtaskAssignee}
                    onChange={(e) => setNewSubtaskAssignee(e.target.value)}
                    aria-label="New subtask assignee"
                  >
                    <option value="">Assignee</option>
                    {people.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <select
                    className="cu-subtask-select"
                    value={newSubtaskPriority}
                    onChange={(e) => setNewSubtaskPriority(e.target.value as IssuePriority)}
                    aria-label="New subtask priority"
                  >
                    {(["Highest", "High", "Medium", "Low", "Lowest"] as IssuePriority[]).map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    size="sm"
                    className="create-button"
                    disabled={!newSubtaskTitle.trim()}
                    onClick={submitNewSubtask}
                  >
                    Save
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setAddingSubtask(false);
                      setNewSubtaskTitle("");
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  className="cu-subtask-quick-add"
                  onClick={() => setAddingSubtask(true)}
                >
                  <Plus size={14} /> New subtask
                </button>
              )}
            </section>

            <div className="working-on-bar">
              <div className="working-on-copy" style={{ flex: 1 }}>
                <strong>{language === "th" ? "กำลังทำงาน (working / touches)" : "Working on (working / touches)"}</strong>
                {editingWorkingOn ? (
                  <div style={{ display: "grid", gap: "8px", marginTop: "6px" }}>
                    <input
                      className="cp-input working-on-input"
                      autoFocus
                      placeholder="What is being done, with what approach, and why? (<= 600 chars)"
                      value={workingOnDraft}
                      onChange={(event) => setWorkingOnDraft(event.target.value)}
                    />
                    <input
                      className="cp-input working-on-input"
                      placeholder="Touches: files, modules, or APIs (comma-separated, up to 10)"
                      value={touchesDraft}
                      onChange={(event) => setTouchesDraft(event.target.value)}
                    />
                  </div>
                ) : (
                  <>
                    <span>{workingOn || "No one has said what they are doing on this card."}</span>
                    {touches.length > 0 && (
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "6px" }}>
                        {touches.map((t) => (
                          <code key={t} className="file-path-pill" style={{ fontSize: "11px" }}>
                            {t}
                          </code>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
              {editingWorkingOn ? (
                <Button
                  type="button"
                  size="sm"
                  className="create-button"
                  onClick={() => {
                    const nextWorkingOn = workingOnDraft.trim();
                    const nextTouches = touchesDraft
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean)
                      .slice(0, 10);
                    recordChange("updated working context", {
                      workingOn: nextWorkingOn,
                      touches: nextTouches,
                    });
                    setEditingWorkingOn(false);
                  }}
                >
                  Save
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="pill-control"
                  onClick={() => {
                    setWorkingOnDraft(workingOn);
                    setTouchesDraft(touches.join(", "));
                    setEditingWorkingOn(true);
                  }}
                >
                  <Pencil size={13} /> Edit
                </Button>
              )}
            </div>

            <section className="drawer-attachments-section">
              <div className="drawer-section-title">
                <Paperclip size={15} />
                <h3>{t.modals.attachments}</h3>
                <span className="soft-pill">{Math.max(issue.attachments, attachmentList.length)}</span>
              </div>
              <input
                ref={attachmentInputRef}
                type="file"
                multiple
                className="sr-only"
                onChange={(e) => {
                  handleAttachFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <div
                className="attachments-dropzone"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleAttachFiles(e.dataTransfer.files);
                }}
              >
                {attachmentList.length === 0 ? (
                  <p>No attachments yet — drop images or files here, or</p>
                ) : (
                  <div className="attached-files-pills">
                    {attachmentList.map((file) => (
                      <span key={file.id} className="file-path-pill" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        <Paperclip size={11} />
                        {file.name}
                        {file.size ? <small style={{ opacity: 0.65 }}>({file.size})</small> : null}
                        <button
                          type="button"
                          aria-label={`Remove ${file.name}`}
                          onClick={() => {
                            const nextList = attachmentList.filter((a) => a.id !== file.id);
                            recordChange(`removed attachment ${file.name}`, {
                              attachmentList: nextList,
                              attachments: Math.max(0, issue.attachments - 1),
                            });
                          }}
                          style={{ border: "none", background: "transparent", cursor: "pointer", padding: 0 }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="pill-control"
                  onClick={() => attachmentInputRef.current?.click()}
                >
                  <Paperclip size={13} /> Attach files
                </Button>
              </div>
            </section>

            <section className="drawer-comments-section">
              <div className="drawer-section-title">
                <MessageSquare size={15} />
                <h3>{t.modals.comments}</h3>
                <span className="soft-pill">{issue.comments}</span>
              </div>
              {postedComments.length > 0 && (
                <div className="posted-comments-list">
                  {postedComments.map((item) => (
                    <div
                      key={item.id}
                      className="activity-entry"
                      style={item.replyTo ? { marginLeft: "28px", borderLeft: "2px solid var(--border)", paddingLeft: "10px" } : undefined}
                    >
                      <span className="avatar avatar-mint">{item.initials}</span>
                      <div style={{ flex: 1 }}>
                        <p style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          <strong>{item.author}</strong> <small>{item.time}</small>
                          {item.replyTo && <small style={{ opacity: 0.7 }}>↳ reply to #{item.replyTo}</small>}
                          {item.edited && <small style={{ opacity: 0.7 }}>({language === "th" ? "แก้ไขแล้ว" : "edited"})</small>}
                          <button
                            type="button"
                            style={{ border: "none", background: "transparent", cursor: "pointer", fontSize: "12px", opacity: 0.75 }}
                            onClick={() => setReplyingTo(item.id)}
                          >
                            Reply
                          </button>
                          <button
                            type="button"
                            style={{ border: "none", background: "transparent", cursor: "pointer", fontSize: "12px", opacity: 0.75 }}
                            onClick={() => {
                              setEditingCommentId(item.id);
                              setEditingCommentText(item.text);
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            style={{ border: "none", background: "transparent", cursor: "pointer", fontSize: "12px", opacity: 0.75 }}
                            onClick={() => {
                              const nextList = postedComments.filter((c) => c.id !== item.id);
                              recordChange(`deleted comment #${item.id}`, {
                                commentList: nextList,
                                comments: Math.max(0, issue.comments - 1),
                              });
                            }}
                          >
                            Delete
                          </button>
                        </p>
                        {editingCommentId === item.id ? (
                          <div style={{ display: "grid", gap: "8px", marginTop: "6px" }}>
                            <Textarea
                              value={editingCommentText}
                              onChange={(e) => setEditingCommentText(e.target.value)}
                              rows={3}
                            />
                            <div style={{ display: "flex", gap: "6px" }}>
                              <Button
                                type="button"
                                size="sm"
                                className="create-button"
                                onClick={() => {
                                  const clean = editingCommentText.trim();
                                  if (!clean) return;
                                  const nextList = postedComments.map((c) =>
                                    c.id === item.id ? { ...c, text: clean, edited: true } : c,
                                  );
                                  recordChange(`edited comment #${item.id}`, { commentList: nextList });
                                  setEditingCommentId(null);
                                }}
                              >
                                Save
                              </Button>
                              <Button type="button" size="sm" variant="outline" onClick={() => setEditingCommentId(null)}>
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="rte-rendered-content" dangerouslySetInnerHTML={{ __html: markdownToHtml(item.text) }} />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {replyingTo && (
                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", marginBottom: "6px" }}>
                  <span>Replying to comment #{replyingTo}</span>
                  <button
                    type="button"
                    style={{ border: "none", background: "transparent", cursor: "pointer", textDecoration: "underline" }}
                    onClick={() => setReplyingTo(null)}
                  >
                    Cancel
                  </button>
                </div>
              )}
              <div className="comment-composer rich-comment-composer">
                <span className="avatar avatar-mint">KS</span>
                <div className="comment-rich-box">
                  <RichTextEditor
                    ariaLabel="Write a comment"
                    placeholder="Write a comment... use @ to mention teammates, or paste/drop files"
                    value={comment}
                    onChange={setComment}
                    minHeight={88}
                    showFooterHint={false}
                  />
                </div>
              </div>
              <div className="comment-submit-row">
                <Button type="button" size="sm" className="create-button" disabled={!comment.trim()} onClick={submitComment}>
                  Comment
                </Button>
              </div>
            </section>
          </div>

          <aside className="drawer-metadata frontmatter-sidebar">
            <div className="frontmatter-head">
              <div>
                <span className="eyebrow">FRONTMATTER</span>
                <small>auto-generated · issue.schema.json</small>
              </div>
              <span className="version-pill">version {history.length}</span>
            </div>

            <div className="fm-field">
              <span className="eyebrow">TYPE</span>
              <div className="fm-type-bar" role="radiogroup" aria-label="Issue type">
                {(["Epic", "Feature", "Task", "Subtask", "Bug"] as IssueType[]).map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={issue.type === item ? "is-selected" : ""}
                    title={item}
                    onClick={() => recordChange(`changed the type from ${issue.type.toLowerCase()} to ${item.toLowerCase()}`, { type: item })}
                  >
                    <span className={`type-icon type-${item.toLowerCase()}`}>
                      {item === "Bug" ? "◆" : item === "Feature" ? "✦" : item === "Epic" ? "⚡" : item === "Subtask" ? "↳" : "≡"}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="fm-field fm-priority-wrap">
              <span className="eyebrow">PRIORITY</span>
              <button type="button" className="metadata-value" onClick={() => setPriorityOpen(!priorityOpen)}>
                <span className={`priority-dot priority-${issue.priority.toLowerCase()}`}>
                  {issue.priority === "Highest" ? "«" : issue.priority === "High" ? "↑" : issue.priority === "Low" ? "↓" : issue.priority === "Lowest" ? "»" : "="}
                </span>
                <span>{issue.priority}</span>
                <ChevronDown size={13} />
              </button>
              {priorityOpen && (
                <div className="fm-priority-menu" role="listbox">
                  {priorityMeta.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={issue.priority === option.value ? "is-selected" : ""}
                      onClick={() => {
                        recordChange(`changed priority to ${option.value}`, { priority: option.value });
                        setPriorityOpen(false);
                      }}
                    >
                      <span className={`priority-dot priority-${option.value.toLowerCase()}`}>
                        {option.value === "Highest" ? "«" : option.value === "High" ? "↑" : option.value === "Low" ? "↓" : option.value === "Lowest" ? "»" : "="}
                      </span>
                      <div>
                        <strong>{option.value}</strong>
                        <small>{option.hint}</small>
                      </div>
                      {issue.priority === option.value && <Check size={13} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <MetadataSelect
              label="STATUS"
              value={issue.status}
              options={projectColumns}
              onChange={(value) => recordChange(`moved status to ${value}`, { status: value })}
            />

            <MetadataSelect
              label="ASSIGNEE"
              value={issue.assignee === "Unassigned" ? "" : issue.assignee}
              options={["", ...people]}
              optionLabels={{ "": "— unassigned" }}
              onChange={(value) => {
                if (!value) {
                  recordChange("unassigned issue", { assignee: "Unassigned", initials: "—", color: "avatar-extra" });
                } else {
                  const personInfo = peopleAvatars[value] ?? ["AM", "avatar-mint"];
                  recordChange(`assigned to ${value}`, { assignee: value, initials: personInfo[0], color: personInfo[1] });
                }
              }}
            />

            <label className="metadata-item">
              <span className="fm-label-row">
                <span>POINTS</span>
                <small>saves on blur</small>
              </span>
              <input
                className="cp-input fm-points-input"
                placeholder="—"
                value={pointsDraft}
                onChange={(event) => setPointsDraft(event.target.value)}
                onBlur={() => {
                  if (pointsDraft !== (issue.points ?? "")) recordChange(`set points to ${pointsDraft || "none"}`, { points: pointsDraft });
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.currentTarget.blur();
                  }
                }}
              />
            </label>

            <MetadataSelect
              label="SPRINT"
              value={issue.sprint ?? ""}
              options={["", ...sprints.map((sprint) => sprint.name)]}
              optionLabels={{ "": "— backlog" }}
              onChange={(value) => recordChange(value ? `moved to ${value}` : "moved to backlog", { sprint: value })}
            />

            <button type="button" className="fm-more-fields" onClick={() => setMoreFieldsOpen(!moreFieldsOpen)}>
              {moreFieldsOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              <span>More fields</span>
              <small>Parent, Labels, Links</small>
            </button>
            {moreFieldsOpen && (
              <div className="fm-more-body">
                <label className="metadata-item">
                  <span>PARENT</span>
                  <input
                    className="cp-input fm-points-input"
                    placeholder="None"
                    value={issue.parent ?? ""}
                    onChange={(event) => onChange({ parent: event.target.value.toUpperCase() })}
                  />
                </label>
                <div className="metadata-item" style={{ display: "grid", gap: "6px" }}>
                  <span>LINKS (BLOCKS / RELATES / DUPLICATES)</span>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    {issueLinks.map((lnk, idx) => (
                      <span key={`${lnk.type}-${lnk.key}-${idx}`} className="file-path-pill" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        <Link2 size={11} /> {lnk.type}: <strong>{lnk.key}</strong>
                        <button
                          type="button"
                          aria-label={`Unlink ${lnk.key}`}
                          onClick={() => {
                            const nextLinks = issueLinks.filter((_, i) => i !== idx);
                            recordChange(`unlinked ${lnk.key}`, { links: nextLinks });
                          }}
                          style={{ border: "none", background: "transparent", cursor: "pointer", padding: 0 }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <select
                      className="cp-input"
                      style={{ height: "28px", fontSize: "12px", width: "105px" }}
                      value={linkRelation}
                      aria-label="Link relation type"
                      onChange={(e) => setLinkRelation(e.target.value as typeof linkRelation)}
                    >
                      <option value="relates">relates</option>
                      <option value="blocks">blocks</option>
                      <option value="blocked_by">blocked by</option>
                      <option value="duplicates">duplicates</option>
                      <option value="clones">clones</option>
                    </select>
                    <input
                      className="cp-input"
                      style={{ height: "28px", fontSize: "12px", flex: 1 }}
                      placeholder="KEY-n (e.g. APP-108)"
                      value={linkInput}
                      onChange={(e) => setLinkInput(e.target.value.toUpperCase())}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const cleanKey = linkInput.trim().toUpperCase();
                        if (!cleanKey) return;
                        const nextLinks = [...issueLinks, { type: linkRelation, key: cleanKey }];
                        setLinkInput("");
                        recordChange(`linked ${linkRelation} ${cleanKey}`, { links: nextLinks });
                      }}
                    >
                      Link
                    </Button>
                  </div>
                </div>
                <div className="metadata-item" style={{ display: "grid", gap: "6px" }}>
                  <span>LABELS</span>
                  <div className="fm-labels-row">
                    {issue.tags.map((tag) => (
                      <span key={tag} className="issue-tag" style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                        {tag}
                        <button
                          type="button"
                          aria-label={`Remove label ${tag}`}
                          onClick={() =>
                            recordChange(`removed label ${tag}`, {
                              tags: issue.tags.filter((t) => t !== tag),
                            })
                          }
                          style={{ border: "none", background: "transparent", cursor: "pointer", padding: 0, lineHeight: 1 }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <input
                      className="cp-input"
                      style={{ height: "28px", fontSize: "12px", flex: 1 }}
                      placeholder="+ Add label..."
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const clean = newTagInput.trim();
                          if (clean && !issue.tags.includes(clean)) {
                            recordChange(`added label ${clean}`, { tags: [...issue.tags, clean] });
                            setNewTagInput("");
                          }
                        }
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const clean = newTagInput.trim();
                        if (clean && !issue.tags.includes(clean)) {
                          recordChange(`added label ${clean}`, { tags: [...issue.tags, clean] });
                          setNewTagInput("");
                        }
                      }}
                    >
                      Add
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <div className="fm-footer-bar">
              <span>
                <Check size={13} /> Fields save as soon as you change them
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="pill-control"
                title="Delete issue"
                onClick={() => setConfirmDeleteOpen(true)}
              >
                <Trash2 size={14} />
              </Button>
            </div>
            {confirmDeleteOpen && (
              <div className="fm-delete-confirm">
                <span>
                  {language === "th" ? `ยืนยันการลบ ${issue.key}?` : `Delete ${issue.key} permanently?`}
                </span>
                <div>
                  <Button type="button" size="sm" variant="outline" onClick={() => setConfirmDeleteOpen(false)}>
                    {t.common.cancel}
                  </Button>
                  <Button type="button" size="sm" variant="destructive" onClick={onDelete}>
                    {t.common.delete}
                  </Button>
                </div>
              </div>
            )}

            <div className="fm-history">
              <button type="button" className="fm-history-toggle" onClick={() => setHistoryOpen(!historyOpen)}>
                {historyOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <span>History</span>
                <span className="soft-pill">{history.length}</span>
              </button>
              {historyOpen && (
                <div className="fm-history-list">
                  {history.map((entry, index) => (
                    <div key={index} className="fm-history-item">
                      <span className="avatar avatar-mint">KS</span>
                      <div>
                        <p>
                          <strong>KITTITEE SITTHISOM</strong> {entry.text}
                        </p>
                        <small>{entry.time}</small>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </aside>
    </div>
  );
}

function MetadataSelect({
  label,
  value,
  options,
  optionLabels,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  optionLabels?: Record<string, string>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="metadata-item">
      <span>{label}</span>
      <span className="select-wrapper">
        <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
          {options.map((option) => (
            <option key={option} value={option}>
              {optionLabels?.[option] ?? option}
            </option>
          ))}
        </select>
        <ChevronDown size={13} />
      </span>
    </label>
  );
}
