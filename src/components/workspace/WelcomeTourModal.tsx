import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  Compass,
  FileText,
  Layers3,
  Search,
  Sparkles,
  SquareKanban,
  X,
} from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

export function WelcomeTourModal({
  open,
  onClose,
  onOpenSearch,
}: {
  open: boolean;
  onClose: () => void;
  onOpenSearch?: () => void;
}) {
  const { language } = useI18n();
  const [step, setStep] = useState(0);

  if (!open) return null;

  const isTh = language === "th";

  const slides = [
    {
      badge: isTh ? "ขั้นตอน 1 / 4 · ยินดีต้อนรับสู่ Workrail" : "STEP 1 / 4 · WELCOME TO WORKRAIL",
      title: isTh ? "จัดการทุกโปรเจกต์ในพื้นที่ทำงานเดียว" : "Manage every project in one calm workspace",
      desc: isTh
        ? "เลือกสร้างโปรเจกต์ได้ทั้งแบบ Scrum, Kanban หรือ Delivery Pipeline พร้อมติดตามงานของฉัน (My work) และปักหมุดโปรเจกต์โปรด (Favorites)"
        : "Run Scrum sprints, Kanban boards with WIP limits, or Delivery Pipelines. Track your assigned work across projects from one home view.",
      icon: <Layers3 size={26} />,
      tips: isTh
        ? [
            "กดปุ่ม ★ บนการ์ดเพื่อปักหมุดโปรเจกต์โปรด",
            "กด My work เพื่อดูรายการงานที่ต้องทำจากทุกโปรเจกต์",
            "สลับโหมด สว่าง / มืด และภาษา TH / EN ได้ตลอดจากแถบบน",
          ]
        : [
            "Star any project card to pin it under Favorites",
            "Click My work to see your assigned issue queue across projects",
            "Toggle Light/Dark theme and EN/TH anytime from the top bar",
          ],
    },
    {
      badge: isTh ? "ขั้นตอน 2 / 4 · บอร์ด & การลากย้ายการ์ด" : "STEP 2 / 4 · BOARD, DRAG & WIP LIMITS",
      title: isTh ? "ลากวางจัดลำดับ แก้ไขด่วน และคุม WIP" : "Drag cards, quick-edit status, and track WIP",
      desc: isTh
        ? "ในหน้าบอร์ด คุณสามารถลากการ์ดข้ามคอลัมน์หรือจัดลำดับบน-ล่างได้ทันที ใช้ช่องค้นหาและตัวกรองคน/ประเภท หรือสลับมุมมอง Columns / List / Compact"
        : "Drag cards between columns or reorder vertically. Filter by teammate, search inline, switch Columns/List/Compact, and watch WIP limits.",
      icon: <SquareKanban size={26} />,
      tips: isTh
        ? [
            "กด + บนหัวคอลัมน์เพื่อสร้างงานในคอลัมน์นั้นทันที",
            "เปลี่ยนสถานะด่วนจาก Dropdown มุมล่างขวาของการ์ดได้เลย",
            "เปิดโหมด Select เพื่อเลือกหลายการ์ดแล้วย้ายพร้อมกัน",
          ]
        : [
            "Use + on any column header to create an issue directly in that lane",
            "Use the inline status dropdown on cards for instant moves",
            "Enable Select mode to bulk-move multiple issues at once",
          ],
    },
    {
      badge: isTh ? "ขั้นตอน 3 / 4 · Issue Drawer & ผู้ช่วย AI" : "STEP 3 / 4 · ISSUE DRAWER & AI ASSISTANT",
      title: isTh ? "รายละเอียดงาน Markdown, Subtasks และ AI" : "Rich Markdown, Subtasks, and built-in AI",
      desc: isTh
        ? "คลิกการ์ดใดก็ได้เพื่อเปิด Drawer แก้ไขรายละเอียดแบบ Rich Text / Markdown, แนบไฟล์, แตก Subtasks และใช้ AI ช่วยร่างรายละเอียดหรือแนะนำงานย่อย"
        : "Click any card to open the Issue Drawer with Rich Text/Markdown editing, file attachments, subtasks, and AI drafting/subtask suggestions.",
      icon: <FileText size={26} />,
      tips: isTh
        ? [
            "กดปุ่ม ✨ AI Draft เพื่อช่วยเขียนรายละเอียดและ Acceptance Criteria",
            "กด ✨ AI Suggest เพื่อแตก Subtasks อัตโนมัติ",
            "ดูข้อมูลแบบ YAML Frontmatter (.md) ได้ในแท็บ View .md",
          ]
        : [
            "Click ✨ AI Draft to generate structured descriptions and checklists",
            "Click ✨ AI Suggest to break large tasks into actionable subtasks",
            "Inspect YAML frontmatter (.md) anytime in the View .md tab",
          ],
    },
    {
      badge: isTh ? "ขั้นตอน 4 / 4 · ค้นหาด่วน & AI Agents" : "STEP 4 / 4 · CTRL+K & AGENT ACCESS",
      title: isTh ? "ค้นหาข้ามโปรเจกต์ด้วย Ctrl+K และเชื่อมต่อ MCP" : "Jump anywhere with Ctrl+K & connect AI agents",
      desc: isTh
        ? "กด Ctrl+K เพื่อค้นหาโปรเจกต์ งาน และหน้าต่างๆ ด้วยคีย์บอร์ด หรือเข้าไปที่เมนู Agent & MCP access เพื่อตั้งค่าเครื่องมือ AI และทดสอบการเชื่อมต่อ"
        : "Press Ctrl+K anywhere to search across all projects and issues with arrow keys, or visit Agent & MCP access to configure AI tools.",
      icon: <Bot size={26} />,
      tips: isTh
        ? [
            "กด Ctrl+K (หรือ ⌘+K) เพื่อค้นหาด่วนได้จากทุกหน้า",
            "เช็กการแจ้งเตือนล่าสุดได้ที่ไอคอนกระดิ่งมุมขวาบน",
            "เปิดทัวร์แนะนำนี้ซ้ำได้เสมอจากปุ่ม ? บนแถบด้านบน",
          ]
        : [
            "Press Ctrl+K (or ⌘+K) from anywhere for cross-project search",
            "Check mentions and QA handoffs via the top-right bell icon",
            "Replay this walkthrough anytime from the ? help button",
          ],
    },
  ];

  const current = slides[step]!;
  const isLast = step === slides.length - 1;

  return (
    <div
      className="modal-scrim"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="tour-modal" role="dialog" aria-modal="true" aria-labelledby="welcome-tour-title">
        <div className="tour-modal-top">
          <span className="tour-badge">
            <Compass size={13} /> {current.badge}
          </span>
          <button type="button" className="home-popover-close" onClick={onClose} aria-label="Skip tour">
            <X size={16} />
          </button>
        </div>

        <div className="tour-hero">
          <div className="tour-icon-orb" aria-hidden="true">
            {current.icon}
          </div>
          <div className="tour-copy">
            <h2 id="welcome-tour-title">{current.title}</h2>
            <p>{current.desc}</p>
          </div>
        </div>

        <ul className="tour-tips-list">
          {current.tips.map((tip, idx) => (
            <li key={idx}>
              <span className="tour-tip-check">
                <Sparkles size={12} />
              </span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>

        <div className="tour-progress-dots" aria-label="Tour progress">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`tour-dot ${idx === step ? "is-active" : idx < step ? "is-done" : ""}`}
              aria-label={`Go to step ${idx + 1}`}
              onClick={() => setStep(idx)}
            />
          ))}
        </div>

        <div className="tour-footer">
          <div className="tour-footer-left">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              {isTh ? "ข้ามคำแนะนำ" : "Skip tour"}
            </Button>
            {isLast && onOpenSearch && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onOpenSearch();
                }}
              >
                <Search size={13} /> {isTh ? "ลองกด Ctrl+K" : "Try Ctrl+K"}
              </Button>
            )}
          </div>
          <div className="tour-footer-right">
            {step > 0 && (
              <Button type="button" variant="outline" size="sm" onClick={() => setStep((s) => s - 1)}>
                <ArrowLeft size={14} /> {isTh ? "ย้อนกลับ" : "Back"}
              </Button>
            )}
            {!isLast ? (
              <Button type="button" size="sm" className="create-button" onClick={() => setStep((s) => s + 1)}>
                {isTh ? "ถัดไป" : "Next"} <ArrowRight size={14} />
              </Button>
            ) : (
              <Button type="button" size="sm" className="create-button" onClick={onClose}>
                <Check size={14} /> {isTh ? "เริ่มใช้งานเลย" : "Get started"}
              </Button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
