import { useMemo, useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import {
  AlignLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Clock3,
  Download,
  Ellipsis,
  FileCode2,
  FileText,
  Filter,
  History,
  KeyRound,
  Layers3,
  Loader2,
  LockKeyhole,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

import type { Project } from "@/lib/project-dashboard";
import {
  columns,
  people,
  peopleAvatars,
  seedDeals,
  statusClass,
  type DealItem,
  type Issue,
} from "@/lib/workspace-data";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SectionHeading } from "@/components/workspace/BoardViews";
import { markdownToHtml } from "@/components/workspace/RichTextEditor";
import { runWorkrailAi } from "@/lib/ai-service";
import { useWorkspaceStore } from "@/lib/workspace-store";

export function BriefView({ onCopy }: { onCopy: (text: string, message?: string) => void }) {
  const { t, language } = useI18n();
  const { sessionAiKey } = useWorkspaceStore();
  const [aiImproving, setAiImproving] = useState(false);
  const [docKind, setDocKind] = useState<"brief" | "notes" | "handoffs">("brief");
  const [editMode, setEditMode] = useState<"edit" | "preview">("edit");
  const [briefMarkdown, setBriefMarkdown] = useState(
    "# Storefront refresh\n\nA clear, reliable shopping experience for every customer.\n\n## Workflow rules\n| Status | Definition |\n| --- | --- |\n| To Do | Prioritized and ready to start |\n| In Progress | Actively being worked on |\n| In Review | Ready for teammate review |\n| Testing (UAT) | Awaiting customer acceptance |\n| Done | Verified and released |\n\n## QA hand-off\n- Share the PR and test notes before moving to Testing (UAT).\n- Mention the QA team when handing work off.\n- Keep customer information private.",
  );
  const [notesMarkdown, setNotesMarkdown] = useState(
    "# Working notes · API & Auth\n\nLabels: `Identity`, `API`\n\n## Current progress\n- WebAuthn passkey registration endpoint is ready.\n- Rate-limiter uses token bucket per IP in `auth/limiter.ts`.\n\n## Caveats\n- Always keep email sign-in fallback active during UAT.",
  );
  const [noteLabels, setNoteLabels] = useState<string[]>(["Identity", "API"]);
  const [newLabelInput, setNewLabelInput] = useState("");
  const [handoffs, setHandoffs] = useState([
    {
      id: "H-1",
      title: "Passkey login & profile refresh ready for QA",
      targetRole: "QA",
      issues: ["APP-104", "APP-126"],
      status: "open" as "open" | "acknowledged" | "closed",
      author: "Alex Morgan",
      updatedAt: "Today, 14:20",
      body: "Merged PR #184. Please verify passkey registration on mobile Safari and empty profile state.",
    },
    {
      id: "H-2",
      title: "Checkout receipt layout handoff",
      targetRole: "Developer",
      issues: ["APP-108"],
      status: "acknowledged" as "open" | "acknowledged" | "closed",
      author: "Maya Chen",
      updatedAt: "Yesterday",
      body: "Updated receipt totals and tax breakdown specs.",
    },
  ]);
  const [newHandoffTitle, setNewHandoffTitle] = useState("");
  const [newHandoffRole, setNewHandoffRole] = useState("QA");
  const [newHandoffIssues, setNewHandoffIssues] = useState("APP-104");
  const [newHandoffBody, setNewHandoffBody] = useState("");

  const activeMarkdown = docKind === "brief" ? briefMarkdown : notesMarkdown;
  const setActiveMarkdown = (text: string) => {
    if (docKind === "brief") setBriefMarkdown(text);
    else setNotesMarkdown(text);
  };
  const insert = (text: string) => setActiveMarkdown(`${activeMarkdown}\n\n${text}`);

  const copyAiContext = () => {
    const openHandoffsText = handoffs
      .filter((h) => h.status !== "closed")
      .map((h) => `### ${h.id}: ${h.title} (to ${h.targetRole}, status: ${h.status})\nIssues: ${h.issues.join(", ")}\n${h.body}`)
      .join("\n\n");
    const combined = `# Project Brief\n${briefMarkdown}\n\n# Working Notes (${noteLabels.join(", ")})\n${notesMarkdown}\n\n# Open Handoffs\n${openHandoffsText}`;
    onCopy(combined, "Copied full project context for AI");
  };

  return (
    <div className="subpage">
      <SectionHeading
        eyebrow={language === "th" ? "เอกสารโปรเจกต์ · .MD" : "PROJECT DOCUMENTATION · .MD"}
        title={language === "th" ? "เอกสารและสรุปภาพรวมโปรเจกต์" : "Project docs & brief"}
        description={
          language === "th"
            ? "แหล่งข้อมูลกลาง (Brief, บันทึกการทำงาน และการส่งมอบ) สำหรับทีมและ AI agents"
            : "A shared source of truth (Brief, Working notes, and Handoffs) for your team and connected AI agents."
        }
        action={
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {docKind !== "handoffs" && (
              <Button
                size="sm"
                variant="outline"
                className="ai-assist-btn"
                disabled={aiImproving}
                onClick={async () => {
                  setAiImproving(true);
                  const res = await runWorkrailAi({
                    task: "brief_improve",
                    prompt: activeMarkdown,
                    language,
                    ...(sessionAiKey ? { customApiKey: sessionAiKey } : {}),
                  });
                  setAiImproving(false);
                  setActiveMarkdown(res.text);
                  onCopy(
                    docKind,
                    res.provider === "gemini"
                      ? language === "th"
                        ? "ปรับปรุงเอกสารด้วย Gemini AI แล้ว"
                        : "Improved doc with Gemini AI"
                      : language === "th"
                        ? "ปรับปรุงเอกสารด้วย AI Assistant แล้ว"
                        : "Improved doc with AI Assistant",
                  );
                }}
              >
                {aiImproving ? <Loader2 size={14} className="auth-v2-spin" /> : <Sparkles size={14} />}
                {language === "th" ? "AI ปรับปรุงเอกสาร" : "AI Improve"}
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={copyAiContext}>
              <Sparkles size={14} /> {language === "th" ? "คัดลอกบริบทสำหรับ AI" : "Copy context for AI"}
            </Button>
            <Button size="sm" onClick={() => onCopy(activeMarkdown, "Copied .md")}>
              <FileCode2 size={15} /> {language === "th" ? "คัดลอก .md" : "Copy .md"}
            </Button>
          </div>
        }
      />

      <div className="brief-info">
        <Sparkles size={17} />
        <p>
          <strong>Brief</strong> sets the workflow rules that AI agents follow. <strong>Working notes</strong> and{" "}
          <strong>Handoffs</strong> share live progress and team hand-offs across cards.
        </p>
        <ShieldCheck size={17} />
      </div>

      <div className="brief-editor-top">
        <div className="segmented" role="tablist" aria-label="Document type">
          <button
            type="button"
            className={docKind === "brief" ? "segment-active" : ""}
            onClick={() => setDocKind("brief")}
          >
            <FileCode2 size={14} /> Brief (docs/brief)
          </button>
          <button
            type="button"
            className={docKind === "notes" ? "segment-active" : ""}
            onClick={() => setDocKind("notes")}
          >
            <FileText size={14} /> {language === "th" ? "บันทึกการทำงาน (docs/notes)" : "Working notes (docs/notes)"}
          </button>
          <button
            type="button"
            className={docKind === "handoffs" ? "segment-active" : ""}
            onClick={() => setDocKind("handoffs")}
          >
            <Send size={14} /> {language === "th" ? `การส่งมอบงาน (${handoffs.filter((h) => h.status === "open").length} เปิด)` : `Handoffs (${handoffs.filter((h) => h.status === "open").length} open)`}
          </button>
        </div>

        {docKind !== "handoffs" && (
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div className="segmented">
              <button
                type="button"
                className={editMode === "edit" ? "segment-active" : ""}
                onClick={() => setEditMode("edit")}
              >
                <AlignLeft size={14} /> {t.subpages.brief.editMd}
              </button>
              <button
                type="button"
                className={editMode === "preview" ? "segment-active" : ""}
                onClick={() => setEditMode("preview")}
              >
                <FileText size={14} /> {t.subpages.brief.preview}
              </button>
            </div>
            <span className="saved-indicator">
              <span className="live-dot" /> {t.subpages.brief.saved} · v3
            </span>
          </div>
        )}
      </div>

      {docKind === "brief" && (
        <>
          <div className="snippet-buttons">
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                insert(
                  "## Status definitions\n| Status | Definition |\n| --- | --- |\n| In Review | Ready for review |\n| Testing (UAT) | Ready for acceptance testing |",
                )
              }
            >
              + Insert status table
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                insert(
                  "## QA hand-off rules\n- Include a merged pull request.\n- Add test notes and expected results.\n- Mention @QA before moving to Testing (UAT).",
                )
              }
            >
              + Insert QA hand-off rules
            </Button>
          </div>
          {editMode === "edit" ? (
            <Textarea
              className="markdown-editor"
              aria-label="Edit project brief Markdown"
              value={briefMarkdown}
              onChange={(event) => setBriefMarkdown(event.target.value)}
              spellCheck={false}
            />
          ) : (
            <div
              className="markdown-editor rte-rendered-content"
              dangerouslySetInnerHTML={{ __html: markdownToHtml(briefMarkdown) }}
            />
          )}
        </>
      )}

      {docKind === "notes" && (
        <>
          <div className="snippet-buttons" style={{ alignItems: "center" }}>
            <span style={{ fontSize: "12px", opacity: 0.75 }}>Scoped labels (matched with card labels in get_issue_context):</span>
            {noteLabels.map((lbl) => (
              <span key={lbl} className="soft-pill" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                {lbl}
                <button
                  type="button"
                  aria-label={`Remove label ${lbl}`}
                  onClick={() => setNoteLabels((prev) => prev.filter((item) => item !== lbl))}
                  style={{ border: "none", background: "transparent", cursor: "pointer", padding: 0, fontSize: "12px" }}
                >
                  ×
                </button>
              </span>
            ))}
            <input
              type="text"
              className="cp-input"
              style={{ width: "140px", height: "28px", fontSize: "12px" }}
              placeholder="+ Add label"
              value={newLabelInput}
              onChange={(e) => setNewLabelInput(e.target.value)}
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const clean = newLabelInput.trim();
                if (clean && !noteLabels.includes(clean) && noteLabels.length < 10) {
                  setNoteLabels((prev) => [...prev, clean]);
                  setNewLabelInput("");
                }
              }}
            >
              Add label
            </Button>
          </div>
          {editMode === "edit" ? (
            <Textarea
              className="markdown-editor"
              aria-label="Edit working notes Markdown"
              value={notesMarkdown}
              onChange={(event) => setNotesMarkdown(event.target.value)}
              spellCheck={false}
            />
          ) : (
            <div
              className="markdown-editor rte-rendered-content"
              dangerouslySetInnerHTML={{ __html: markdownToHtml(notesMarkdown) }}
            />
          )}
        </>
      )}

      {docKind === "handoffs" && (
        <div style={{ display: "grid", gap: "16px", marginTop: "12px" }}>
          <div className="am-card" style={{ padding: "16px" }}>
            <span className="am-card-eyebrow">NEW HANDOFF (DOCS/HANDOFFS/H-N.MD)</span>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr auto", gap: "10px", marginTop: "10px" }}>
              <input
                type="text"
                className="cp-input"
                placeholder="Handoff summary title..."
                value={newHandoffTitle}
                onChange={(e) => setNewHandoffTitle(e.target.value)}
              />
              <select
                className="cp-input"
                value={newHandoffRole}
                onChange={(e) => setNewHandoffRole(e.target.value)}
                aria-label="Target role"
              >
                <option value="QA">To: QA</option>
                <option value="Developer">To: Developer</option>
                <option value="BA">To: BA</option>
                <option value="DevOps">To: DevOps</option>
                <option value="All project">To: Whole project</option>
              </select>
              <input
                type="text"
                className="cp-input"
                placeholder="Issues (e.g. APP-104)"
                value={newHandoffIssues}
                onChange={(e) => setNewHandoffIssues(e.target.value)}
              />
              <Button
                size="sm"
                onClick={() => {
                  if (!newHandoffTitle.trim()) return;
                  const nextId = `H-${handoffs.length + 1}`;
                  setHandoffs((prev) => [
                    {
                      id: nextId,
                      title: newHandoffTitle.trim(),
                      targetRole: newHandoffRole,
                      issues: newHandoffIssues
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                      status: "open",
                      author: "Kittitee Sitthisom",
                      updatedAt: "Just now",
                      body: newHandoffBody.trim() || "Ready for review and verification.",
                    },
                    ...prev,
                  ]);
                  setNewHandoffTitle("");
                  setNewHandoffBody("");
                  onCopy(nextId, `Created handoff ${nextId}`);
                }}
              >
                <Plus size={14} /> Create handoff
              </Button>
            </div>
            <Textarea
              className="cp-input"
              style={{ marginTop: "10px", minHeight: "72px" }}
              placeholder="Handoff notes, test steps, or deployment context..."
              value={newHandoffBody}
              onChange={(e) => setNewHandoffBody(e.target.value)}
            />
          </div>

          <div style={{ display: "grid", gap: "10px" }}>
            {handoffs.map((h) => (
              <div key={h.id} className="am-card" style={{ padding: "14px 16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <code>{h.id}</code>
                    <strong>{h.title}</strong>
                    <span className="am-role-tag">To: {h.targetRole}</span>
                    {h.issues.map((k) => (
                      <span key={k} className="file-path-pill">
                        {k}
                      </span>
                    ))}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span className="soft-pill">
                      {h.status === "open" ? "Open" : h.status === "acknowledged" ? "Acknowledged" : "Closed"}
                    </span>
                    {h.status === "open" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setHandoffs((prev) =>
                            prev.map((item) => (item.id === h.id ? { ...item, status: "acknowledged" } : item)),
                          )
                        }
                      >
                        <Check size={13} /> Acknowledge
                      </Button>
                    )}
                    {h.status !== "closed" ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setHandoffs((prev) => prev.map((item) => (item.id === h.id ? { ...item, status: "closed" } : item)))
                        }
                      >
                        Close
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setHandoffs((prev) => prev.map((item) => (item.id === h.id ? { ...item, status: "open" } : item)))
                        }
                      >
                        Reopen
                      </Button>
                    )}
                  </div>
                </div>
                <p style={{ margin: "8px 0 4px", fontSize: "13px", opacity: 0.9 }}>{h.body}</p>
                <small style={{ opacity: 0.65 }}>
                  By {h.author} · {h.updatedAt} · docs/handoffs/{h.id}.md
                </small>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function SalesView({ onNotice }: { onNotice: (message: string) => void }) {
  const { t, language } = useI18n();
  const [deals, setDeals] = useState<DealItem[]>(seedDeals);
  const [selectedDealId, setSelectedDealId] = useState<string>(seedDeals[0]?.id ?? "deal-1");
  const [stageFilter, setStageFilter] = useState<string>("All");
  const [documentType, setDocumentType] = useState("Quotation");
  const [newDealOpen, setNewDealOpen] = useState(false);
  const [dealCompany, setDealCompany] = useState("");
  const [dealProject, setDealProject] = useState("");
  const [dealAmount, setDealAmount] = useState("320000");

  const stages = ["All", "Contract active", "Proposal sent", "Draft quotation"];
  const visibleDeals = stageFilter === "All" ? deals : deals.filter((d) => d.stage === stageFilter);
  const selectedDeal = deals.find((d) => d.id === selectedDealId) ?? deals[0]!;
  const totalContractValue = deals.reduce((sum, d) => sum + d.amountNumber, 0);
  const outstandingAmount = deals.reduce((sum, d) => sum + Math.round((d.amountNumber * (100 - d.progress)) / 100), 0);

  return (
    <div className="subpage">
      <SectionHeading
        eyebrow={t.subpages.sales.eyebrow}
        title={t.subpages.sales.title}
        description={t.subpages.sales.description}
        action={
          <Button size="sm" onClick={() => setNewDealOpen(true)}>
            <Plus size={15} /> {t.subpages.sales.newDeal}
          </Button>
        }
      />
      <div className="sales-summary">
        <div>
          <small>{t.subpages.sales.activeContractValue}</small>
          <strong>฿{totalContractValue.toLocaleString()}</strong>
          <span>
            <ArrowUpRight size={14} /> 12% this quarter
          </span>
        </div>
        <div>
          <small>{t.subpages.sales.outstandingPayments}</small>
          <strong>฿{outstandingAmount.toLocaleString()}</strong>
          <span>Across {deals.length} active deals</span>
        </div>
        <div>
          <small>{t.subpages.sales.activeClients}</small>
          <strong>{String(deals.length + 5).padStart(2, "0")}</strong>
          <span>{deals.length} deals in progress</span>
        </div>
      </div>
      <div className="sales-content">
        <div className="deal-list">
          <div className="deal-list-heading">
            <h3>{t.subpages.sales.activeDeals}</h3>
            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <Filter size={13} />
              <select
                className="cp-input"
                style={{ height: "28px", fontSize: "12px", width: "135px" }}
                aria-label="Filter deals by stage"
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
              >
                {stages.map((st) => (
                  <option key={st} value={st}>
                    {st === "All" ? "All stages" : st}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {visibleDeals.map((deal) => (
            <article
              className={`deal-row ${deal.id === selectedDeal.id ? "is-selected" : ""}`}
              key={deal.id}
              onClick={() => setSelectedDealId(deal.id)}
              style={{ cursor: "pointer" }}
            >
              <span className={`avatar deal-avatar ${deal.color}`}>
                {deal.company
                  .split(" ")
                  .map((word) => word[0])
                  .slice(0, 2)
                  .join("")}
              </span>
              <div className="deal-main">
                <strong>{deal.company}</strong>
                <small>
                  <Layers3 size={12} /> {deal.project}
                </small>
                <div className="deal-progress">
                  <span style={{ width: `${deal.progress}%` }} />
                </div>
                <small>{deal.paid} milestones paid</small>
              </div>
              <div className="deal-value">
                <strong>{deal.value}</strong>
                <span>{deal.stage}</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                title={`Preview ${deal.company}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedDealId(deal.id);
                  onNotice(`Loaded ${deal.company} in document preview`);
                }}
              >
                <ChevronRight size={17} />
              </Button>
            </article>
          ))}
        </div>
        <div className="document-preview">
          <div className="preview-header">
            <div>
              <span className="eyebrow">{t.subpages.sales.docPreview}</span>
              <h3>{selectedDeal.company}</h3>
            </div>
            <Button
              size="icon"
              variant="ghost"
              title="Copy document number"
              onClick={() => onNotice(`Copied ${selectedDeal.docNumber}`)}
            >
              <Ellipsis size={18} />
            </Button>
          </div>
          <div className="preview-options">
            <div className="segmented">
              {[
                { key: "Quotation", label: t.subpages.sales.quotation },
                { key: "Billing note", label: t.subpages.sales.billingNote },
                { key: "Receipt", label: t.subpages.sales.receipt },
              ].map((kind) => (
                <button
                  key={kind.key}
                  className={documentType === kind.key ? "segment-active" : ""}
                  onClick={() => setDocumentType(kind.key)}
                >
                  {kind.label}
                </button>
              ))}
            </div>
          </div>
          <div className="paper-preview">
            <div className="paper-top">
              <span className="brand-mark small-brand">
                <Layers3 size={15} />
              </span>
              <span>
                NORTHSTAR
                <br />
                STUDIO
              </span>
              <span className="paper-document-label">
                {documentType.toUpperCase()}
                <strong>{selectedDeal.docNumber}</strong>
              </span>
            </div>
            <hr />
            <small>PREPARED FOR</small>
            <h4>{selectedDeal.company}</h4>
            <p>
              {selectedDeal.project} · {selectedDeal.date}
            </p>
            <div className="paper-table">
              <span>DELIVERY MILESTONE</span>
              <span>AMOUNT</span>
              {selectedDeal.milestones.map((m) => (
                <div key={m.label} style={{ display: "contents" }}>
                  <p>{m.label}</p>
                  <p>{m.amount}</p>
                </div>
              ))}
            </div>
            <div className="paper-total">
              <span>TOTAL CONTRACT VALUE</span>
              <strong>{selectedDeal.value}.00</strong>
            </div>
            <div className="paper-foot">Northstar Studio · Bangkok, Thailand</div>
          </div>
          <div className="preview-actions">
            <Button variant="outline" onClick={() => window.print()}>
              <Download size={14} /> {t.subpages.sales.downloadPdf}
            </Button>
            <Button
              onClick={() => {
                setDeals((prev) =>
                  prev.map((d) =>
                    d.id === selectedDeal.id && d.stage === "Draft quotation"
                      ? { ...d, stage: "Proposal sent" }
                      : d,
                  ),
                );
                onNotice(`${documentType} for ${selectedDeal.company} marked as sent`);
              }}
            >
              <Send size={14} /> {t.subpages.sales.markAsSent}
            </Button>
          </div>
        </div>
      </div>

      {newDealOpen && (
        <div
          className="modal-scrim"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setNewDealOpen(false);
          }}
        >
          <form
            className="create-modal confirm-dialog-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Create new deal"
            onSubmit={(e) => {
              e.preventDefault();
              const company = dealCompany.trim();
              const proj = dealProject.trim();
              const amt = Math.max(10000, Number(dealAmount) || 100000);
              if (!company || !proj) return;
              const half = Math.round(amt * 0.5);
              const created: DealItem = {
                id: `deal-${Date.now()}`,
                company,
                project: proj,
                value: `฿${amt.toLocaleString()}`,
                amountNumber: amt,
                paid: "0 / 2",
                stage: "Draft quotation",
                color: "avatar-lilac",
                progress: 10,
                docNumber: `NO. QT-2026-0${deals.length + 26}`,
                date: "08 December 2026",
                milestones: [
                  { label: "Kickoff · 50%", amount: `฿${half.toLocaleString()}` },
                  { label: "Delivery · 50%", amount: `฿${(amt - half).toLocaleString()}` },
                ],
              };
              setDeals((prev) => [created, ...prev]);
              setSelectedDealId(created.id);
              setDealCompany("");
              setDealProject("");
              setNewDealOpen(false);
              onNotice(language === "th" ? `สร้างดีล ${company} แล้ว` : `Created deal for ${company}`);
            }}
          >
            <div className="modal-header">
              <div>
                <span className="eyebrow">COMMERCIAL WORKSPACE</span>
                <h2>{t.subpages.sales.newDeal}</h2>
              </div>
              <Button type="button" size="icon" variant="ghost" onClick={() => setNewDealOpen(false)}>
                <X size={16} />
              </Button>
            </div>
            <label className="form-label">
              Client / Company
              <input
                className="cp-input"
                autoFocus
                placeholder="e.g. Acme Retail Co."
                value={dealCompany}
                onChange={(e) => setDealCompany(e.target.value)}
                required
              />
            </label>
            <label className="form-label">
              Project name
              <input
                className="cp-input"
                placeholder="e.g. E-commerce redesign"
                value={dealProject}
                onChange={(e) => setDealProject(e.target.value)}
                required
              />
            </label>
            <label className="form-label">
              Contract value (THB)
              <input
                className="cp-input"
                type="number"
                min={1000}
                value={dealAmount}
                onChange={(e) => setDealAmount(e.target.value)}
                required
              />
            </label>
            <div className="modal-actions">
              <Button type="button" variant="outline" onClick={() => setNewDealOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit">{t.common.create}</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function InsightsView({
  issues,
  allIssueEntries,
  projects,
  onOpen,
}: {
  issues: Issue[];
  allIssueEntries?: { project: Project; issue: Issue }[];
  projects?: Project[];
  onOpen: (id: string, projectId?: string) => void;
}) {
  const { t, language } = useI18n();
  const { sessionAiKey } = useWorkspaceStore();
  const [timeframe, setTimeframe] = useState<"week" | "month">("week");
  const [scopeProjectId, setScopeProjectId] = useState<string>("all");
  const [aiSummaryText, setAiSummaryText] = useState<string>("");
  const [aiSummarizing, setAiSummarizing] = useState(false);

  const scopedEntries = useMemo(() => {
    if (allIssueEntries && allIssueEntries.length > 0) {
      return scopeProjectId === "all"
        ? allIssueEntries
        : allIssueEntries.filter((e) => e.project.id === scopeProjectId);
    }
    return issues.map((issue) => ({ project: undefined as Project | undefined, issue }));
  }, [allIssueEntries, issues, scopeProjectId]);

  const scopedIssues = scopedEntries.map((e) => e.issue);
  const done = scopedIssues.filter((issue) => issue.status === "Done").length;
  const inReviewEntries = scopedEntries.filter((e) => e.issue.status === "In Review" || e.issue.status === "Testing (UAT)");
  const aiCount = scopedIssues.filter((i) => Boolean(i.ai)).length;
  const avgCycle = timeframe === "week" ? (done > 3 ? "2.8" : "3.2") : "3.9";
  const multiplier = timeframe === "week" ? 1 : 2;
  const barPairs: [number, number][] = [
    [3, 4],
    [5, 7],
    [3, 5],
    [6, 8],
    [4, 7],
    [5, Math.min(9, 5 + Math.round(aiCount / 2))],
    [Math.min(9, 4 + done), Math.min(10, 5 + done)],
  ];

  return (
    <div className="subpage">
      <SectionHeading
        eyebrow={t.subpages.insights.eyebrow}
        title={t.subpages.insights.title}
        description={t.subpages.insights.description}
        action={
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {projects && projects.length > 0 && (
              <select
                className="cp-input"
                style={{ height: "32px", fontSize: "12px", width: "160px" }}
                aria-label="Filter insights by project"
                value={scopeProjectId}
                onChange={(e) => setScopeProjectId(e.target.value)}
              >
                <option value="all">{language === "th" ? "ทุกโปรเจกต์" : "All projects"}</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.key} · {p.name}
                  </option>
                ))}
              </select>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setTimeframe((curr) => (curr === "week" ? "month" : "week"))}
            >
              <CalendarDays size={14} />{" "}
              {timeframe === "week"
                ? language === "th"
                  ? "สัปดาห์นี้"
                  : "This week"
                : language === "th"
                  ? "30 วันล่าสุด"
                  : "Last 30 days"}{" "}
              <ChevronDown size={13} />
            </Button>
          </div>
        }
      />
      <div className="insight-summary">
        <div className="summary-icon">
          <Sparkles size={18} />
        </div>
        <div style={{ flex: 1 }}>
          <span>{t.subpages.insights.weeklySummary}</span>
          <p>
            {aiSummaryText ||
              `Your team shipped ${done * multiplier} updates ${timeframe === "week" ? "this week" : "this month"} (${aiCount} AI-assisted), with ${inReviewEntries.length} items ready for review or QA hand-off.`}
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="ai-assist-btn"
          disabled={aiSummarizing}
          onClick={async () => {
            setAiSummarizing(true);
            const summaryInput = `Total issues: ${scopedIssues.length}, Done: ${done}, In Review/UAT: ${inReviewEntries.length}, AI-assisted: ${aiCount}. Key items: ${scopedIssues
              .slice(0, 6)
              .map((i) => `${i.key} (${i.status}): ${i.title}`)
              .join("; ")}`;
            const res = await runWorkrailAi({
              task: "insights_summary",
              prompt: summaryInput,
              language,
              ...(sessionAiKey ? { customApiKey: sessionAiKey } : {}),
            });
            setAiSummarizing(false);
            setAiSummaryText(res.text);
          }}
        >
          {aiSummarizing ? <Loader2 size={13} className="auth-v2-spin" /> : <Sparkles size={13} />}
          {language === "th" ? "AI สรุปใหม่" : "Regenerate AI"}
        </Button>
      </div>
      <div className="metric-grid">
        <MetricCard
          label={t.subpages.insights.avgCycleTime}
          value={avgCycle}
          unit="days"
          trend="↓ 0.6 days"
          trendText="vs. prior period"
          icon={<Clock3 size={18} />}
        />
        <MetricCard
          label={t.subpages.insights.issuesCompleted}
          value={String(done * multiplier).padStart(2, "0")}
          unit={timeframe === "week" ? "this week" : "this month"}
          trend="↑ 18%"
          trendText="vs. prior period"
          icon={<CheckCheck size={18} />}
        />
        <MetricCard
          label={t.subpages.insights.activeInReview}
          value={String(inReviewEntries.length).padStart(2, "0")}
          unit="issues"
          trend={`${inReviewEntries.filter((e) => e.issue.status === "Testing (UAT)").length} in UAT`}
          trendText=""
          icon={<Layers3 size={18} />}
        />
      </div>
      <div className="charts-grid">
        <div className="chart-panel">
          <div className="chart-heading">
            <div>
              <span className="eyebrow">{t.subpages.insights.throughput}</span>
              <h3>Work completed</h3>
            </div>
            <span className="chart-legend">
              <i /> Issues / {timeframe === "week" ? "day" : "week"}
            </span>
          </div>
          <div className="chart-plot">
            <div className="chart-axis">
              <span>10</span>
              <span>8</span>
              <span>6</span>
              <span>4</span>
              <span>2</span>
              <span>0</span>
            </div>
            <div className="bar-chart">
              {barPairs.map((pair, index) => (
                <div key={index} className="bar-group">
                  <div style={{ height: `${pair[0] * 10}%` }} />
                  <div style={{ height: `${pair[1] * 10}%` }} />
                  <small>{["M", "T", "W", "T", "F", "S", "S"][index] ?? ""}</small>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="chart-panel cycle-panel">
          <span className="eyebrow">{t.subpages.insights.workInProgress}</span>
          <h3>Flow by status</h3>
          {columns.slice(0, 5).map((column) => {
            const count = scopedIssues.filter((issue) => issue.status === column).length;
            const pct = scopedIssues.length > 0 ? Math.max(8, Math.round((count / scopedIssues.length) * 100)) : 8;
            return (
              <div className="flow-line" key={column}>
                <span className={`status-dot ${statusClass(column)}`} />
                {column}
                <span className="flow-track">
                  <i style={{ width: `${pct}%` }} />
                </span>
                <strong>{count}</strong>
              </div>
            );
          })}
        </div>
      </div>
      <div className="flagged-panel">
        <div className="deal-list-heading">
          <div>
            <span className="eyebrow">{t.subpages.insights.needsAttention}</span>
            <h3>Review & QA hand-off</h3>
          </div>
          <span className="soft-pill warning-pill">{inReviewEntries.length} flagged</span>
        </div>
        {inReviewEntries.map(({ project, issue }) => (
          <button
            className="flagged-row"
            key={`${project?.id ?? "p"}-${issue.id}`}
            onClick={() => onOpen(issue.id, project?.id)}
          >
            <span className="flag-indicator" />
            <span className="issue-key">{issue.key}</span>
            <span>{issue.title}</span>
            <span className="warning-label">{issue.status}</span>
            <ChevronRight size={16} />
          </button>
        ))}
        {inReviewEntries.length === 0 && (
          <div className="empty-column">No items currently awaiting review or QA hand-off.</div>
        )}
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  unit,
  trend,
  trendText,
  icon,
}: {
  label: string;
  value: string;
  unit: string;
  trend: string;
  trendText: string;
  icon: ReactNode;
}) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span>{label}</span>
        <i>{icon}</i>
      </div>
      <div className="metric-value">
        {value}
        <small>{unit}</small>
      </div>
      <div className="metric-trend">
        <strong>{trend}</strong>
        {trendText}
      </div>
    </article>
  );
}

function AiClientLogo({ name, size = 16 }: { name: string; size?: number }) {
  if (name === "Claude Code") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          fill="#D97757"
          d="M12 2l2.1 6.4L20.5 6l-4.2 5.2L22 14l-6.4 1.6L18 21.5l-6-3.8-6 3.8 2.4-5.9L2 14l5.7-2.8L3.5 6l6.4 2.4L12 2z"
        />
      </svg>
    );
  }
  if (name === "Cursor") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path fill="currentColor" d="M12 2L3 7v10l9 5 9-5V7l-9-5zm0 2.3L18.5 8 12 11.7 5.5 8 12 4.3zm-7 5.2l6 3.4v6.7l-6-3.3V9.5zm8 10.1v-6.7l6-3.4v6.8l-6 3.3z" />
      </svg>
    );
  }
  if (name === "VS Code") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          fill="#007ACC"
          d="M17.5 2L8.7 10.1 4.4 6.8 2.5 7.8v8.4l1.9 1 4.3-3.3L17.5 22l4-1.9V3.9L17.5 2zm0 4.6v10.8L11.4 12l6.1-5.4z"
        />
      </svg>
    );
  }
  if (name === "ChatGPT") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          fill="#10A37F"
          d="M21.2 10.2a5.3 5.3 0 0 0-.45-4.35 5.4 5.4 0 0 0-5.81-2.58A5.36 5.36 0 0 0 10.9 1.5a5.4 5.4 0 0 0-5.14 3.74 5.35 5.35 0 0 0-3.58 2.6 5.4 5.4 0 0 0 .66 6.33 5.3 5.3 0 0 0 .45 4.35 5.4 5.4 0 0 0 5.81 2.58 5.36 5.36 0 0 0 4.04 1.77 5.4 5.4 0 0 0 5.14-3.74 5.35 5.35 0 0 0 3.58-2.6 5.4 5.4 0 0 0-.66-6.33zM13.14 21.3a4 4 0 0 1-2.57-.93l.13-.07 4.27-2.46a.7.7 0 0 0 .35-.61v-6l1.8 1.04a.06.06 0 0 1 .03.05v4.96a4.02 4.02 0 0 1-4.01 4.02zM4.52 17.6a4 4 0 0 1-.48-2.69l.13.08 4.27 2.46a.7.7 0 0 0 .7 0l5.2-3v2.08a.06.06 0 0 1-.02.05l-4.3 2.48a4.02 4.02 0 0 1-5.5-1.46zM3.4 8.32a4 4 0 0 1 2.1-1.76v5.09a.7.7 0 0 0 .35.6l5.2 3-1.8 1.04a.06.06 0 0 1-.06 0L4.9 13.81A4.02 4.02 0 0 1 3.4 8.32zm14.78 3.44l-5.2-3 1.8-1.04a.06.06 0 0 1 .06 0l4.3 2.48a4.01 4.01 0 0 1-.62 7.24v-5.08a.7.7 0 0 0-.34-.6zm1.8-2.7l-.13-.08-4.27-2.46a.7.7 0 0 0-.7 0l-5.2 3V7.44a.06.06 0 0 1 .03-.05l4.3-2.48a4.01 4.01 0 0 1 5.97 4.15zm-11.27 3.7l-1.8-1.03a.06.06 0 0 1-.03-.05V6.72a4.01 4.01 0 0 1 6.58-3.09l-.13.07L9.06 6.16a.7.7 0 0 0-.35.61v6zm.98-2.11l2.31-1.33 2.31 1.33v2.66L12 14.64l-2.31-1.33v-2.66z"
        />
      </svg>
    );
  }
  if (name === "Windsurf") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          fill="#09B6A2"
          d="M3 7c3.2 0 4.8 3.2 7.5 3.2S14.8 7 18 7c1.4 0 2.4.5 3 1.1v3.1c-.7-.7-1.7-1.2-3-1.2-3.2 0-4.8 3.2-7.5 3.2S6.2 10 3 10V7zm0 6c3.2 0 4.8 3.2 7.5 3.2s4.3-3.2 7.5-3.2c1.4 0 2.4.5 3 1.1v3.1c-.7-.7-1.7-1.2-3-1.2-3.2 0-4.8 3.2-7.5 3.2S6.2 16 3 16v-3z"
        />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="#4285F4" d="M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10z" />
    </svg>
  );
}

type ToolItem = {
  id: string;
  title: string;
  desc: string;
  kb: number;
  essentialDefault: boolean;
};

const MCP_TOOLS: ToolItem[] = [
  {
    id: "work_context",
    title: "Work context (working / touches)",
    desc: "what each agent is doing on a card and which files it touches",
    kb: 7,
    essentialDefault: true,
  },
  {
    id: "inbox",
    title: "Inbox",
    desc: "your notifications (the bell)",
    kb: 4,
    essentialDefault: false,
  },
  {
    id: "releases",
    title: "Releases",
    desc: "plan releases, release notes, and deployment logs",
    kb: 24,
    essentialDefault: false,
  },
  {
    id: "sprints",
    title: "Sprints",
    desc: "scrum sprints and burndown",
    kb: 11,
    essentialDefault: true,
  },
  {
    id: "files",
    title: "Files and doc history",
    desc: "raw md files, doc history and restore, delete docs",
    kb: 18,
    essentialDefault: true,
  },
  {
    id: "attachments",
    title: "Attachments",
    desc: "files attached to issues",
    kb: 7,
    essentialDefault: false,
  },
  {
    id: "votes_watchers",
    title: "Votes and watchers",
    desc: "votes and watching issues",
    kb: 8,
    essentialDefault: false,
  },
  {
    id: "insights",
    title: "Insights",
    desc: "manager numbers and automatic summaries",
    kb: 10,
    essentialDefault: false,
  },
];

const CORE_TOOLS_KB = 92; // Base core issues/projects tools so 92 + 112 = 204 KB full

type AgentRecord = {
  id: string;
  name: string;
  role: string;
  paused: boolean;
  runs: { id: string; action: string; time: string; status: "ok" | "blocked" }[];
};

export function IntegrationView({ onCopy }: { onCopy: (text: string, message?: string) => void }) {
  const { t, language } = useI18n();
  const { sessionAiKey, setSessionAiKey } = useWorkspaceStore();
  const [testingAi, setTestingAi] = useState(false);
  const [aiTestResult, setAiTestResult] = useState<string>("");
  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [createAgentOpen, setCreateAgentOpen] = useState(false);
  const [newAgentName, setNewAgentName] = useState("");
  const [newAgentRole, setNewAgentRole] = useState("Developer");
  const [logsAgentId, setLogsAgentId] = useState<string | null>(null);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [tokens, setTokens] = useState<{ id: string; name: string; role: string; expiry: string; preview: string }[]>([]);
  const [tokenName, setTokenName] = useState("Claude Code");
  const [tokenRole, setTokenRole] = useState("");
  const [tokenExpiry, setTokenExpiry] = useState("90 days");
  const [signedInApps, setSignedInApps] = useState([
    {
      id: "chatgpt-oauth",
      name: "ChatGPT",
      via: "signed in via browser",
      lastUsed: "last used 6d ago",
      expires: "expires 16 Nov 2027",
      role: "Admin",
    },
  ]);

  const [aiClient, setAiClient] = useState("Claude Code");
  const [toolSetMode, setToolSetMode] = useState<"Full" | "Essential" | "Custom">("Full");
  const [enabledTools, setEnabledTools] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(MCP_TOOLS.map((t) => [t.id, true])),
  );

  const selectToolPreset = (preset: "Full" | "Essential" | "Custom") => {
    setToolSetMode(preset);
    if (preset === "Full") {
      setEnabledTools(Object.fromEntries(MCP_TOOLS.map((t) => [t.id, true])));
    } else if (preset === "Essential") {
      setEnabledTools(Object.fromEntries(MCP_TOOLS.map((t) => [t.id, t.essentialDefault])));
    }
  };

  const toggleTool = (id: string) => {
    setEnabledTools((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      const allOn = MCP_TOOLS.every((t) => next[t.id]);
      const allEssential = MCP_TOOLS.every((t) => Boolean(next[t.id]) === t.essentialDefault);
      setToolSetMode(allOn ? "Full" : allEssential ? "Essential" : "Custom");
      return next;
    });
  };

  const optionalKb = MCP_TOOLS.reduce((sum, t) => sum + (enabledTools[t.id] ? t.kb : 0), 0);
  const totalKb = CORE_TOOLS_KB + optionalKb;
  const maxKb = CORE_TOOLS_KB + MCP_TOOLS.reduce((sum, t) => sum + t.kb, 0); // 204 KB
  const approxTokensK = Math.round(totalKb / 4);
  const barPercent = Math.min(100, Math.round((totalKb / maxKb) * 100));

  const toolsQuery =
    toolSetMode === "Full"
      ? ""
      : toolSetMode === "Essential"
        ? "?tools=essential"
        : `?tools=${MCP_TOOLS.filter((t) => enabledTools[t.id])
            .map((t) => t.id)
            .join(",")}`;

  const mcpUrl = `https://mcp.workrail.ai/mcp${toolsQuery || "?tools=essential"}`;

  const clientCommands: Record<string, { title: string; command: string; steps: string[] }> = {
    "Claude Code": {
      title: "Shortcut for Claude Code",
      command: `claude mcp add --transport http workrail "${mcpUrl}"`,
      steps: ["1. Run the command in a terminal", "2. In Claude Code type /mcp and pick workrail to sign in"],
    },
    Cursor: {
      title: "Shortcut for Cursor",
      command: `cursor --add-mcp '{"name":"workrail","url":"${mcpUrl}"}'`,
      steps: ["1. Run the command or add the URL in Cursor → Settings → MCP", "2. Click Connect to sign in via browser"],
    },
    "VS Code": {
      title: "Shortcut for VS Code",
      command: `code --add-mcp '{"name":"workrail","type":"http","url":"${mcpUrl}"}'`,
      steps: ["1. Run the command in a terminal", "2. Open GitHub Copilot Chat in Agent mode and authorize Workrail"],
    },
    Windsurf: {
      title: "Shortcut for Windsurf",
      command: `windsurf mcp add workrail "${mcpUrl}"`,
      steps: ["1. Add the server URL to your Windsurf mcp_config.json", "2. Sign in when prompted in browser"],
    },
    "Gemini CLI": {
      title: "Shortcut for Gemini CLI",
      command: `gemini mcp add --http workrail "${mcpUrl}"`,
      steps: ["1. Run the command in your terminal", "2. Authenticate in your browser to link your workspace"],
    },
    ChatGPT: {
      title: "Shortcut for ChatGPT",
      command: mcpUrl,
      steps: ["1. Open ChatGPT Settings → Connectors → Add custom MCP", "2. Paste the URL above and sign in with OAuth"],
    },
  };

  const currentClient = clientCommands[aiClient] ?? clientCommands["Claude Code"]!;

  const handleCreateAgent = () => {
    const cleanName = newAgentName.trim() || `release-agent-${agents.length + 1}`;
    const created: AgentRecord = {
      id: `agent-${Date.now()}`,
      name: cleanName.toLowerCase().replace(/\s+/g, "-"),
      role: newAgentRole,
      paused: false,
      runs: [
        { id: "r-1", action: "get_workspace_brief() → loaded docs/brief.md", time: "Just now", status: "ok" },
      ],
    };
    setAgents((prev) => [...prev, created]);
    setNewAgentName("");
    setCreateAgentOpen(false);
    onCopy(created.name, `Created agent ${created.name} (${created.role})`);
  };

  const handleCreateToken = () => {
    const cleanName = tokenName.trim() || "Claude Code";
    const secret = `board_pat_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 8)}`;
    setTokens((prev) => [
      {
        id: `tok-${Date.now()}`,
        name: cleanName,
        role: tokenRole.trim() || "General",
        expiry: tokenExpiry,
        preview: `${secret.slice(0, 14)}…`,
      },
      ...prev,
    ]);
    onCopy(secret, `Token created and copied for ${cleanName}`);
  };

  const handleConvertAppToAgent = (appId: string, appName: string) => {
    setSignedInApps((prev) => prev.filter((a) => a.id !== appId));
    setAgents((prev) => [
      ...prev,
      {
        id: `agent-${Date.now()}`,
        name: `${appName.toLowerCase()}-agent`,
        role: "Admin",
        paused: false,
        runs: [
          { id: "r-oauth", action: `Converted OAuth app ${appName} to agent account`, time: "Just now", status: "ok" },
        ],
      },
    ]);
    onCopy(`${appName.toLowerCase()}-agent`, `Converted ${appName} to an agent account`);
  };

  const activeLogsAgent = agents.find((a) => a.id === logsAgentId) ?? null;

  return (
    <div className="agent-mcp-page">
      <div className="agent-mcp-container">
        <header className="agent-mcp-header">
          <h1>Agent &amp; MCP access</h1>
          <p>{t.subpages.mcp.desc}</p>
        </header>

        <div className="agent-mcp-grid">
          {/* LEFT COLUMN */}
          <div className="agent-mcp-col">
            {/* MY AGENTS CARD */}
            <section className="am-card">
              <span className="am-card-eyebrow">{t.subpages.mcp.myAgents}</span>
              <p className="am-card-desc">
                An agent account is a named AI agent that you own: it works with your rights, keeps a run log and has a pause button.
              </p>
              <p className="am-card-desc">
                Already use a personal token in an AI client? Use &ldquo;Convert to agent account&rdquo; on that token below to move it to one of these agents.
              </p>

              <div className="am-btn-row">
                <button
                  type="button"
                  className="am-lime-btn"
                  onClick={() => {
                    setNewAgentName(`release-agent-${agents.length + 1}`);
                    setCreateAgentOpen(true);
                  }}
                >
                  <Plus size={15} /> {t.subpages.mcp.createAgent}
                </button>
                {agents.length > 0 && (
                  <button
                    type="button"
                    className="am-outline-btn"
                    onClick={() => {
                      const anyActive = agents.some((a) => !a.paused);
                      setAgents((prev) => prev.map((a) => ({ ...a, paused: anyActive })));
                      onCopy(
                        anyActive ? "Paused all agents" : "Resumed all agents",
                        anyActive ? "All agents paused (403 agent_paused)" : "All agents resumed",
                      );
                    }}
                  >
                    {agents.some((a) => !a.paused) ? (language === "th" ? "หยุด Agent ทั้งหมด" : "Pause all agents") : (language === "th" ? "เปิดใช้งาน Agent ทั้งหมด" : "Resume all agents")}
                  </button>
                )}
                <button
                  type="button"
                  className="am-outline-btn"
                  onClick={() => setDirectoryOpen(true)}
                >
                  <Sparkles size={14} /> {language === "th" ? "จัดการ Agents ทั้งหมด" : "Manage all company agents"}
                </button>
              </div>

              <div className="am-limit-bar">
                <span className="am-limit-label">{t.subpages.mcp.companyLimit}</span>
                <span className="am-beta-pill">Beta</span>
                <strong>{agents.length} of 10 used</strong>
              </div>

              {agents.length === 0 ? (
                <div className="am-dashed-empty">
                  You have no agents yet — create one to give an AI its own name, history and stop button.
                </div>
              ) : (
                <div className="am-item-list">
                  {agents.map((ag) => (
                    <div key={ag.id} className="am-list-row">
                      <div className="am-list-main">
                        <strong>{ag.name}</strong>
                        <span className="am-role-tag">{ag.role}</span>
                        <small>{ag.paused ? "Paused" : `Active · ${ag.runs.length} run(s)`}</small>
                      </div>
                      <div className="am-row-actions">
                        <button
                          type="button"
                          className="am-outline-btn am-btn-xs"
                          onClick={() => setLogsAgentId(ag.id)}
                        >
                          <History size={12} /> Logs
                        </button>
                        <button
                          type="button"
                          className="am-outline-btn am-btn-xs"
                          onClick={() =>
                            setAgents((prev) =>
                              prev.map((item) => (item.id === ag.id ? { ...item, paused: !item.paused } : item)),
                            )
                          }
                        >
                          {ag.paused ? "Resume" : "Pause"}
                        </button>
                        <button
                          type="button"
                          className="am-danger-btn am-btn-xs"
                          title={`Delete ${ag.name}`}
                          onClick={() => setAgents((prev) => prev.filter((item) => item.id !== ag.id))}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* PERSONAL ACCESS TOKENS CARD */}
            <section className="am-card">
              <div className="am-card-head-row">
                <span className="am-card-eyebrow">{t.subpages.mcp.personalTokens}</span>
                <span className="am-scope-pill">✓ scopes = same as you (user parity)</span>
              </div>

              <div className="am-token-form">
                <input
                  type="text"
                  className="am-input"
                  value={tokenName}
                  onChange={(e) => setTokenName(e.target.value)}
                  placeholder="Claude Code"
                  aria-label="Token name"
                />
                <input
                  type="text"
                  className="am-input"
                  value={tokenRole}
                  onChange={(e) => setTokenRole(e.target.value)}
                  placeholder="e.g. Developer, QA"
                  aria-label="Agent role"
                />
                <select
                  className="am-select"
                  value={tokenExpiry}
                  onChange={(e) => setTokenExpiry(e.target.value)}
                  aria-label="Token expiration"
                >
                  <option value="30 days">30 days</option>
                  <option value="90 days">90 days</option>
                  <option value="1 year">1 year</option>
                  <option value="No expiry">No expiry</option>
                </select>
                <button type="button" className="am-lime-btn" onClick={handleCreateToken}>
                  <Plus size={15} /> {t.subpages.mcp.newToken}
                </button>
              </div>

              <p className="am-card-subhint">
                Your agent learns its role from this; Workrail warns it when it steps into another role&apos;s work.
              </p>

              {tokens.length === 0 ? (
                <div className="am-dashed-empty">No personal access tokens yet</div>
              ) : (
                <div className="am-item-list">
                  {tokens.map((tok) => (
                    <div key={tok.id} className="am-list-row">
                      <div className="am-list-main">
                        <strong>{tok.name}</strong>
                        <span className="am-role-tag">{tok.role}</span>
                        <code>{tok.preview}</code>
                        <small>Expires in {tok.expiry}</small>
                      </div>
                      <div className="am-row-actions">
                        <button
                          type="button"
                          className="am-outline-btn am-btn-xs"
                          onClick={() => {
                            setTokens((prev) => prev.filter((item) => item.id !== tok.id));
                            setAgents((prev) => [
                              ...prev,
                              {
                                id: `agent-${Date.now()}`,
                                name: tok.name.toLowerCase().replace(/\s+/g, "-"),
                                role: tok.role,
                                paused: false,
                                runs: [{ id: "r-tok", action: "Migrated from PAT", time: "Just now", status: "ok" }],
                              },
                            ]);
                          }}
                        >
                          ⇄ Convert to agent account
                        </button>
                        <button
                          type="button"
                          className="am-danger-btn am-btn-xs"
                          onClick={() => setTokens((prev) => prev.filter((item) => item.id !== tok.id))}
                        >
                          Revoke
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* SIGNED-IN APPS CARD */}
            <section className="am-card">
              <div className="am-card-head-row">
                <span className="am-card-eyebrow">SIGNED-IN APPS</span>
                <span className="am-neutral-pill">OAuth</span>
              </div>

              {signedInApps.length === 0 ? (
                <div className="am-dashed-empty">No OAuth apps currently signed in</div>
              ) : (
                <div className="am-item-list">
                  {signedInApps.map((app) => (
                    <div key={app.id} className="am-oauth-row">
                      <div className="am-oauth-left">
                        <span className="am-oauth-logo">
                          <AiClientLogo name={app.name} size={18} />
                        </span>
                        <div className="am-oauth-meta">
                          <strong>{app.name}</strong>
                          <div className="am-oauth-sub">
                            <span>{app.via}</span>
                            <span>·</span>
                            <span>{app.lastUsed}</span>
                          </div>
                          <div className="am-oauth-sub">
                            <span>{app.expires}</span>
                            <span className="am-role-tag">{app.role}</span>
                          </div>
                        </div>
                      </div>
                      <div className="am-oauth-actions">
                        <span className="am-cyan-badge">&lt;&gt; OAuth app</span>
                        <button
                          type="button"
                          className="am-outline-btn am-btn-xs"
                          onClick={() => handleConvertAppToAgent(app.id, app.name)}
                        >
                          ⇄ Convert to agent account
                        </button>
                        <button
                          type="button"
                          className="am-danger-btn am-btn-xs"
                          onClick={() => setSignedInApps((prev) => prev.filter((a) => a.id !== app.id))}
                        >
                          Sign out app
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* RECENT COMMITS BY YOUR AGENTS */}
            <section className="am-card">
              <span className="am-card-eyebrow">RECENT COMMITS BY YOUR AGENTS · MD TREE (GET_HISTORY)</span>
              <div className="am-commit-row">
                <div className="am-commit-left">
                  <code className="am-commit-hash">574c54e</code>
                  <span className="am-commit-msg">create TOPIA-1</span>
                </div>
                <div className="am-commit-right">
                  <span className="am-cyan-badge">&lt;&gt; MCP</span>
                  <small>6d</small>
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN */}
          <div className="agent-mcp-col">
            {/* AI PROVIDER & API KEY CARD */}
            <section className="am-card">
              <div className="am-card-head-row">
                <h2 className="am-card-title">
                  {language === "th" ? "ผู้ช่วย AI (Gemini API)" : "Built-in AI Assistant (Gemini)"}
                </h2>
                <span className="am-cyan-badge">
                  {sessionAiKey ? "Session key active" : "Server .env.local"}
                </span>
              </div>
              <p className="am-card-desc">
                {language === "th"
                  ? "ใช้งานได้ใน Issue Drawer (ร่างรายละเอียด & แนะนำ Subtasks), Project Brief และ Manager Insights โดยเก็บคีย์ฝั่งเซิร์ฟเวอร์อย่างปลอดภัย"
                  : "Powers AI Draft & Subtask suggestions in Issue Drawer, Brief polish, and Insights summaries via server-side proxy."}
              </p>
              <div className="am-ai-key-row">
                <label style={{ flex: 1, display: "grid", gap: "4px", fontSize: "12px" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", opacity: 0.8 }}>
                    <KeyRound size={12} />{" "}
                    {language === "th" ? "กำหนด API Key เฉพาะเซสชันนี้ (ไม่บังคับ)" : "Optional session API key override"}
                  </span>
                  <input
                    type="password"
                    className="am-input"
                    value={sessionAiKey}
                    onChange={(e) => setSessionAiKey(e.target.value)}
                    placeholder={language === "th" ? "ใช้คีย์จาก .env.local เป็นค่าเริ่มต้น" : "Uses server .env.local key by default"}
                  />
                </label>
                <button
                  type="button"
                  className="am-lime-btn"
                  disabled={testingAi}
                  onClick={async () => {
                    setTestingAi(true);
                    setAiTestResult("");
                    const res = await runWorkrailAi({
                      task: "test_connection",
                      prompt: "Hello Workrail",
                      language,
                      ...(sessionAiKey.trim() ? { customApiKey: sessionAiKey.trim() } : {}),
                    });
                    setTestingAi(false);
                    const msg =
                      res.provider === "gemini"
                        ? `✓ Connected (${res.model}): ${res.text}`
                        : `Fallback (${res.model})${res.error ? ` — ${res.error}` : ""}`;
                    setAiTestResult(msg);
                    onCopy("ai-test", res.provider === "gemini" ? "Gemini API connected" : "AI fallback ready");
                  }}
                >
                  {testingAi ? <Loader2 size={14} className="auth-v2-spin" /> : <Sparkles size={14} />}
                  {language === "th" ? "ทดสอบเชื่อมต่อ AI" : "Test AI"}
                </button>
              </div>
              {aiTestResult && <p className="onboarding-ai-status">{aiTestResult}</p>}
            </section>

            {/* CONNECT AN AI AGENT CARD */}
            <section className="am-card">
              <div className="am-card-head-row">
                <h2 className="am-card-title">Connect an AI agent</h2>
                <span className="am-cyan-badge">&lt;&gt; Streamable HTTP</span>
              </div>
              <p className="am-card-desc">
                Add Workrail as an MCP server to any AI agent and it sees the same projects as you. Every write must send{" "}
                <code className="am-inline-code">version</code> and records <code className="am-inline-code">agent_token_id</code> in the commit.
              </p>

              {/* Sub-box 1: Any AI assistant */}
              <div className="am-tinted-box">
                <div className="am-tinted-head">
                  <strong>
                    <FileCode2 size={14} /> Any AI assistant — one link, no setup
                  </strong>
                  <button
                    type="button"
                    className="am-outline-btn am-btn-xs"
                    onClick={() =>
                      onCopy(
                        "Read https://www.workrail.ai/agents.md and help me use Workrail.",
                        "Copied assistant message",
                      )
                    }
                  >
                    Copy message
                  </button>
                </div>
                <p className="am-card-desc">
                  Send this to ChatGPT, Claude, Gemini, Copilot or any assistant: it reads the guide for AI agents and knows what Workrail is and how to use it, even without MCP.
                </p>
                <div className="am-mono-line">Read https://www.workrail.ai/agents.md and help me use Workrail.</div>
                <a
                  href="#agents-md"
                  className="am-green-link"
                  onClick={(e) => {
                    e.preventDefault();
                    onCopy("https://www.workrail.ai/agents.md", "Copied agents.md URL");
                  }}
                >
                  Open the guide for AI agents (agents.md) →
                </a>
              </div>

              {/* Sub-box 2: Let your agent set itself up */}
              <div className="am-tinted-box">
                <div className="am-tinted-head">
                  <strong>
                    <Sparkles size={14} /> Let your agent set itself up
                  </strong>
                  <button
                    type="button"
                    className="am-outline-btn am-btn-xs"
                    onClick={() =>
                      onCopy(
                        "Connect yourself to Workrail: read https://mcp.workrail.ai/connect.md and follow the steps for the client you are running in.",
                        "Copied setup prompt",
                      )
                    }
                  >
                    Copy prompt
                  </button>
                </div>
                <div className="am-mono-line">
                  Connect yourself to Workrail: read https://mcp.workrail.ai/connect.md and follow the steps for the client you are running in.
                </div>
                <a
                  href="#connect-md"
                  className="am-green-link"
                  onClick={(e) => {
                    e.preventDefault();
                    onCopy("https://mcp.workrail.ai/connect.md", "Copied connect.md URL");
                  }}
                >
                  All clients (connect.md) →
                </a>
              </div>

              {/* AI client selector */}
              <div className="am-client-picker-row">
                <label htmlFor="am-ai-client-select">AI client</label>
                <select
                  id="am-ai-client-select"
                  className="am-select am-client-select"
                  value={aiClient}
                  onChange={(e) => setAiClient(e.target.value)}
                >
                  {Object.keys(clientCommands).map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Shortcut box */}
              <div className="am-shortcut-box">
                <div className="am-shortcut-title">
                  <AiClientLogo name={aiClient} size={15} />
                  <strong>{currentClient.title}</strong>
                </div>
                <pre className="am-command-code">{currentClient.command}</pre>
                <div>
                  <button
                    type="button"
                    className="am-lime-btn am-btn-sm"
                    onClick={() => onCopy(currentClient.command, `Copied ${aiClient} command`)}
                  >
                    Copy command
                  </button>
                </div>
                <div className="am-shortcut-steps">
                  {currentClient.steps.map((step, i) => (
                    <span key={i}>{step}</span>
                  ))}
                </div>
              </div>
            </section>

            {/* TOOL SET — SAVE TOKENS CARD */}
            <section className="am-card">
              <div className="am-card-head-row">
                <h2 className="am-card-title">{t.subpages.mcp.toolSet}</h2>
                <span className="am-neutral-pill">?tools=</span>
              </div>
              <p className="am-card-desc">
                An agent that doesn&apos;t need every feature can load fewer tools. Choose what this connection gets — the URL in the config below changes with it.
              </p>

              {/* Segmented control: Full | Essential | Custom */}
              <div className="am-segmented" role="tablist" aria-label="Tool set preset">
                {(["Full", "Essential", "Custom"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={toolSetMode === tab}
                    className={toolSetMode === tab ? "is-active" : ""}
                    onClick={() => selectToolPreset(tab)}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {/* 2-column grid of 10 tool toggles */}
              <div className="am-tools-grid">
                {MCP_TOOLS.map((tool) => {
                  const isOn = Boolean(enabledTools[tool.id]);
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      className={`am-tool-card ${isOn ? "is-on" : "is-off"}`}
                      onClick={() => toggleTool(tool.id)}
                      aria-pressed={isOn}
                    >
                      <span className={`am-switch ${isOn ? "is-on" : ""}`}>
                        <i />
                      </span>
                      <div className="am-tool-copy">
                        <strong>{tool.title}</strong>
                        <small>{tool.desc}</small>
                      </div>
                      <span className="am-tool-kb">+{tool.kb} KB</span>
                    </button>
                  );
                })}
              </div>

              {/* Token usage bar */}
              <div className="am-usage-summary">
                <strong>
                  ≈ {totalKb} KB · ≈ {approxTokensK}k tokens per session (all tools ≈ {maxKb} KB)
                </strong>
                <div className="am-usage-bar">
                  <i style={{ width: `${barPercent}%` }} />
                </div>
                <p className="am-usage-foot">
                  The URL only changes this connection — sign-in with OAuth keeps working, and you can change the tool set later by editing the URL.{" "}
                  <button
                    type="button"
                    className="am-outline-btn am-btn-xs"
                    onClick={() => onCopy(mcpUrl, "Copied current tool set URL")}
                  >
                    About tool sets →
                  </button>
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>

      {createAgentOpen && (
        <div
          className="modal-scrim"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCreateAgentOpen(false);
          }}
        >
          <form
            className="create-modal confirm-dialog-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Create agent account"
            onSubmit={(e) => {
              e.preventDefault();
              handleCreateAgent();
            }}
          >
            <div className="modal-header">
              <div>
                <span className="eyebrow">MY AGENTS</span>
                <h2>{t.subpages.mcp.createAgent}</h2>
              </div>
              <Button type="button" size="icon" variant="ghost" onClick={() => setCreateAgentOpen(false)}>
                <X size={16} />
              </Button>
            </div>
            <label className="form-label">
              Agent name
              <input
                className="cp-input"
                autoFocus
                placeholder="e.g. qa-review-bot"
                value={newAgentName}
                onChange={(e) => setNewAgentName(e.target.value)}
                required
              />
            </label>
            <label className="form-label">
              Role lane
              <select className="cp-input" value={newAgentRole} onChange={(e) => setNewAgentRole(e.target.value)}>
                <option value="Developer">Developer</option>
                <option value="QA">QA</option>
                <option value="BA">BA</option>
                <option value="DevOps">DevOps</option>
                <option value="Admin">Admin</option>
              </select>
            </label>
            <div className="modal-actions">
              <Button type="button" variant="outline" onClick={() => setCreateAgentOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit">{t.common.create}</Button>
            </div>
          </form>
        </div>
      )}

      {activeLogsAgent && (
        <div
          className="modal-scrim"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setLogsAgentId(null);
          }}
        >
          <div className="create-modal sprints-modal" role="dialog" aria-modal="true" aria-label="Agent run logs">
            <div className="modal-header">
              <div>
                <span className="eyebrow">AGENT RUN LOGS · {activeLogsAgent.role}</span>
                <h2>{activeLogsAgent.name}</h2>
              </div>
              <Button type="button" size="icon" variant="ghost" onClick={() => setLogsAgentId(null)}>
                <X size={16} />
              </Button>
            </div>
            <div className="drawer-linked-list">
              {activeLogsAgent.runs.map((run) => (
                <div key={run.id} className="drawer-linked-row">
                  <code>{run.status.toUpperCase()}</code>
                  <span>{run.action}</span>
                  <small>{run.time}</small>
                </div>
              ))}
            </div>
            <div className="modal-actions">
              <Button type="button" onClick={() => setLogsAgentId(null)}>
                {t.common.close}
              </Button>
            </div>
          </div>
        </div>
      )}

      {directoryOpen && (
        <div
          className="modal-scrim"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDirectoryOpen(false);
          }}
        >
          <div className="create-modal sprints-modal" role="dialog" aria-modal="true" aria-label="Company agents directory">
            <div className="modal-header">
              <div>
                <span className="eyebrow">COMPANY AGENT DIRECTORY</span>
                <h2>{language === "th" ? "Agents ทั้งหมดในบริษัท" : "All company agents"}</h2>
              </div>
              <Button type="button" size="icon" variant="ghost" onClick={() => setDirectoryOpen(false)}>
                <X size={16} />
              </Button>
            </div>
            <div className="drawer-linked-list">
              {agents.length === 0 ? (
                <div className="sprints-empty-box">No custom agent accounts created yet.</div>
              ) : (
                agents.map((ag) => (
                  <div key={ag.id} className="drawer-linked-row">
                    <code>{ag.role}</code>
                    <span>{ag.name}</span>
                    <small>{ag.paused ? "Paused" : "Active"}</small>
                  </div>
                ))
              )}
            </div>
            <div className="modal-actions">
              <Button type="button" onClick={() => setDirectoryOpen(false)}>
                {t.common.close}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function TeamView({ onNotice }: { onNotice: (message: string) => void }) {
  const { t, language } = useI18n();
  const [members, setMembers] = useState(() =>
    people.map((name, index) => ({
      name,
      initials: peopleAvatars[name]?.[0] ?? "TM",
      color: peopleAvatars[name]?.[1] ?? "avatar-mint",
      active: index < 3,
      role: ["Project admin", "Developer", "QA", "BA"][index] ?? "Developer",
      access: index === 0 ? "Project admin" : "Member",
    })),
  );
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState("Developer");
  const activeCount = members.filter((m) => m.active).length;

  const toggle = (index: number) => {
    const member = members[index];
    if (!member) return;
    const next = !member.active;
    if (!next && !window.confirm(`Suspend ${member.name}? Their issues, comments, and Markdown records remain preserved.`)) {
      return;
    }
    setMembers((current) => current.map((m, idx) => (idx === index ? { ...m, active: next } : m)));
    onNotice(next ? `${member.name} is active again` : `${member.name} suspended`);
  };

  return (
    <div className="subpage">
      <SectionHeading
        eyebrow={language === "th" ? "การจัดการผู้ใช้ & สิทธิ์" : "USER & ROLE MANAGEMENT"}
        title={language === "th" ? "ผู้ใช้ & สมาชิกโปรเจกต์" : "Users & project members"}
        description={
          language === "th"
            ? "จัดการผู้ใช้งานในพื้นที่ทำงาน กำหนดบทบาทเริ่มต้น (Developer, QA, BA, Project admin) และสถานะบัญชี"
            : "Manage workspace users, default role lanes (Developer, QA, BA, Project admin), and account status."
        }
        action={
          <Button size="sm" variant="outline" onClick={() => setInviteOpen(true)}>
            <Plus size={15} /> {language === "th" ? "เชิญผู้ใช้" : "Invite user"}
          </Button>
        }
      />
      <div className="billing-cards">
        <div className="billing-card">
          <span>{language === "th" ? "ผู้ใช้ที่เปิดใช้งาน" : "ACTIVE USERS"}</span>
          <strong>
            {activeCount} <small>{language === "th" ? "คน" : "users"}</small>
          </strong>
          <p>
            {members.length} {language === "th" ? "ผู้ใช้ที่ลงทะเบียนทั้งหมด" : "total registered users"}
          </p>
        </div>
        <div className="billing-card">
          <span>{t.subpages.team.connectedAgents}</span>
          <strong>
            4 <small>agents</small>
          </strong>
          <p>
            <span className="free-badge">
              <Sparkles size={12} /> {language === "th" ? "สิทธิ์เดียวกับเจ้าของ (ใช้งานฟรีเสมอ)" : "Same permissions as owner (user parity)"}
            </span>
          </p>
          <div className="agent-icons">
            <span className="client-logo client-claude">
              <AiClientLogo name="Claude Code" size={13} />
            </span>
            <span className="client-logo client-cursor">
              <AiClientLogo name="Cursor" size={13} />
            </span>
            <span className="client-logo client-vscode">
              <AiClientLogo name="VS Code" size={13} />
            </span>
            <span className="client-logo client-gemini">
              <AiClientLogo name="Gemini CLI" size={13} />
            </span>
          </div>
        </div>
        <div className="billing-card accrued-card">
          <span>{language === "th" ? "สายงาน & บทบาท" : "ROLE LANES"}</span>
          <strong>
            4 <small>{language === "th" ? "บทบาท" : "lanes"}</small>
          </strong>
          <p>Developer · QA · BA · DevOps</p>
          <div className="seat-formula">{language === "th" ? "ใช้สำหรับกำหนดบอร์ดและการส่งมอบงาน" : "Used for board lane guidance & handoffs"}</div>
        </div>
      </div>
      <div className="member-table-wrap">
        <div className="deal-list-heading">
          <div>
            <h3>Users</h3>
            <p>Manage user roles, role lanes, and active access status.</p>
          </div>
          <span className="soft-pill">{activeCount} active</span>
        </div>
        <div className="member-table">
          <div className="member-table-head">
            <span>USER</span>
            <span>ROLE / LANE</span>
            <span>ACCESS</span>
            <span>STATUS</span>
          </div>
          {members.map((member, index) => (
            <div className="member-table-row" key={`${member.name}-${index}`}>
              <span className="member-name">
                <span className={`avatar ${member.color}`}>{member.initials}</span>
                <strong>{member.name}</strong>
                {index === 0 && <span className="you-badge">YOU</span>}
              </span>
              <span>
                <select
                  className="cp-input"
                  style={{ height: "30px", fontSize: "12px", width: "145px" }}
                  value={member.role}
                  aria-label={`Role for ${member.name}`}
                  onChange={(e) => {
                    const nextRole = e.target.value;
                    setMembers((prev) => prev.map((m, i) => (i === index ? { ...m, role: nextRole } : m)));
                    onNotice(`Updated ${member.name} role to ${nextRole}`);
                  }}
                >
                  <option value="Project admin">Project admin</option>
                  <option value="Developer">Developer</option>
                  <option value="QA">QA</option>
                  <option value="BA">BA</option>
                  <option value="DevOps">DevOps</option>
                  <option value="Viewer">Viewer</option>
                </select>
              </span>
              <span>{member.access}</span>
              <span className="seat-toggle-cell">
                <button
                  className={`seat-toggle ${member.active ? "is-on" : ""}`}
                  role="switch"
                  aria-checked={member.active}
                  aria-label={`${member.active ? "Suspend" : "Activate"} ${member.name}`}
                  onClick={() => toggle(index)}
                >
                  <i />
                </button>
                <span className={member.active ? "seat-active-label" : "seat-suspended-label"}>
                  {member.active ? "Active" : "Suspended"}
                </span>
              </span>
            </div>
          ))}
        </div>
        <p className="billing-footnote">
          <LockKeyhole size={13} /> If an owner is suspended, their connected AI agents pause automatically (`403 agent_paused`). All existing work and Markdown records are preserved.
        </p>
      </div>

      {inviteOpen && (
        <div
          className="modal-scrim"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setInviteOpen(false);
          }}
        >
          <form
            className="create-modal confirm-dialog-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Invite user"
            onSubmit={(e) => {
              e.preventDefault();
              const clean = inviteName.trim();
              if (!clean) return;
              const initials = clean
                .split(/\s+/)
                .map((w) => w[0]?.toUpperCase() ?? "")
                .slice(0, 2)
                .join("");
              setMembers((prev) => [
                ...prev,
                {
                  name: clean,
                  initials: initials || "TM",
                  color: "avatar-mint",
                  active: true,
                  role: inviteRole,
                  access: inviteRole === "Project admin" ? "Project admin" : "Member",
                },
              ]);
              setInviteName("");
              setInviteOpen(false);
              onNotice(`Invited ${clean} as ${inviteRole}`);
            }}
          >
            <div className="modal-header">
              <div>
                <span className="eyebrow">USER & ROLE MANAGEMENT</span>
                <h2>{language === "th" ? "เชิญสมาชิกใหม่" : "Invite teammate"}</h2>
              </div>
              <Button type="button" size="icon" variant="ghost" onClick={() => setInviteOpen(false)}>
                <X size={16} />
              </Button>
            </div>
            <label className="form-label">
              Full name
              <input
                className="cp-input"
                autoFocus
                placeholder="e.g. Pimchanok Wong"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                required
              />
            </label>
            <label className="form-label">
              Default role lane
              <select className="cp-input" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
                <option value="Developer">Developer</option>
                <option value="QA">QA</option>
                <option value="BA">BA</option>
                <option value="DevOps">DevOps</option>
                <option value="Project admin">Project admin</option>
                <option value="Viewer">Viewer</option>
              </select>
            </label>
            <div className="modal-actions">
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit">{language === "th" ? "ส่งคำเชิญ" : "Send invite"}</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
