import { useMemo, useState, type DragEvent, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Ellipsis,
  GitBranch,
  Grip,
  Lock,
  MessageSquare,
  Paperclip,
  Play,
  Plus,
  Rocket,
  Settings2,
  Sparkles,
  ThumbsUp,
  X,
} from "lucide-react";

import {
  people,
  peopleAvatars,
  pipelineColumns,
  statusClass,
  type Issue,
  type SprintItem,
} from "@/lib/workspace-data";
import type { DropPosition } from "@/lib/workspace-store";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

type DropTargetState = {
  id: string;
  position: DropPosition;
  container: string;
} | null;

function getDropPosition(event: DragEvent<HTMLElement>): DropPosition {
  const rect = event.currentTarget.getBoundingClientRect();
  return event.clientY < rect.top + rect.height / 2 ? "before" : "after";
}

function DropInsertionIndicator({ position }: { position: DropPosition }) {
  return (
    <div className={`drop-insertion-indicator is-${position}`} aria-hidden="true">
      <span className="drop-insertion-dot" />
      <span className="drop-insertion-line" />
      <span className="drop-insertion-badge">{position === "before" ? "↑ Drop above" : "↓ Drop below"}</span>
      <span className="drop-insertion-line" />
      <span className="drop-insertion-dot" />
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

export function PriorityLabel({ priority }: { priority: Issue["priority"] }) {
  const { t } = useI18n();
  return (
    <span className={`priority-label priority-${priority.toLowerCase()}`}>
      {priority === "High" || priority === "Highest" ? (
        <ArrowUp size={12} />
      ) : priority === "Low" || priority === "Lowest" ? (
        <ArrowDown size={12} />
      ) : (
        <ArrowRight size={12} />
      )}
      {t.board.priorities[priority] ?? priority}
    </span>
  );
}

export function BoardView({
  boardColumns,
  wipLimits,
  readOnly = false,
  visibleIssues,
  allIssues = visibleIssues,
  hasActiveFilters,
  boardLayout,
  compactView,
  selectMode,
  selectedIds,
  onToggleSelect,
  onClearSelection,
  onBulkMove,
  onOpenNewIssue,
  onOpenIssue,
  onVoteIssue,
  onMoveIssue,
  onQuickUpdateIssue,
  onBlockedMove,
  onCreateSubtask,
  onToggleSubtaskDone,
}: {
  boardColumns: string[];
  wipLimits?: Record<string, number> | undefined;
  readOnly?: boolean;
  visibleIssues: Issue[];
  allIssues?: Issue[];
  hasActiveFilters: boolean;
  boardLayout: "columns" | "list";
  compactView: boolean;
  selectMode: boolean;
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onClearSelection: () => void;
  onBulkMove: (status: string) => void;
  onOpenNewIssue: (defaultStatus?: string) => void;
  onOpenIssue: (id: string) => void;
  onVoteIssue: (id: string) => void;
  onMoveIssue: (
    draggedId: string,
    changes: Partial<Issue>,
    targetId?: string,
    noticeText?: string,
    position?: DropPosition,
  ) => void;
  onQuickUpdateIssue?: (id: string, changes: Partial<Issue>, noticeText?: string) => void;
  onBlockedMove?: () => void;
  onCreateSubtask?: (parentIssue: Issue, title: string) => Issue | null;
  onToggleSubtaskDone?: (subtask: Issue) => void;
}) {
  const { language, t } = useI18n();
  const [dragIssueId, setDragIssueId] = useState<string | null>(null);
  const [dropColumn, setDropColumn] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTargetState>(null);
  const [collapsedColumns, setCollapsedColumns] = useState<Record<string, boolean>>({});
  const [focusedColumn, setFocusedColumn] = useState<string | null>(null);

  const toggleCollapse = (column: string) => {
    setCollapsedColumns((current) => ({ ...current, [column]: !current[column] }));
  };

  const updateDropTarget = (id: string, position: DropPosition, container: string) => {
    setDropTarget((current) =>
      current?.id === id && current?.position === position && current?.container === container
        ? current
        : { id, position, container },
    );
  };

  const visibleColumns = focusedColumn ? boardColumns.filter((col) => col === focusedColumn) : boardColumns;

  return (
    <>
      {boardColumns.length > 4 && (
        <div className="column-jump-bar" role="navigation" aria-label="Jump to board column">
          <button
            type="button"
            className={`column-jump-pill ${!focusedColumn ? "is-active" : ""}`}
            onClick={() => setFocusedColumn(null)}
          >
            {language === "th" ? "ทุกคอลัมน์" : "All columns"} ({visibleIssues.length})
          </button>
          {boardColumns.map((col) => {
            const count = visibleIssues.filter((i) => i.status === col).length;
            const limit = wipLimits?.[col];
            const overWip = Boolean(limit && count > limit);
            return (
              <button
                key={col}
                type="button"
                className={`column-jump-pill ${focusedColumn === col ? "is-active" : ""} ${overWip ? "is-over-wip" : ""}`}
                onClick={() => setFocusedColumn((curr) => (curr === col ? null : col))}
              >
                <span className={`status-dot ${statusClass(col)}`} />
                <span>{t.board.columnTitles[col] ?? col}</span>
                <small>{limit ? `${count}/${limit}` : count}</small>
              </button>
            );
          })}
        </div>
      )}

      {selectMode && selectedIds.length > 0 && (
        <div className="bulk-select-bar">
          <span>
            {selectedIds.length} {language === "th" ? "รายการที่เลือก" : "selected"}
          </span>
          <div className="bulk-select-actions">
            {boardColumns.map((column) => (
              <Button key={column} size="sm" variant="outline" onClick={() => onBulkMove(column)}>
                {language === "th" ? `ย้ายไป ${t.board.columnTitles[column] ?? column}` : `Move to ${column}`}
              </Button>
            ))}
            <Button size="sm" variant="ghost" onClick={onClearSelection}>
              {language === "th" ? "ยกเลิก" : "Clear"}
            </Button>
          </div>
        </div>
      )}

      {boardLayout === "list" ? (
        <div className="subpage board-list-view">
          {visibleColumns.map((column) => {
            const columnIssues = visibleIssues.filter((issue) => issue.status === column);
            const wipLimit = wipLimits?.[column];
            const overWip = Boolean(wipLimit && columnIssues.length > wipLimit);
            return (
              <section
                key={column}
                className={`sprint-section ${dropColumn === column ? "is-drop-target" : ""}`}
                onDragOver={(event) => {
                  if (readOnly) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  if (dropColumn !== column) setDropColumn(column);
                  const targetEl = event.target as HTMLElement | null;
                  if (!targetEl?.closest(".issue-row")) {
                    const candidates = columnIssues.filter((item) => item.id !== dragIssueId);
                    const last = candidates.at(-1);
                    if (last) {
                      updateDropTarget(last.id, "after", column);
                    } else if (dropTarget) {
                      setDropTarget(null);
                    }
                  }
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setDropColumn((current) => (current === column ? null : current));
                    setDropTarget((current) => (current?.container === column ? null : current));
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  if (readOnly) {
                    onBlockedMove?.();
                    return;
                  }
                  const droppedId = event.dataTransfer.getData("text/plain") || dragIssueId;
                  const activeTarget = dropTarget?.container === column ? dropTarget : null;
                  setDropColumn(null);
                  setDropTarget(null);
                  setDragIssueId(null);
                  if (droppedId) {
                    onMoveIssue(
                      droppedId,
                      { status: column },
                      activeTarget?.id,
                      `Moved to ${column}`,
                      activeTarget?.position,
                    );
                  }
                }}
              >
                <div className="section-inline-title">
                  <div>
                    <span className={`status-dot ${statusClass(column)}`} />
                    <h3>{t.board.columnTitles[column] ?? column}</h3>
                    <span className={`soft-pill ${overWip ? "wip-over-pill" : ""}`}>
                      {wipLimit ? `${columnIssues.length}/${wipLimit} WIP` : columnIssues.length}
                    </span>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => onOpenNewIssue(column)}>
                    <Plus size={14} /> {t.board.addIssue}
                  </Button>
                </div>
                {columnIssues.map((issue) => (
                  <IssueRow
                    key={issue.id}
                    issue={issue}
                    readOnly={readOnly}
                    selectMode={selectMode}
                    selected={selectedIds.includes(issue.id)}
                    boardColumns={boardColumns}
                    onToggleSelect={() => onToggleSelect(issue.id)}
                    onQuickStatusChange={(nextStatus) =>
                      onQuickUpdateIssue?.(issue.id, { status: nextStatus }, `Moved ${issue.key} to ${nextStatus}`)
                    }
                    isDragging={dragIssueId === issue.id}
                    dropPosition={dropTarget?.container === column && dropTarget.id === issue.id ? dropTarget.position : null}
                    onDragStart={(event) => {
                      if (readOnly) {
                        event.preventDefault();
                        onBlockedMove?.();
                        return;
                      }
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", issue.id);
                      setDragIssueId(issue.id);
                    }}
                    onDragEnd={() => {
                      setDragIssueId(null);
                      setDropColumn(null);
                      setDropTarget(null);
                    }}
                    onDragOver={(event) => {
                      if (readOnly) return;
                      event.preventDefault();
                      event.stopPropagation();
                      event.dataTransfer.dropEffect = "move";
                      if (dropColumn !== column) setDropColumn(column);
                      if (dragIssueId === issue.id) {
                        if (dropTarget) setDropTarget(null);
                        return;
                      }
                      updateDropTarget(issue.id, getDropPosition(event), column);
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      if (readOnly) {
                        onBlockedMove?.();
                        return;
                      }
                      const droppedId = event.dataTransfer.getData("text/plain") || dragIssueId;
                      const position = getDropPosition(event);
                      setDropColumn(null);
                      setDropTarget(null);
                      setDragIssueId(null);
                      if (droppedId) onMoveIssue(droppedId, { status: column }, issue.id, `Moved to ${column}`, position);
                    }}
                    onOpen={() => onOpenIssue(issue.id)}
                  />
                ))}
                {columnIssues.length === 0 && <div className="empty-column">Empty</div>}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="board-scroll">
          <div
            className="board-columns"
            style={{
              gridTemplateColumns:
                visibleColumns.length === 1
                  ? "minmax(280px, 520px)"
                  : `repeat(${visibleColumns.length}, minmax(220px, 1fr))`,
              minWidth: visibleColumns.length === 1 ? "auto" : undefined,
            }}
          >
            {visibleColumns.map((column) => {
              const columnIssues = visibleIssues.filter((issue) => issue.status === column);
              const topLevelColumnIssues = columnIssues.filter((issue) => issue.type !== "Subtask" || !issue.parent);
              const collapsed = Boolean(collapsedColumns[column]);
              const wipLimit = wipLimits?.[column];
              const overWip = Boolean(wipLimit && columnIssues.length > wipLimit);
              return (
                <div
                  className={`board-column board-col-${statusClass(column)} ${compactView ? "is-compact" : ""} ${dropColumn === column ? "is-drop-target" : ""} ${overWip ? "is-over-wip" : ""}`}
                  key={column}
                  onDragOver={(event) => {
                    if (readOnly) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                    if (dropColumn !== column) setDropColumn(column);
                    const targetEl = event.target as HTMLElement | null;
                    if (!targetEl?.closest(".issue-card")) {
                      const candidates = topLevelColumnIssues.filter((item) => item.id !== dragIssueId);
                      const last = candidates.at(-1);
                      if (last) {
                        updateDropTarget(last.id, "after", column);
                      } else if (dropTarget) {
                        setDropTarget(null);
                      }
                    }
                  }}
                  onDragLeave={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                      setDropColumn((current) => (current === column ? null : current));
                      setDropTarget((current) => (current?.container === column ? null : current));
                    }
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (readOnly) {
                      onBlockedMove?.();
                      return;
                    }
                    const droppedId = event.dataTransfer.getData("text/plain") || dragIssueId;
                    const activeTarget = dropTarget?.container === column ? dropTarget : null;
                    setDropColumn(null);
                    setDropTarget(null);
                    setDragIssueId(null);
                    if (droppedId) {
                      onMoveIssue(
                        droppedId,
                        { status: column },
                        activeTarget?.id,
                        `Moved to ${column}`,
                        activeTarget?.position,
                      );
                    }
                  }}
                >
                  <div className="column-heading">
                    <button
                      type="button"
                      className="column-collapse"
                      title={collapsed ? `Expand ${column}` : `Collapse ${column}`}
                      onClick={() => toggleCollapse(column)}
                    >
                      {collapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                    </button>
                    <span className={`status-dot ${statusClass(column)}`} />
                    <h3>{t.board.columnTitles[column] ?? column}</h3>
                    <span
                      className={`column-count ${overWip ? "is-over-wip" : ""}`}
                      title={wipLimit ? `WIP limit: ${wipLimit}` : undefined}
                    >
                      {wipLimit ? `${columnIssues.length}/${wipLimit}` : columnIssues.length}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="column-add"
                      title={`Create an issue in ${column}`}
                      onClick={() => onOpenNewIssue(column)}
                    >
                      <Plus size={15} />
                    </Button>
                  </div>
                  {overWip && (
                    <div className="wip-warning-bar">
                      {language === "th"
                        ? `เกิน WIP limit (${columnIssues.length}/${wipLimit})`
                        : `Over WIP limit (${columnIssues.length}/${wipLimit})`}
                    </div>
                  )}
                  {!collapsed && (
                    <div className="issue-list">
                      {topLevelColumnIssues.map((issue) => (
                        <IssueCard
                          key={issue.id}
                          issue={issue}
                          readOnly={readOnly}
                          boardColumns={boardColumns}
                          subtasks={allIssues.filter((sub) => sub.parent === issue.key)}
                          compact={compactView}
                          selectMode={selectMode}
                          selected={selectedIds.includes(issue.id)}
                          isDragging={dragIssueId === issue.id}
                          dropPosition={
                            dropTarget?.container === column && dropTarget.id === issue.id ? dropTarget.position : null
                          }
                          onToggleSelect={() => onToggleSelect(issue.id)}
                          onQuickStatusChange={(nextStatus) => {
                            if (readOnly) {
                              onBlockedMove?.();
                              return;
                            }
                            onQuickUpdateIssue?.(issue.id, { status: nextStatus }, `Moved ${issue.key} to ${nextStatus}`);
                          }}
                          onDragStart={(event) => {
                            if (readOnly) {
                              event.preventDefault();
                              onBlockedMove?.();
                              return;
                            }
                            event.dataTransfer.effectAllowed = "move";
                            event.dataTransfer.setData("text/plain", issue.id);
                            setDragIssueId(issue.id);
                          }}
                          onDragEnd={() => {
                            setDragIssueId(null);
                            setDropColumn(null);
                            setDropTarget(null);
                          }}
                          onDragOver={(event) => {
                            if (readOnly) return;
                            event.preventDefault();
                            event.stopPropagation();
                            event.dataTransfer.dropEffect = "move";
                            if (dropColumn !== column) setDropColumn(column);
                            if (dragIssueId === issue.id) {
                              if (dropTarget) setDropTarget(null);
                              return;
                            }
                            updateDropTarget(issue.id, getDropPosition(event), column);
                          }}
                          onDrop={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            if (readOnly) {
                              onBlockedMove?.();
                              return;
                            }
                            const droppedId = event.dataTransfer.getData("text/plain") || dragIssueId;
                            const position = getDropPosition(event);
                            setDropColumn(null);
                            setDropTarget(null);
                            setDragIssueId(null);
                            if (droppedId) onMoveIssue(droppedId, { status: column }, issue.id, `Moved to ${column}`, position);
                          }}
                          onOpen={() => onOpenIssue(issue.id)}
                          onOpenSubtask={(subId) => onOpenIssue(subId)}
                          onCreateSubtask={(title) => onCreateSubtask?.(issue, title)}
                          onToggleSubtaskDone={(sub) => onToggleSubtaskDone?.(sub)}
                          onVote={() => onVoteIssue(issue.id)}
                        />
                      ))}
                      {columnIssues.length === 0 && (
                        <div className="empty-column empty-column-box">
                          {hasActiveFilters ? "No matching issues" : "Empty"}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}

function IssueCard({
  issue,
  readOnly = false,
  boardColumns = [],
  subtasks = [],
  compact = false,
  selectMode = false,
  selected = false,
  isDragging = false,
  dropPosition = null,
  onToggleSelect,
  onQuickStatusChange,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
  onOpen,
  onOpenSubtask,
  onCreateSubtask,
  onToggleSubtaskDone,
  onVote,
}: {
  issue: Issue;
  readOnly?: boolean;
  boardColumns?: string[];
  subtasks?: Issue[];
  compact?: boolean;
  selectMode?: boolean;
  selected?: boolean;
  isDragging?: boolean;
  dropPosition?: DropPosition | null;
  onToggleSelect?: () => void;
  onQuickStatusChange?: (nextStatus: string) => void;
  onDragStart?: (event: DragEvent<HTMLElement>) => void;
  onDragEnd?: () => void;
  onDragOver?: (event: DragEvent<HTMLElement>) => void;
  onDrop?: (event: DragEvent<HTMLElement>) => void;
  onOpen: () => void;
  onOpenSubtask?: (subtaskId: string) => void;
  onCreateSubtask?: (title: string) => void;
  onToggleSubtaskDone?: (subtask: Issue) => void;
  onVote: () => void;
}) {
  const [subtasksExpanded, setSubtasksExpanded] = useState(false);
  const [quickSubtaskOpen, setQuickSubtaskOpen] = useState(false);
  const [quickSubtaskTitle, setQuickSubtaskTitle] = useState("");
  const doneCount = subtasks.filter((s) => s.status === "Done").length;

  return (
    <article
      className={`issue-card ${compact ? "is-compact" : ""} ${selected ? "is-selected" : ""} ${isDragging ? "is-dragging" : ""} ${dropPosition ? `is-drop-${dropPosition}` : ""} ${readOnly ? "is-locked" : ""}`}
      draggable={!readOnly}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      {dropPosition && <DropInsertionIndicator position={dropPosition} />}
      <div className="issue-card-top">
        {selectMode && (
          <button
            type="button"
            className={`card-checkbox ${selected ? "is-checked" : ""}`}
            aria-label={`Select ${issue.key}`}
            onClick={onToggleSelect}
          >
            {selected && <Check size={11} />}
          </button>
        )}
        <button className="issue-key" onClick={onOpen}>
          {issue.key}
        </button>
        <span className={`type-icon type-${issue.type.toLowerCase()}`} title={issue.type}>
          {issue.type === "Bug" ? "◆" : issue.type === "Feature" ? "✦" : issue.type === "Epic" ? "⚡" : issue.type === "Subtask" ? "↳" : "≡"}
        </span>
        <PriorityLabel priority={issue.priority} />
        {readOnly && (
          <span className="card-lock-icon" title="Sprint not started (read-only)">
            <Lock size={12} />
          </span>
        )}
        <Button variant="ghost" size="icon" className="issue-more" title="Issue actions" onClick={onOpen}>
          <Ellipsis size={17} />
        </Button>
      </div>
      <button className="issue-title" onClick={onOpen}>
        {issue.title}
      </button>
      {!compact && (
        <div className="issue-tags">
          {issue.tags.slice(0, 2).map((tag) => (
            <span className="issue-tag" key={tag}>
              {tag}
            </span>
          ))}
          {issue.points && <span className="issue-tag issue-pts-tag">{issue.points} pts</span>}
          {subtasks.length > 0 && (
            <button
              type="button"
              className={`cu-card-subtask-pill ${subtasksExpanded ? "is-expanded" : ""}`}
              title="Toggle subtasks"
              onClick={() => setSubtasksExpanded((v) => !v)}
            >
              <span>↳</span>
              <span>
                {doneCount}/{subtasks.length}
              </span>
              {subtasksExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            </button>
          )}
        </div>
      )}

      {!compact && (subtasksExpanded || quickSubtaskOpen) && (
        <div className="cu-card-subtasks-box">
          {subtasks.map((sub) => {
            const isDone = sub.status === "Done";
            return (
              <div key={sub.id} className={`cu-card-subtask-item ${isDone ? "is-done" : ""}`}>
                <button
                  type="button"
                  className={`cu-subtask-check ${isDone ? "is-checked" : ""}`}
                  title={isDone ? "Mark as To Do" : "Mark as Done"}
                  onClick={() => onToggleSubtaskDone?.(sub)}
                >
                  {isDone && <Check size={10} />}
                </button>
                <button
                  type="button"
                  className="cu-card-subtask-link"
                  onClick={() => onOpenSubtask?.(sub.id)}
                  title={`Open ${sub.key}: ${sub.title}`}
                >
                  <code>{sub.key}</code>
                  <span>{sub.title}</span>
                </button>
              </div>
            );
          })}

          {quickSubtaskOpen ? (
            <div className="cu-card-subtask-form">
              <input
                type="text"
                className="cp-input cu-card-subtask-input"
                autoFocus
                placeholder="Subtask name... (Enter)"
                value={quickSubtaskTitle}
                onChange={(e) => setQuickSubtaskTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && quickSubtaskTitle.trim()) {
                    e.preventDefault();
                    onCreateSubtask?.(quickSubtaskTitle.trim());
                    setQuickSubtaskTitle("");
                    setSubtasksExpanded(true);
                  } else if (e.key === "Escape") {
                    setQuickSubtaskOpen(false);
                    setQuickSubtaskTitle("");
                  }
                }}
              />
            </div>
          ) : (
            <button
              type="button"
              className="cu-card-add-sub-inline"
              onClick={() => setQuickSubtaskOpen(true)}
            >
              <Plus size={12} /> Add subtask
            </button>
          )}
        </div>
      )}

      <div className="issue-card-footer">
        <div className="issue-metrics">
          <span title="Comments">
            <MessageSquare size={14} />
            {issue.comments}
          </span>
          {issue.attachments > 0 && (
            <span title="Attachments">
              <Paperclip size={14} />
              {issue.attachments}
            </span>
          )}
          <button onClick={onVote} title="Vote for this issue">
            <ThumbsUp size={13} />
            {issue.votes}
          </button>
          <button
            type="button"
            onClick={() => {
              setSubtasksExpanded(true);
              setQuickSubtaskOpen(true);
            }}
            title="Add subtask"
          >
            <Plus size={12} /> Subtask
          </button>
        </div>
        <div className="assignee-group">
          {!readOnly && boardColumns.length > 0 && onQuickStatusChange && (
            <select
              className="card-quick-status"
              aria-label={`Quick move ${issue.key}`}
              title="Quick change status"
              value={issue.status}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => {
                e.stopPropagation();
                onQuickStatusChange(e.target.value);
              }}
            >
              {boardColumns.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          )}
          {issue.ai && (
            <span className="ai-chip" title={`Last updated via ${issue.ai}`}>
              <Sparkles size={10} />
            </span>
          )}
          <span className={`avatar ${issue.color}`} title={`${issue.assignee}${issue.ai ? ` · via ${issue.ai}` : ""}`}>
            {issue.initials}
          </span>
        </div>
      </div>
    </article>
  );
}

export function SprintView({
  projectKey,
  sprints,
  issues,
  onOpen,
  onCreate,
  onOpenSprintsModal,
  onStartSprint,
  onCompleteSprint,
  onMoveIssue,
}: {
  projectKey: string;
  sprints: SprintItem[];
  issues: Issue[];
  onOpen: (id: string) => void;
  onCreate: () => void;
  onOpenSprintsModal: () => void;
  onStartSprint: (sprint: SprintItem) => void;
  onCompleteSprint: (sprint: SprintItem) => void;
  onMoveIssue: (
    draggedId: string,
    changes: Partial<Issue>,
    targetId?: string,
    noticeText?: string,
    position?: DropPosition,
  ) => void;
}) {
  const { language } = useI18n();
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropSection, setDropSection] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTargetState>(null);

  const visibleSprints = sprints.filter((s) => s.status !== "closed");
  const sprintNames = new Set(visibleSprints.map((s) => s.name));
  const backlog = issues.filter((issue) => !issue.sprint || !sprintNames.has(issue.sprint));

  const updateDropTarget = (id: string, position: DropPosition, container: string) => {
    setDropTarget((current) =>
      current?.id === id && current?.position === position && current?.container === container
        ? current
        : { id, position, container },
    );
  };

  return (
    <div className="subpage">
      <SectionHeading
        eyebrow={`SPRINT PLANNING · ${projectKey}`}
        title={language === "th" ? "แบ็กล็อก & สปรินต์" : "Backlog & sprints"}
        description={
          language === "th"
            ? "จัดลำดับงานและวางแผนสปรินต์ ลากงานระหว่างสปรินต์กับแบ็กล็อกได้ทันที"
            : "Shape the work ahead, one focused sprint at a time. Drag issues between sprints and backlog."
        }
        action={
          <div style={{ display: "flex", gap: "8px" }}>
            <Button size="sm" variant="outline" onClick={onOpenSprintsModal}>
              <Settings2 size={14} /> {language === "th" ? "จัดการสปรินต์" : "Manage sprints"}
            </Button>
            <Button size="sm" onClick={onCreate}>
              <Plus size={15} /> {language === "th" ? "สร้างงาน" : "Create issue"}
            </Button>
          </div>
        }
      />

      {visibleSprints.length === 0 ? (
        <section className="sprint-section">
          <div className="section-inline-title">
            <div>
              <span className="sprint-status-dot" />
              <h3>{language === "th" ? "ยังไม่มีสปรินต์ที่เปิดอยู่" : "No active or planned sprints"}</h3>
            </div>
            <Button size="sm" onClick={onOpenSprintsModal}>
              <Plus size={14} /> {language === "th" ? "สร้างสปรินต์" : "Create sprint"}
            </Button>
          </div>
          <p className="table-caption">
            {language === "th"
              ? "สร้างสปรินต์เพื่อเริ่มวางแผนงานจากแบ็กล็อก"
              : "Create a sprint to start moving backlog items into a timeboxed cycle."}
          </p>
        </section>
      ) : (
        visibleSprints.map((sprint) => {
          const sprintIssues = issues.filter((issue) => issue.sprint === sprint.name);
          const totalPts = sprintIssues.reduce((sum, i) => sum + (Number(i.points) || 0), 0);
          const containerId = `sprint:${sprint.id}`;
          return (
            <section
              key={sprint.id}
              className={`sprint-section ${dropSection === containerId ? "is-drop-target" : ""}`}
              onDragOver={(event) => {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                if (dropSection !== containerId) setDropSection(containerId);
                const targetEl = event.target as HTMLElement | null;
                if (!targetEl?.closest(".issue-row")) {
                  const candidates = sprintIssues.filter((item) => item.id !== dragId);
                  const last = candidates.at(-1);
                  if (last) {
                    updateDropTarget(last.id, "after", containerId);
                  } else if (dropTarget) {
                    setDropTarget(null);
                  }
                }
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setDropSection((current) => (current === containerId ? null : current));
                  setDropTarget((current) => (current?.container === containerId ? null : current));
                }
              }}
              onDrop={(event) => {
                event.preventDefault();
                const droppedId = event.dataTransfer.getData("text/plain") || dragId;
                const activeTarget = dropTarget?.container === containerId ? dropTarget : null;
                setDropSection(null);
                setDropTarget(null);
                setDragId(null);
                if (droppedId) {
                  onMoveIssue(
                    droppedId,
                    { sprint: sprint.name },
                    activeTarget?.id,
                    `Moved to ${sprint.name}`,
                    activeTarget?.position,
                  );
                }
              }}
            >
              <div className="section-inline-title">
                <div>
                  <span className={`sprint-status-dot ${sprint.status === "active" ? "is-active" : ""}`} />
                  <h3>
                    {sprint.code} · {sprint.name}
                  </h3>
                  <span className={`sprint-status-pill status-${sprint.status}`}>
                    <i /> {sprint.status === "active" ? "Active" : "Planned"}
                  </span>
                  <span className="soft-pill">
                    {sprintIssues.length} issues · {totalPts} pts
                  </span>
                </div>
                {sprint.status === "active" ? (
                  <Button size="sm" variant="outline" onClick={() => onCompleteSprint(sprint)}>
                    <Check size={14} /> Complete sprint
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => onStartSprint(sprint)}>
                    <Play size={14} /> Start sprint
                  </Button>
                )}
              </div>
              <div className="sprint-dates">
                <CalendarDays size={14} /> {sprint.start} → {sprint.end}
                {sprint.goal ? (
                  <>
                    <span>·</span> {sprint.goal}
                  </>
                ) : null}
              </div>
              {sprintIssues.map((issue) => (
                <IssueRow
                  key={issue.id}
                  issue={issue}
                  isDragging={dragId === issue.id}
                  dropPosition={dropTarget?.container === containerId && dropTarget.id === issue.id ? dropTarget.position : null}
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", issue.id);
                    setDragId(issue.id);
                  }}
                  onDragEnd={() => {
                    setDragId(null);
                    setDropSection(null);
                    setDropTarget(null);
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    event.dataTransfer.dropEffect = "move";
                    if (dropSection !== containerId) setDropSection(containerId);
                    if (dragId === issue.id) {
                      if (dropTarget) setDropTarget(null);
                      return;
                    }
                    updateDropTarget(issue.id, getDropPosition(event), containerId);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    const droppedId = event.dataTransfer.getData("text/plain") || dragId;
                    const position = getDropPosition(event);
                    setDropSection(null);
                    setDropTarget(null);
                    setDragId(null);
                    if (droppedId) {
                      onMoveIssue(droppedId, { sprint: sprint.name }, issue.id, `Moved to ${sprint.name}`, position);
                    }
                  }}
                  onOpen={() => onOpen(issue.id)}
                />
              ))}
              {sprintIssues.length === 0 && (
                <div className="empty-column">Drag issues here to add to {sprint.name}</div>
              )}
            </section>
          );
        })
      )}

      <section
        className={`backlog-section ${dropSection === "backlog" ? "is-drop-target" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          if (dropSection !== "backlog") setDropSection("backlog");
          const targetEl = event.target as HTMLElement | null;
          if (!targetEl?.closest(".issue-row")) {
            const candidates = backlog.filter((item) => item.id !== dragId);
            const last = candidates.at(-1);
            if (last) {
              updateDropTarget(last.id, "after", "backlog");
            } else if (dropTarget) {
              setDropTarget(null);
            }
          }
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setDropSection((current) => (current === "backlog" ? null : current));
            setDropTarget((current) => (current?.container === "backlog" ? null : current));
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          const droppedId = event.dataTransfer.getData("text/plain") || dragId;
          const activeTarget = dropTarget?.container === "backlog" ? dropTarget : null;
          setDropSection(null);
          setDropTarget(null);
          setDragId(null);
          if (droppedId) {
            onMoveIssue(
              droppedId,
              { sprint: "" },
              activeTarget?.id,
              "Moved to backlog",
              activeTarget?.position,
            );
          }
        }}
      >
        <div className="section-inline-title">
          <div>
            <h3>Product backlog</h3>
            <span className="soft-pill">{backlog.length} issues</span>
          </div>
          <Button size="sm" variant="outline" onClick={onCreate}>
            <Plus size={15} /> Add to backlog
          </Button>
        </div>
        <p className="table-caption">Prioritized work not yet assigned to a sprint</p>
        {backlog.map((issue) => (
          <IssueRow
            key={issue.id}
            issue={issue}
            isDragging={dragId === issue.id}
            dropPosition={dropTarget?.container === "backlog" && dropTarget.id === issue.id ? dropTarget.position : null}
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", issue.id);
              setDragId(issue.id);
            }}
            onDragEnd={() => {
              setDragId(null);
              setDropSection(null);
              setDropTarget(null);
            }}
            onDragOver={(event) => {
              event.preventDefault();
              event.stopPropagation();
              event.dataTransfer.dropEffect = "move";
              if (dropSection !== "backlog") setDropSection("backlog");
              if (dragId === issue.id) {
                if (dropTarget) setDropTarget(null);
                return;
              }
              updateDropTarget(issue.id, getDropPosition(event), "backlog");
            }}
            onDrop={(event) => {
              event.preventDefault();
              event.stopPropagation();
              const droppedId = event.dataTransfer.getData("text/plain") || dragId;
              const position = getDropPosition(event);
              setDropSection(null);
              setDropTarget(null);
              setDragId(null);
              if (droppedId) onMoveIssue(droppedId, { sprint: "" }, issue.id, "Moved to backlog", position);
            }}
            onOpen={() => onOpen(issue.id)}
          />
        ))}
        {backlog.length === 0 && <div className="empty-column">Drag issues here to move to backlog</div>}
      </section>
    </div>
  );
}

function IssueRow({
  issue,
  readOnly = false,
  selectMode = false,
  selected = false,
  boardColumns = [],
  onToggleSelect,
  onQuickStatusChange,
  isDragging = false,
  dropPosition = null,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
  onOpen,
}: {
  issue: Issue;
  readOnly?: boolean;
  selectMode?: boolean;
  selected?: boolean;
  boardColumns?: string[];
  onToggleSelect?: () => void;
  onQuickStatusChange?: (nextStatus: string) => void;
  isDragging?: boolean;
  dropPosition?: DropPosition | null;
  onDragStart?: (event: DragEvent<HTMLDivElement>) => void;
  onDragEnd?: () => void;
  onDragOver?: (event: DragEvent<HTMLDivElement>) => void;
  onDrop?: (event: DragEvent<HTMLDivElement>) => void;
  onOpen: () => void;
}) {
  return (
    <div
      className={`issue-row ${isDragging ? "is-dragging" : ""} ${dropPosition ? `is-drop-${dropPosition}` : ""} ${selected ? "is-selected" : ""}`}
      draggable={!readOnly}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDrop={onDrop}
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
    >
      {dropPosition && <DropInsertionIndicator position={dropPosition} />}
      {selectMode && (
        <button
          type="button"
          className={`card-checkbox ${selected ? "is-checked" : ""}`}
          aria-label={`Select ${issue.key}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect?.();
          }}
        >
          {selected && <Check size={11} />}
        </button>
      )}
      <Grip size={15} className="row-grip" />
      <span className="issue-key">{issue.key}</span>
      <span className={`type-icon type-${issue.type.toLowerCase()}`}>
        {issue.type === "Bug" ? "◆" : issue.type === "Feature" ? "✦" : issue.type === "Epic" ? "⚡" : "≡"}
      </span>
      <span className="row-title">{issue.title}</span>
      <PriorityLabel priority={issue.priority} />
      {boardColumns.length > 0 && onQuickStatusChange && !readOnly && (
        <select
          className="card-quick-status"
          aria-label={`Change status for ${issue.key}`}
          value={issue.status}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            e.stopPropagation();
            onQuickStatusChange(e.target.value);
          }}
        >
          {boardColumns.map((col) => (
            <option key={col} value={col}>
              {col}
            </option>
          ))}
        </select>
      )}
      <span className={`avatar row-avatar ${issue.color}`}>{issue.initials}</span>
      <span className="row-votes">
        <ThumbsUp size={13} />
        {issue.votes}
      </span>
    </div>
  );
}

export function PipelineView({
  issues,
  onOpen,
  onPromote,
  onDemote,
  onMoveStage,
  onReleaseNotice,
}: {
  issues: Issue[];
  onOpen: (id: string) => void;
  onPromote: (issue: Issue) => void;
  onDemote?: (issue: Issue) => void;
  onMoveStage: (draggedId: string, stage: string, targetId?: string, position?: DropPosition) => void;
  onReleaseNotice?: (msg: string) => void;
}) {
  const { language } = useI18n();
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropStage, setDropStage] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTargetState>(null);
  const [releaseFilter, setReleaseFilter] = useState<string>("All");
  const [releaseModalOpen, setReleaseModalOpen] = useState(false);

  const releases = useMemo(() => {
    const set = new Set<string>();
    issues.forEach((i) => {
      if (i.release) set.add(i.release);
    });
    return ["All", ...Array.from(set).sort().reverse()];
  }, [issues]);

  const activeReleaseTag = releaseFilter === "All" ? releases[1] ?? "v1.4.0" : releaseFilter;
  const filteredIssues = releaseFilter === "All" ? issues : issues.filter((i) => i.release === releaseFilter);
  const activeReleaseIssues = issues.filter((i) => i.release === activeReleaseTag);
  const releasedCount = activeReleaseIssues.filter((i) => i.env === "Production (Released)").length;

  const updateDropTarget = (id: string, position: DropPosition, container: string) => {
    setDropTarget((current) =>
      current?.id === id && current?.position === position && current?.container === container
        ? current
        : { id, position, container },
    );
  };

  return (
    <div className="subpage">
      <SectionHeading
        eyebrow="RELEASE MANAGEMENT"
        title={language === "th" ? "ไปป์ไลน์ส่งมอบงาน" : "Delivery pipeline"}
        description={
          language === "th"
            ? "ติดตามงานตั้งแต่พัฒนา ทดสอบ QA/UAT จนถึงการปล่อยขึ้น Production"
            : "See what’s moving through development, QA, and production."
        }
        action={
          <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <select
              className="cp-input"
              style={{ height: "32px", fontSize: "12px", width: "130px" }}
              aria-label="Filter by release version"
              value={releaseFilter}
              onChange={(e) => setReleaseFilter(e.target.value)}
            >
              {releases.map((rel) => (
                <option key={rel} value={rel}>
                  {rel === "All" ? "All releases" : rel}
                </option>
              ))}
            </select>
            <Button variant="outline" size="sm" onClick={() => setReleaseModalOpen(true)}>
              <GitBranch size={15} /> Release {activeReleaseTag}
            </Button>
          </div>
        }
      />
      <div className="pipeline-legend">
        <span>
          <span className="status-dot dot-blue" /> Development
        </span>
        <ArrowRight size={14} />
        <span>
          <span className="status-dot dot-amber" /> Staging / QA
        </span>
        <ArrowRight size={14} />
        <span>
          <span className="status-dot dot-violet" /> Testing (UAT)
        </span>
        <ArrowRight size={14} />
        <span>
          <span className="status-dot dot-green" /> Production
        </span>
      </div>
      <div className="pipeline-board">
        {pipelineColumns.map((stage) => {
          const items = filteredIssues.filter((issue) => issue.env === stage);
          return (
            <div
              key={stage}
              className={`pipeline-stage ${dropStage === stage ? "is-drop-target" : ""}`}
              onDragOver={(event) => {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                if (dropStage !== stage) setDropStage(stage);
                const targetEl = event.target as HTMLElement | null;
                if (!targetEl?.closest(".pipeline-card")) {
                  const candidates = items.filter((item) => item.id !== dragId);
                  const last = candidates.at(-1);
                  if (last) {
                    updateDropTarget(last.id, "after", stage);
                  } else if (dropTarget) {
                    setDropTarget(null);
                  }
                }
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setDropStage((current) => (current === stage ? null : current));
                  setDropTarget((current) => (current?.container === stage ? null : current));
                }
              }}
              onDrop={(event) => {
                event.preventDefault();
                const droppedId = event.dataTransfer.getData("text/plain") || dragId;
                const activeTarget = dropTarget?.container === stage ? dropTarget : null;
                setDropStage(null);
                setDropTarget(null);
                setDragId(null);
                if (droppedId) onMoveStage(droppedId, stage, activeTarget?.id, activeTarget?.position);
              }}
            >
              <div className="pipeline-stage-heading">
                <span className={`status-dot ${statusClass(stage)}`} />
                <h3>{stage}</h3>
                <span className="column-count">{items.length}</span>
              </div>
              {items.map((issue) => {
                const cardDropPosition =
                  dropTarget?.container === stage && dropTarget.id === issue.id ? dropTarget.position : null;
                return (
                  <article
                    className={`pipeline-card ${dragId === issue.id ? "is-dragging" : ""} ${cardDropPosition ? `is-drop-${cardDropPosition}` : ""}`}
                    key={issue.id}
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", issue.id);
                      setDragId(issue.id);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setDropStage(null);
                      setDropTarget(null);
                    }}
                    onDragOver={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      event.dataTransfer.dropEffect = "move";
                      if (dropStage !== stage) setDropStage(stage);
                      if (dragId === issue.id) {
                        if (dropTarget) setDropTarget(null);
                        return;
                      }
                      updateDropTarget(issue.id, getDropPosition(event), stage);
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      const droppedId = event.dataTransfer.getData("text/plain") || dragId;
                      const position = getDropPosition(event);
                      setDropStage(null);
                      setDropTarget(null);
                      setDragId(null);
                      if (droppedId) onMoveStage(droppedId, stage, issue.id, position);
                    }}
                  >
                    {cardDropPosition && <DropInsertionIndicator position={cardDropPosition} />}
                    <button className="issue-key" onClick={() => onOpen(issue.id)}>
                      {issue.key}
                    </button>
                    <span className="release-badge">{issue.release}</span>
                    <button className="pipeline-title" onClick={() => onOpen(issue.id)}>
                      {issue.title}
                    </button>
                    <div className="git-status">
                      <GitBranch size={13} />{" "}
                      {stage === "Production (Released)" ? "Deployed" : stage === "Development" ? "Branch active" : "PR merged"}
                    </div>
                    <div className="pipeline-card-footer">
                      <span className={`avatar ${issue.color}`}>{issue.initials}</span>
                      <div style={{ display: "flex", gap: "6px" }}>
                        {stage !== "Development" && onDemote && (
                          <Button
                            size="sm"
                            variant="ghost"
                            title="Move back to previous stage"
                            onClick={() => onDemote(issue)}
                          >
                            <ArrowLeft size={13} />
                          </Button>
                        )}
                        {stage !== "Production (Released)" && (
                          <Button size="sm" variant="outline" onClick={() => onPromote(issue)}>
                            Promote <ArrowRight size={13} />
                          </Button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
              {items.length === 0 && <div className="pipeline-empty">No releases here</div>}
            </div>
          );
        })}
      </div>

      {releaseModalOpen && (
        <div
          className="modal-scrim"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setReleaseModalOpen(false);
          }}
        >
          <div className="create-project-modal sprints-modal" role="dialog" aria-modal="true" aria-label="Release summary">
            <div className="create-project-head">
              <div>
                <span className="eyebrow">RELEASE NOTES · {activeReleaseTag}</span>
                <h2>Release {activeReleaseTag}</h2>
              </div>
              <Button type="button" variant="ghost" size="icon" onClick={() => setReleaseModalOpen(false)}>
                <X size={18} />
              </Button>
            </div>
            <div className="start-sprint-summary">
              <div className="start-sprint-stats">
                <div>
                  <strong>{activeReleaseIssues.length}</strong>
                  <small>total issues</small>
                </div>
                <div>
                  <strong>{releasedCount}</strong>
                  <small>in production</small>
                </div>
                <div>
                  <strong>
                    {activeReleaseIssues.length > 0
                      ? `${Math.round((releasedCount / activeReleaseIssues.length) * 100)}%`
                      : "0%"}
                  </strong>
                  <small>readiness</small>
                </div>
              </div>
            </div>
            <div className="drawer-linked-list">
              {activeReleaseIssues.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="drawer-linked-row"
                  onClick={() => {
                    setReleaseModalOpen(false);
                    onOpen(item.id);
                  }}
                >
                  <code>{item.key}</code>
                  <span>{item.title}</span>
                  <small>{item.env}</small>
                </button>
              ))}
              {activeReleaseIssues.length === 0 && (
                <div className="sprints-empty-box">No issues tagged with {activeReleaseTag}</div>
              )}
            </div>
            <div className="sprints-form-actions">
              <Button type="button" variant="outline" onClick={() => setReleaseModalOpen(false)}>
                Close
              </Button>
              <Button
                type="button"
                className="create-button"
                onClick={() => {
                  onReleaseNotice?.(`Published release notes for ${activeReleaseTag}`);
                  setReleaseModalOpen(false);
                }}
              >
                <Rocket size={14} /> Tag & publish {activeReleaseTag}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
