import { createServerFn } from "@tanstack/react-start";

export type AiTaskKind = "issue_description" | "issue_subtasks" | "brief_improve" | "insights_summary" | "test_connection";

export type AiRequestPayload = {
  task: AiTaskKind;
  prompt: string;
  language?: "en" | "th";
  customApiKey?: string;
};

export type AiResponsePayload = {
  ok: boolean;
  text: string;
  subtasks?: string[];
  provider: "gemini" | "local-fallback";
  model: string;
  error?: string;
};

const GEMINI_MODEL = "gemini-2.5-flash";

function buildLocalFallback(task: AiTaskKind, prompt: string, language: "en" | "th"): AiResponsePayload {
  const isTh = language === "th";
  if (task === "issue_subtasks") {
    return {
      ok: true,
      provider: "local-fallback",
      model: "local-assistant",
      text: isTh ? "สร้างงานย่อยแนะนำ 3 รายการแล้ว" : "Generated 3 suggested subtasks",
      subtasks: isTh
        ? [
            "กำหนดโครงสร้างข้อมูลและ API contract",
            "พัฒนา UI และเชื่อมต่อสถานะการโหลด/ข้อผิดพลาด",
            "ทดสอบขอบเขตการทำงานและเขียน QA checklist",
          ]
        : [
            "Define data schema & API contract",
            "Implement UI states (loading, empty, error)",
            "Verify edge cases and update QA checklist",
          ],
    };
  }
  if (task === "issue_description") {
    const titleLine = prompt.split("\n")[0]?.replace(/^Title:\s*/i, "").trim() || "Task";
    return {
      ok: true,
      provider: "local-fallback",
      model: "local-assistant",
      text: isTh
        ? `## ภาพรวมงาน\nปรับปรุงและพัฒนา **${titleLine}** ให้พร้อมใช้งานทั้งโหมดสว่างและมืด\n\n## เกณฑ์การตรวจรับ (Acceptance Criteria)\n- [ ] รองรับการใช้งานบน Desktop และ Mobile\n- [ ] มีข้อความแจ้งเตือนเมื่อเกิดข้อผิดพลาดชัดเจน\n- [ ] ผ่านการทดสอบและส่งมอบให้ QA ตรวจสอบ`
        : `## Overview\nDeliver **${titleLine}** with clear user feedback and responsive layout.\n\n## Acceptance criteria\n- [ ] Works cleanly in both light and dark modes\n- [ ] Handles empty and error states gracefully\n- [ ] Verified with unit tests and QA hand-off notes`,
    };
  }
  if (task === "brief_improve") {
    return {
      ok: true,
      provider: "local-fallback",
      model: "local-assistant",
      text: `${prompt.trim()}\n\n## AI Agent Guardrails\n- Always read \`docs/brief.md\` before editing issue statuses.\n- Attach PR link and verification notes before moving cards to \`In Review\` or \`Testing (UAT)\`.`,
    };
  }
  if (task === "insights_summary") {
    return {
      ok: true,
      provider: "local-fallback",
      model: "local-assistant",
      text: isTh
        ? "สรุปประจำสัปดาห์: ความเร็วการปิดงานอยู่ในเกณฑ์ดี งานส่วนใหญ่กำลังอยู่ในขั้น Review และ UAT แนะนำให้เร่งตรวจงานที่ค้างใน In Review เพื่อลดคอขวดก่อนจบสปรินต์"
        : "Weekly takeaway: Delivery throughput is steady. Prioritize clearing items in In Review and Testing (UAT) to keep cycle time low before sprint close.",
    };
  }
  return {
    ok: true,
    provider: "local-fallback",
    model: "local-assistant",
    text: isTh ? "พร้อมใช้งานในโหมด Local Prototype" : "Ready in Local Prototype mode",
  };
}

export const runWorkrailAiFn = createServerFn({ method: "POST" })
  .inputValidator((data: AiRequestPayload) => data)
  .handler(async ({ data }): Promise<AiResponsePayload> => {
    const lang = data.language === "th" ? "th" : "en";
    const apiKey = (data.customApiKey?.trim() || process.env["GEMINI_API_KEY"] || "").trim();

    if (!apiKey) {
      return buildLocalFallback(data.task, data.prompt, lang);
    }

    const systemInstruction =
      data.task === "issue_subtasks"
        ? `Return ONLY a JSON array of 3 concise actionable subtask titles (strings) in ${lang === "th" ? "Thai" : "English"}. No markdown fences.`
        : data.task === "issue_description"
          ? `Write a concise, practical Jira/Workrail issue description in Markdown with "## Overview" and "## Acceptance criteria" checklist (- [ ]) in ${lang === "th" ? "Thai" : "English"}.`
          : data.task === "brief_improve"
            ? `Improve and tighten the following Markdown project brief while keeping all workflow rules and tables intact. Reply ONLY with the updated Markdown.`
            : data.task === "insights_summary"
              ? `Write a crisp 2-sentence manager summary in ${lang === "th" ? "Thai" : "English"} highlighting progress, bottlenecks, and recommended next action.`
              : `Reply with "Connected to Gemini API (${GEMINI_MODEL})" in 1 short sentence.`;

    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: "user", parts: [{ text: data.prompt }] }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 600,
          },
        }),
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => "");
        const fallback = buildLocalFallback(data.task, data.prompt, lang);
        return {
          ...fallback,
          error: `Gemini API (${response.status}): ${errBody.slice(0, 120) || response.statusText}`,
        };
      }

      const json = (await response.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const rawText = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim() ?? "";
      if (!rawText) {
        return buildLocalFallback(data.task, data.prompt, lang);
      }

      if (data.task === "issue_subtasks") {
        const cleaned = rawText.replace(/^```json\s*|\s*```$/g, "").trim();
        try {
          const parsed = JSON.parse(cleaned) as unknown;
          if (Array.isArray(parsed)) {
            const list = parsed.map((item) => String(item).trim()).filter(Boolean).slice(0, 5);
            if (list.length > 0) {
              return { ok: true, provider: "gemini", model: GEMINI_MODEL, text: rawText, subtasks: list };
            }
          }
        } catch {
          const lines = cleaned
            .split("\n")
            .map((l) => l.replace(/^[-*\d.)\s]+/, "").trim())
            .filter(Boolean)
            .slice(0, 4);
          if (lines.length > 0) {
            return { ok: true, provider: "gemini", model: GEMINI_MODEL, text: rawText, subtasks: lines };
          }
        }
      }

      return {
        ok: true,
        provider: "gemini",
        model: GEMINI_MODEL,
        text: rawText,
      };
    } catch (error) {
      const fallback = buildLocalFallback(data.task, data.prompt, lang);
      return {
        ...fallback,
        error: error instanceof Error ? error.message : "Network unavailable",
      };
    }
  });

export async function runWorkrailAi(payload: AiRequestPayload): Promise<AiResponsePayload> {
  try {
    return await runWorkrailAiFn({ data: payload });
  } catch (error) {
    const fallback = buildLocalFallback(payload.task, payload.prompt, payload.language ?? "en");
    return {
      ...fallback,
      error: error instanceof Error ? error.message : "Server function unavailable",
    };
  }
}
