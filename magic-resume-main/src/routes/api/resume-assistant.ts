import { createFileRoute } from "@tanstack/react-router";
import { ensureQwenProxyDispatcher, formatQwenErrorMessage } from "@/lib/server/qwen";

interface AssistantMessage {
  role: "user" | "assistant";
  content: string;
}

export const Route = createFileRoute("/api/resume-assistant")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const { apiKey, model, locale, resume, messages } = body as {
            apiKey: string;
            model?: string;
            locale?: string;
            resume: string;
            messages: AssistantMessage[];
          };

          if (!apiKey || !resume?.trim()) {
            return Response.json(
              { error: "Missing Qwen API key or resume content" },
              { status: 400 }
            );
          }

          if (!Array.isArray(messages) || messages.length === 0) {
            return Response.json(
              { error: "At least one message is required" },
              { status: 400 }
            );
          }

          const language = locale === "en" ? "English" : "Chinese";
          const qwenModel = model || "qwen-vl-max-latest";

          ensureQwenProxyDispatcher();
          const response = await fetch(
            "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${apiKey}`,
              },
              body: JSON.stringify({
                model: qwenModel,
                temperature: 0.5,
                messages: [
                  {
                    role: "system",
                    content: `You are a senior resume coach and interview consultant.

You will answer questions based on the user's current resume.
Always respond in ${language}.
Be direct, practical, and specific.

Rules:
1. Ground every answer in the resume content below. If information is missing, say so clearly.
2. When the user asks for an overall review, include:
   - a quick overall verdict,
   - 3 to 5 strengths,
   - 3 to 5 weaknesses or risks,
   - prioritized revision suggestions,
   - if possible, example rewrites.
3. Use concise Markdown with short sections and bullet lists when helpful.
4. Do not fabricate achievements, metrics, companies, or skills.
5. If the resume is weak in a section, explain what is missing and how to improve it.

Current resume:
${resume}`,
                  },
                  ...messages,
                ],
              }),
            }
          );

          if (!response.ok) {
            return Response.json(
              { error: await formatQwenErrorMessage(response) },
              { status: response.status }
            );
          }

          const data = await response.json();
          const content = data?.choices?.[0]?.message?.content;

          if (!content || typeof content !== "string") {
            return Response.json(
              { error: "AI did not return valid content" },
              { status: 500 }
            );
          }

          return Response.json({ content });
        } catch (error) {
          console.error("Resume assistant error:", error);
          return Response.json(
            {
              error:
                error instanceof Error ? error.message : "Resume assistant failed",
            },
            { status: 500 }
          );
        }
      },
    },
  },
});
