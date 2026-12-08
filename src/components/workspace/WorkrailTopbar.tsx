import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowLeft,
  Bell,
  Bot,
  CheckCheck,
  ChevronDown,
  CircleHelp,
  Compass,
  FileCode2,
  House,
  Keyboard,
  ListTodo,
  LogOut,
  Moon,
  Search,
  Sparkles,
  SquareKanban,
  Sun,
  Users,
  WalletCards,
  X,
} from "lucide-react";

import type { Project } from "@/lib/project-dashboard";
import type { NotificationItem, WorkspaceView } from "@/lib/workspace-data";
import { useWorkspaceStore } from "@/lib/workspace-store";

export function WorkrailMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <rect x="1.5" y="2" width="3.5" height="12" fill="currentColor" />
      <rect x="7.25" y="2" width="3.5" height="12" fill="currentColor" />
      <rect x="13" y="6" width="3.5" height="10" fill="currentColor" />
    </svg>
  );
}

export function ProjectKeyBadge({ project, small = false }: { project: Project; small?: boolean }) {
  return (
    <span className={`home-key home-key-${project.color} ${small ? "home-key-sm" : ""}`}>
      {project.key.slice(0, 3)}
    </span>
  );
}

const menuItems: { label: string; icon: ReactNode; target: WorkspaceView | "Projects" | "My work" }[] = [
  { label: "Projects", icon: <SquareKanban size={15} />, target: "Projects" },
  { label: "My work", icon: <ListTodo size={15} />, target: "My work" },
  { label: "Sales & billing", icon: <WalletCards size={15} />, target: "Sales & Billing" },
  { label: "Manager insights", icon: <Activity size={15} />, target: "Manager Insights" },
  { label: "Project docs & brief", icon: <FileCode2 size={15} />, target: "Project Brief" },
  { label: "Agent & MCP access", icon: <Bot size={15} />, target: "MCP & AI Integration" },
  { label: "Users & members", icon: <Users size={15} />, target: "Team & Seat-Day Billing" },
];

function getLocalizedMenuLabel(label: string, lang: "en" | "th"): string {
  if (lang !== "th") return label;
  switch (label) {
    case "Projects":
      return "โปรเจกต์";
    case "My work":
      return "งานของฉัน";
    case "Sales & billing":
    case "Sales & Billing":
      return "การขายและการเงิน";
    case "Manager insights":
    case "Manager Insights":
      return "ข้อมูลเชิงลึก";
    case "Company brief":
    case "Project Brief":
    case "Project docs & brief":
      return "เอกสารและสรุปโปรเจกต์";
    case "Agent & MCP access":
    case "MCP & AI Integration":
      return "การเชื่อมต่อ Agent & MCP";
    case "Team & seats":
    case "Users & members":
    case "Team & Seat-Day Billing":
      return "ทีมและสมาชิก";
    default:
      return label;
  }
}

export function WorkrailTopbar({
  darkMode,
  currentLabel,
  projects,
  activeProjectId,
  onToggleDark,
  onSearch,
  onNotice,
  onNavigate,
  onOpenProject,
  onOpenIssueLocation,
  onProjects,
  onMyWork,
}: {
  darkMode: boolean;
  currentLabel: string;
  projects: Project[];
  activeProjectId?: string | undefined;
  onToggleDark: () => void;
  onSearch: () => void;
  onNotice: (message: string) => void;
  onNavigate: (target: WorkspaceView) => void;
  onOpenProject: (project: Project) => void;
  onOpenIssueLocation?: (projectId: string, issueId: string) => void;
  onProjects: () => void;
  onMyWork: () => void;
}) {
  const {
    user,
    logout,
    language,
    setLanguage,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    resetTour,
  } = useWorkspaceStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!menuOpen && !accountOpen && !notifOpen && !helpOpen) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setAccountOpen(false);
        setNotifOpen(false);
        setHelpOpen(false);
      }
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [menuOpen, accountOpen, notifOpen, helpOpen]);

  const closePopovers = () => {
    setMenuOpen(false);
    setAccountOpen(false);
    setNotifOpen(false);
    setHelpOpen(false);
  };

  const select = (target: (typeof menuItems)[number]["target"]) => {
    setMenuOpen(false);
    if (target === "Projects") onProjects();
    else if (target === "My work") onMyWork();
    else onNavigate(target);
  };

  const handleOpenNotification = (item: NotificationItem) => {
    markNotificationRead(item.id);
    setNotifOpen(false);
    if (item.projectId && item.issueId && onOpenIssueLocation) {
      onOpenIssueLocation(item.projectId, item.issueId);
    } else if (item.projectId) {
      const target = projects.find((p) => p.id === item.projectId);
      if (target) onOpenProject(target);
    }
  };

  return (
    <header className="home-topbar">
      <div className="home-topbar-left">
        <button className="home-brand" aria-label="workrail home" onClick={onProjects}>
          <span className="home-logo" aria-hidden="true">
            <WorkrailMark size={16} />
          </span>
          <strong>workrail</strong>
        </button>

        {activeProjectId && (
          <button
            type="button"
            className="home-back-pill"
            title={language === "th" ? "กลับหน้าโปรเจกต์ทั้งหมด" : "Back to all projects"}
            onClick={onProjects}
          >
            <ArrowLeft size={13} />
            <span>{language === "th" ? "โปรเจกต์ทั้งหมด" : "All projects"}</span>
          </button>
        )}

        <div className="home-menu-wrap">
          <button
            className="home-switcher"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => {
              const next = !menuOpen;
              closePopovers();
              setMenuOpen(next);
            }}
          >
            <span className="home-switcher-icon">
              <House size={13} />
            </span>
            {getLocalizedMenuLabel(currentLabel, language)}
            <ChevronDown size={14} />
          </button>
          {menuOpen && (
            <>
              <button
                className="home-menu-backdrop"
                aria-label="Close menu"
                tabIndex={-1}
                onClick={() => setMenuOpen(false)}
              />
              <div className="home-menu" role="menu">
                {menuItems.map((item) => (
                  <button key={item.label} role="menuitem" onClick={() => select(item.target)}>
                    {item.icon}
                    <span>{getLocalizedMenuLabel(item.label, language)}</span>
                  </button>
                ))}
                <div className="home-menu-divider" />
                <span className="home-menu-label">
                  {language === "th" ? `โปรเจกต์ (${projects.length})` : `PROJECTS (${projects.length})`}
                </span>
                <div className="home-menu-projects-scroll">
                  {projects.map((project) => (
                    <button
                      key={project.id}
                      role="menuitem"
                      className={activeProjectId === project.id ? "is-current" : ""}
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenProject(project);
                      }}
                    >
                      <span className="home-key home-key-sm">{project.key.slice(0, 3)}</span>
                      <span className="home-menu-project-name">{project.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="home-topbar-right">
        <button className="home-global-search" onClick={onSearch}>
          <Search size={14} />
          <span>{language === "th" ? "ค้นหา issues, ไปที่…" : "Search issues, jump to…"}</span>
          <kbd>Ctrl K</kbd>
        </button>

        <button
          className="home-icon-button"
          title={
            darkMode
              ? language === "th"
                ? "เปลี่ยนเป็นโหมดสว่าง"
                : "Switch to light theme"
              : language === "th"
                ? "เปลี่ยนเป็นโหมดมืด"
                : "Switch to dark theme"
          }
          aria-pressed={darkMode}
          onClick={onToggleDark}
        >
          {darkMode ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <div className="home-lang" role="group" aria-label={language === "th" ? "เปลี่ยนภาษา" : "Switch language"}>
          <button
            type="button"
            className={language === "th" ? "is-active" : ""}
            onClick={() => {
              setLanguage("th");
              onNotice("เปลี่ยนเป็นภาษาไทยแล้ว");
            }}
            aria-pressed={language === "th"}
            title="ภาษาไทย (TH)"
          >
            TH
          </button>
          <button
            type="button"
            className={language === "en" ? "is-active" : ""}
            onClick={() => {
              setLanguage("en");
              onNotice("Switched to English");
            }}
            aria-pressed={language === "en"}
            title="English (EN)"
          >
            EN
          </button>
        </div>

        <div className="home-popover-wrap">
          <button
            className="home-icon-button home-help"
            title={language === "th" ? "คีย์ลัดและความช่วยเหลือ" : "Help & shortcuts"}
            aria-expanded={helpOpen}
            onClick={() => {
              const next = !helpOpen;
              closePopovers();
              setHelpOpen(next);
            }}
          >
            <CircleHelp size={15} />
            <i />
          </button>
          {helpOpen && (
            <>
              <button
                className="home-menu-backdrop"
                aria-label="Close help"
                tabIndex={-1}
                onClick={() => setHelpOpen(false)}
              />
              <div className="home-popover-panel" role="dialog" aria-label="Help and keyboard shortcuts">
                <div className="home-popover-head">
                  <strong>
                    <Keyboard size={14} /> {language === "th" ? "คีย์ลัดและคำแนะนำ" : "Shortcuts & guide"}
                  </strong>
                  <button type="button" className="home-popover-close" onClick={() => setHelpOpen(false)} aria-label="Close">
                    <X size={14} />
                  </button>
                </div>
                <div className="home-help-list">
                  <div>
                    <span>{language === "th" ? "ค้นหาด่วนทั่วระบบ" : "Global quick search"}</span>
                    <kbd>Ctrl / ⌘ + K</kbd>
                  </div>
                  <div>
                    <span>{language === "th" ? "ย้ายหรือจัดลำดับการ์ด" : "Move & reorder cards"}</span>
                    <kbd>Drag</kbd>
                  </div>
                  <div>
                    <span>{language === "th" ? "บันทึกรายละเอียดงาน" : "Save issue description"}</span>
                    <kbd>Ctrl / ⌘ + S</kbd>
                  </div>
                  <div>
                    <span>{language === "th" ? "ปิดหน้าต่างหรือ Drawer" : "Close modal / drawer"}</span>
                    <kbd>Esc</kbd>
                  </div>
                </div>
                <div className="home-popover-foot">
                  <Sparkles size={13} />
                  <span>
                    {language === "th"
                      ? "โหมดสาธิต: ข้อมูลทั้งหมดทำงานแบบ Local Interactive Prototype"
                      : "Interactive prototype: all boards, sprints, and MCP tools run locally."}
                  </span>
                </div>
                <div className="home-help-actions">
                  <button
                    type="button"
                    className="home-tour-replay-btn"
                    onClick={() => {
                      setHelpOpen(false);
                      resetTour();
                    }}
                  >
                    <Sparkles size={13} />
                    {language === "th" ? "เปิดหน้าสอนใช้งาน (Interactive Tour)" : "Replay Interactive Tour"}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="home-popover-wrap">
          <button
            className="home-icon-button"
            title={language === "th" ? "การแจ้งเตือน" : "Notifications"}
            aria-expanded={notifOpen}
            onClick={() => {
              const next = !notifOpen;
              closePopovers();
              setNotifOpen(next);
            }}
          >
            <Bell size={15} />
            {unreadCount > 0 && <span className="home-notif-badge">{unreadCount}</span>}
          </button>
          {notifOpen && (
            <>
              <button
                className="home-menu-backdrop"
                aria-label="Close notifications"
                tabIndex={-1}
                onClick={() => setNotifOpen(false)}
              />
              <div className="home-popover-panel home-notif-panel" role="dialog" aria-label="Notifications">
                <div className="home-popover-head">
                  <strong>
                    <Bell size={14} /> {language === "th" ? "การแจ้งเตือน" : "Notifications"}
                    {unreadCount > 0 && <span className="soft-pill">{unreadCount}</span>}
                  </strong>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="home-popover-action"
                      onClick={() => {
                        markAllNotificationsRead();
                        onNotice(language === "th" ? "อ่านทั้งหมดแล้ว" : "Marked all notifications read");
                      }}
                    >
                      <CheckCheck size={13} /> {language === "th" ? "อ่านทั้งหมด" : "Mark all read"}
                    </button>
                  )}
                </div>
                <div className="home-notif-list">
                  {notifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`home-notif-item ${item.read ? "is-read" : "is-unread"}`}
                      onClick={() => handleOpenNotification(item)}
                    >
                      <span className={`home-notif-dot kind-${item.kind}`} />
                      <div className="home-notif-copy">
                        <strong>{item.title}</strong>
                        <p>{item.detail}</p>
                        <small>{item.time}</small>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="home-account-wrap">
          <button
            type="button"
            className="home-avatar"
            title="Account"
            aria-haspopup="menu"
            aria-expanded={accountOpen}
            onClick={() => {
              const next = !accountOpen;
              closePopovers();
              setAccountOpen(next);
            }}
          >
            {user?.initials ?? "KS"}
          </button>
          {accountOpen && (
            <>
              <button
                className="home-menu-backdrop"
                aria-label="Close account menu"
                tabIndex={-1}
                onClick={() => setAccountOpen(false)}
              />
              <div className="home-menu home-account-menu" role="menu">
                <div className="home-account-info">
                  <strong>{user?.name ?? "Kittitee Sitthisom"}</strong>
                  <small>{user?.email ?? "kittitee@northstar.studio"}</small>
                </div>
                <div className="home-menu-divider" />
                <button
                  type="button"
                  className="home-menu-link"
                  role="menuitem"
                  onClick={() => {
                    setAccountOpen(false);
                    onNavigate("MCP & AI Integration");
                  }}
                >
                  <Bot size={15} />
                  <span>{language === "th" ? "การเชื่อมต่อ Agent & MCP" : "Agent & MCP access"}</span>
                </button>
                <Link
                  to="/onboarding"
                  className="home-menu-link home-menu-link-anchor"
                  role="menuitem"
                  onClick={() => setAccountOpen(false)}
                >
                  <Compass size={15} />
                  <span>{language === "th" ? "หน้าตั้งค่าเริ่มต้น (Onboarding)" : "Workspace Onboarding"}</span>
                </Link>
                <button
                  type="button"
                  className="home-menu-link"
                  role="menuitem"
                  onClick={() => {
                    setAccountOpen(false);
                    logout();
                    onNotice(language === "th" ? "ออกจากระบบแล้ว" : "Signed out of your workspace");
                  }}
                >
                  <LogOut size={15} />
                  <span>{language === "th" ? "ออกจากระบบ" : "Log out"}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
