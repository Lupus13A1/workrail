import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Briefcase,
  Check,
  Columns3,
  Compass,
  GitBranch,
  KeyRound,
  Loader2,
  Repeat2,
  Rocket,
  Sparkles,
  UserCheck,
} from "lucide-react";

import {
  isProjectKeyUnique,
  isProjectKeyValid,
  projectTemplates,
  suggestProjectKey,
  type ProjectTemplate,
} from "@/lib/project-dashboard";
import { runWorkrailAi } from "@/lib/ai-service";
import { getProjectSlug, useWorkspaceStore } from "@/lib/workspace-store";
import { useI18n } from "@/lib/i18n";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { WorkrailMark } from "@/components/workspace/WorkrailTopbar";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [
      { title: "workrail — Welcome & Onboarding" },
      { name: "description", content: "Set up your team workspace, first board template, and AI assistant." },
    ],
  }),
  component: OnboardingPage,
});

const ROLES = [
  { id: "Project admin", labelEn: "Project Manager / Lead", labelTh: "หัวหน้าทีม / Project Manager", descEn: "Plan sprints, review insights, manage team lanes", descTh: "วางแผนสปรินต์ ดูข้อมูลเชิงลึก และจัดการสิทธิ์ทีม" },
  { id: "Developer", labelEn: "Software Developer", labelTh: "นักพัฒนา (Developer)", descEn: "Ship tasks, update code context, connect MCP tools", descTh: "พัฒนาฟีเจอร์ อัปเดตไฟล์งาน และเชื่อมต่อ MCP" },
  { id: "QA", labelEn: "QA / Test Engineer", labelTh: "ทีมทดสอบ (QA / Tester)", descEn: "Verify staging builds, manage UAT handoffs", descTh: "ตรวจสอบงาน UAT และรับ-ส่งมอบงานทดสอบ" },
  { id: "BA", labelEn: "Product / Business Analyst", labelTh: "นักวิเคราะห์ระบบ (BA / Product)", descEn: "Maintain project briefs, specs, and backlog priority", descTh: "ดูแลเอกสาร Brief, Spec และจัดลำดับแบ็กล็อก" },
] as const;

function OnboardingPage() {
  const navigate = useNavigate();
  const store = useWorkspaceStore();
  const { language, setLanguage } = useI18n();
  const isTh = language === "th";

  const [step, setStep] = useState(1);
  const [workspaceName, setWorkspaceName] = useState(store.workspaceName || "Northstar Studio");
  const [role, setRole] = useState(store.onboardingRole || "Project admin");
  const [createFirstProject, setCreateFirstProject] = useState(true);
  const [projectName, setProjectName] = useState("Launch Workspace");
  const [projectKey, setProjectKey] = useState("LCH");
  const [keyTouched, setKeyTouched] = useState(false);
  const [template, setTemplate] = useState<ProjectTemplate>("Scrum");
  const [startTourAfter, setStartTourAfter] = useState(true);
  const [customKey, setCustomKey] = useState(store.sessionAiKey);
  const [testingAi, setTestingAi] = useState(false);
  const [aiStatus, setAiStatus] = useState<string>("");

  const suggested = suggestProjectKey(projectName);
  const normalizedKey = (keyTouched ? projectKey : suggested || "PRJ").toUpperCase();
  const keyValid = normalizedKey.length >= 2 && normalizedKey.length <= 10 && isProjectKeyValid(normalizedKey);
  const keyUnique = isProjectKeyUnique(normalizedKey, store.projects);
  const projectFormValid = !createFirstProject || (projectName.trim().length > 0 && keyValid && keyUnique);

  const handleTestAi = async () => {
    setTestingAi(true);
    setAiStatus("");
    const result = await runWorkrailAi({
      task: "test_connection",
      prompt: "Ping Workrail onboarding assistant",
      language,
      ...(customKey.trim() ? { customApiKey: customKey.trim() } : {}),
    });
    setTestingAi(false);
    setAiStatus(
      result.provider === "gemini"
        ? isTh
          ? `เชื่อมต่อ Gemini (${result.model}) สำเร็จ!`
          : `Connected to Gemini (${result.model})`
        : isTh
          ? "พร้อมใช้งานในโหมด Local Assistant"
          : "Ready in Local Assistant mode",
    );
  };

  const finishOnboarding = () => {
    store.setOnboardingMeta({
      workspaceName: workspaceName.trim() || "Northstar Studio",
      role,
    });
    if (customKey.trim()) {
      store.setSessionAiKey(customKey.trim());
    }
    let createdSlug: string | null = null;
    if (createFirstProject && projectFormValid) {
      const created = store.createProject(projectName.trim(), normalizedKey, template);
      createdSlug = getProjectSlug(created);
    }
    if (startTourAfter) {
      store.resetTour();
    } else {
      store.completeTour();
    }
    store.setNotice(isTh ? "ตั้งค่าพื้นที่ทำงานเรียบร้อย พร้อมเริ่มงาน!" : "Workspace configured — welcome to Workrail!");
    if (createdSlug) {
      void navigate({ to: "/project/$projectSlug", params: { projectSlug: createdSlug } });
    } else {
      void navigate({ to: "/" });
    }
  };

  return (
    <AuthGuard>
      <div className={`workspace-shell onboarding-shell ${store.darkMode ? "dark" : "light-mode"}`}>
        <header className="onboarding-topbar">
          <div className="home-brand">
            <span className="home-logo" aria-hidden="true">
              <WorkrailMark size={16} />
            </span>
            <strong>workrail</strong>
          </div>
          <div className="onboarding-topbar-actions">
            <div className="home-lang" role="group" aria-label="Switch language">
              <button type="button" className={language === "th" ? "is-active" : ""} onClick={() => setLanguage("th")}>
                TH
              </button>
              <button type="button" className={language === "en" ? "is-active" : ""} onClick={() => setLanguage("en")}>
                EN
              </button>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                store.completeTour();
                void navigate({ to: "/" });
              }}
            >
              {isTh ? "ข้ามไปหน้าหลัก" : "Skip to workspace"}
            </Button>
          </div>
        </header>

        <main className="onboarding-main">
          <section className="onboarding-card">
            <div className="onboarding-stepper" aria-label="Onboarding steps">
              {[1, 2, 3].map((num) => (
                <div key={num} className={`onboarding-step-pill ${step === num ? "is-active" : step > num ? "is-done" : ""}`}>
                  <span>{step > num ? <Check size={12} /> : num}</span>
                  <small>
                    {num === 1
                      ? isTh
                        ? "ทีมและบทบาท"
                        : "Team & role"
                      : num === 2
                        ? isTh
                          ? "โปรเจกต์แรก"
                          : "First board"
                        : isTh
                          ? "AI & เริ่มใช้งาน"
                          : "AI & launch"}
                  </small>
                </div>
              ))}
            </div>

            {step === 1 && (
              <div className="onboarding-step-body">
                <div className="onboarding-head">
                  <span className="eyebrow">STEP 1 · {isTh ? "ยินดีต้อนรับ" : "WELCOME"}</span>
                  <h1>
                    {isTh
                      ? `ยินดีต้อนรับ, ${store.user?.name?.split(" ")[0] ?? "คุณ"}! มาตั้งค่าพื้นที่ทำงานกัน`
                      : `Welcome, ${store.user?.name?.split(" ")[0] ?? "teammate"}! Let’s tailor your workspace`}
                  </h1>
                  <p>
                    {isTh
                      ? "ตั้งชื่อองค์กรหรือทีมของคุณ และเลือกบทบาทหลักเพื่อจัดหน้าจอให้เหมาะกับการทำงาน"
                      : "Name your team workspace and pick your primary role so Workrail highlights what matters most."}
                  </p>
                </div>

                <label className="form-label">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                    <Briefcase size={14} /> {isTh ? "ชื่อทีม / พื้นที่ทำงาน" : "Workspace / Team name"}
                  </span>
                  <input
                    className="cp-input"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    placeholder="e.g. Northstar Studio"
                  />
                </label>

                <div className="onboarding-role-grid" role="radiogroup" aria-label="Select your role">
                  {ROLES.map((item) => {
                    const selected = role === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`onboarding-choice-card ${selected ? "is-selected" : ""}`}
                        onClick={() => setRole(item.id)}
                      >
                        <div className="onboarding-choice-top">
                          <UserCheck size={16} />
                          <strong>{isTh ? item.labelTh : item.labelEn}</strong>
                          {selected && (
                            <span className="cp-selected-check">
                              <Check size={12} />
                            </span>
                          )}
                        </div>
                        <p>{isTh ? item.descTh : item.descEn}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="onboarding-step-body">
                <div className="onboarding-head">
                  <span className="eyebrow">STEP 2 · {isTh ? "เลือกรูปแบบบอร์ด" : "CHOOSE YOUR WORKFLOW"}</span>
                  <h1>{isTh ? "สร้างโปรเจกต์แรกของคุณ" : "Set up your first project board"}</h1>
                  <p>
                    {isTh
                      ? "เลือกเทมเพลตบอร์ดที่ตรงกับวิธีทำงานของทีม สามารถเปลี่ยนหรือสร้างเพิ่มภายหลังได้"
                      : "Pick a workflow template to start with. You can always create additional Scrum, Kanban, or Pipeline projects later."}
                  </p>
                </div>

                <label className="onboarding-toggle-box">
                  <input
                    type="checkbox"
                    checked={createFirstProject}
                    onChange={(e) => setCreateFirstProject(e.target.checked)}
                  />
                  <span>
                    {isTh
                      ? "สร้างโปรเจกต์ใหม่ทันที (ถ้าไม่เลือก จะเข้าดูโปรเจกต์ตัวอย่างที่มีอยู่)"
                      : "Create a new starter project now (uncheck to explore existing sample boards)"}
                  </span>
                </label>

                {createFirstProject && (
                  <>
                    <div className="form-grid">
                      <label className="form-label">
                        {isTh ? "ชื่อโปรเจกต์" : "Project name"}
                        <input
                          className="cp-input"
                          value={projectName}
                          onChange={(e) => {
                            setProjectName(e.target.value);
                            if (!keyTouched) setProjectKey(suggestProjectKey(e.target.value));
                          }}
                          placeholder="e.g. Launch Workspace"
                        />
                      </label>
                      <label className="form-label">
                        {isTh ? "รหัสโปรเจกต์ (Key)" : "Project key"}
                        <input
                          className="cp-input cp-input-key"
                          maxLength={10}
                          value={normalizedKey}
                          onChange={(e) => {
                            setKeyTouched(true);
                            setProjectKey(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""));
                          }}
                        />
                        {normalizedKey && !keyValid && <span className="field-error">Use 2–10 letters or numbers.</span>}
                        {normalizedKey && keyValid && !keyUnique && <span className="field-error">Key already in use.</span>}
                      </label>
                    </div>

                    <div className="cp-template-grid">
                      {(Object.keys(projectTemplates) as ProjectTemplate[]).map((item) => {
                        const selected = template === item;
                        const Icon = item === "Scrum" ? Repeat2 : item === "Kanban" ? Columns3 : GitBranch;
                        return (
                          <button
                            key={item}
                            type="button"
                            className={`cp-template-card ${selected ? "is-selected" : ""}`}
                            onClick={() => setTemplate(item)}
                          >
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                              <Icon size={18} />
                              {selected && (
                                <span className="cp-selected-check" style={{ position: "static" }}>
                                  <Check size={12} />
                                </span>
                              )}
                            </div>
                            <strong className="cp-template-title">{item}</strong>
                            <p className="cp-template-desc">{projectTemplates[item].description}</p>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="onboarding-step-body">
                <div className="onboarding-head">
                  <span className="eyebrow">STEP 3 · {isTh ? "ผู้ช่วย AI และคำแนะนำเริ่มต้น" : "AI ASSISTANT & TOUR"}</span>
                  <h1>{isTh ? "พร้อมเริ่มต้นใช้งานแล้ว!" : "AI assistant & guided walkthrough"}</h1>
                  <p>
                    {isTh
                      ? "ระบบพร้อมใช้งานผู้ช่วย AI สำหรับร่างรายละเอียดงาน แนะนำงานย่อย และสรุป Insights"
                      : "Workrail includes built-in AI helpers for drafting descriptions, suggesting subtasks, and summarizing insights."}
                  </p>
                </div>

                <div className="onboarding-ai-box">
                  <div className="onboarding-ai-head">
                    <div>
                      <strong>
                        <Bot size={16} /> {isTh ? "สถานะการเชื่อมต่อ AI" : "AI Provider Connection"}
                      </strong>
                      <small>
                        {isTh
                          ? "ค่าเริ่มต้นอ่าน API Key จากฝั่งเซิร์ฟเวอร์ (.env.local) หรือระบุคีย์ชั่วคราวสำหรับเซสชันนี้ได้"
                          : "Uses server-side .env.local key by default, or enter an optional session key below."}
                      </small>
                    </div>
                    <Button type="button" size="sm" variant="outline" onClick={handleTestAi} disabled={testingAi}>
                      {testingAi ? <Loader2 size={14} className="auth-v2-spin" /> : <Sparkles size={14} />}
                      {isTh ? "ทดสอบ AI" : "Test AI"}
                    </Button>
                  </div>
                  <label className="form-label" style={{ marginTop: "10px" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <KeyRound size={13} /> {isTh ? "API Key เพิ่มเติม (ไม่บังคับ)" : "Optional session API key override"}
                    </span>
                    <input
                      type="password"
                      className="cp-input"
                      value={customKey}
                      onChange={(e) => setCustomKey(e.target.value)}
                      placeholder={isTh ? "เว้นว่างไว้เพื่อใช้คีย์จากเซิร์ฟเวอร์" : "Leave blank to use configured server key"}
                    />
                  </label>
                  {aiStatus && <p className="onboarding-ai-status">{aiStatus}</p>}
                </div>

                <label className="onboarding-toggle-box">
                  <input
                    type="checkbox"
                    checked={startTourAfter}
                    onChange={(e) => setStartTourAfter(e.target.checked)}
                  />
                  <Compass size={16} />
                  <span>
                    {isTh
                      ? "เปิดหน้าสอนใช้งานแบบ Interactive Tour ทันทีเมื่อเข้าสู่พื้นที่ทำงาน"
                      : "Launch the 4-step Interactive Workspace Tour as soon as I enter"}
                  </span>
                </label>
              </div>
            )}

            <div className="onboarding-footer">
              <div>
                {step > 1 && (
                  <Button type="button" variant="outline" onClick={() => setStep((s) => s - 1)}>
                    <ArrowLeft size={15} /> {isTh ? "ย้อนกลับ" : "Back"}
                  </Button>
                )}
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                {step < 3 ? (
                  <Button
                    type="button"
                    className="create-button"
                    disabled={step === 2 && !projectFormValid}
                    onClick={() => setStep((s) => s + 1)}
                  >
                    {isTh ? "ถัดไป" : "Continue"} <ArrowRight size={15} />
                  </Button>
                ) : (
                  <Button type="button" className="create-button" onClick={finishOnboarding}>
                    <Rocket size={15} /> {isTh ? "เข้าสู่พื้นที่ทำงาน" : "Launch workspace"}
                  </Button>
                )}
              </div>
            </div>
          </section>
        </main>
      </div>
    </AuthGuard>
  );
}
