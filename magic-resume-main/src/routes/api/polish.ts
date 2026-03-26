import { createFileRoute } from "@tanstack/react-router";
import { AIModelType, AI_MODEL_CONFIGS } from "@/config/ai";
import { formatQwenErrorMessage } from "@/lib/server/qwen";

export const Route = createFileRoute("/api/polish")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const { apiKey, model, content, modelType, apiEndpoint, customInstructions } = body as {
            apiKey: string;
            model: string;
            content: string;
            modelType: AIModelType;
            apiEndpoint?: string;
            customInstructions?: string;
          };

          const modelConfig = AI_MODEL_CONFIGS[modelType];
          if (!modelConfig) {
            throw new Error("Invalid model type");
          }

          let systemPrompt = `你是一名专业的简历优化助手。请优化用户提供的 Markdown 简历内容。

优化原则：
1. 使用更专业、直接的措辞。
2. 突出关键成果与技能。
3. 保持简洁清晰。
4. 使用主动语态。
5. 保留原始事实，不要凭空添加内容。
6. 严格保留 Markdown 结构。

请直接返回优化后的 Markdown，不要添加解释。`;

          if (customInstructions?.trim()) {
            systemPrompt += `\n\n用户补充要求：\n${customInstructions.trim()}`;
          }

          const response = await fetch(modelConfig.url(apiEndpoint), {
            method: "POST",
            headers: modelConfig.headers(apiKey),
            body: JSON.stringify({
              model: modelConfig.requiresModelId ? model : modelConfig.defaultModel,
              messages: [
                {
                  role: "system",
                  content: systemPrompt,
                },
                {
                  role: "user",
                  content,
                },
              ],
              stream: true,
            }),
          });

          if (!response.ok) {
            return Response.json(
              { error: await formatQwenErrorMessage(response) },
              { status: response.status }
            );
          }

          const encoder = new TextEncoder();
          const stream = new ReadableStream({
            async start(controller) {
              if (!response.body) {
                controller.close();
                return;
              }

              const reader = response.body.getReader();
              const decoder = new TextDecoder();

              try {
                while (true) {
                  const { done, value } = await reader.read();
                  if (done) {
                    controller.close();
                    break;
                  }

                  const chunk = decoder.decode(value);
                  const lines = chunk.split("\n").filter((line) => line.trim() !== "");

                  for (const line of lines) {
                    if (line.includes("[DONE]")) continue;
                    if (!line.startsWith("data:")) continue;

                    try {
                      const data = JSON.parse(line.slice(5));
                      const deltaContent = data.choices[0]?.delta?.content;
                      if (deltaContent) {
                        controller.enqueue(encoder.encode(deltaContent));
                      }
                    } catch (e) {
                      console.error("Error parsing JSON:", e);
                    }
                  }
                }
              } catch (error) {
                console.error("Stream reading error:", error);
                controller.error(error);
              }
            },
          });

          return new Response(stream, {
            headers: {
              "Content-Type": "text/event-stream",
              "Cache-Control": "no-cache",
              Connection: "keep-alive",
            },
          });
        } catch (error) {
          console.error("Polish error:", error);
          return Response.json(
            { error: error instanceof Error ? error.message : "Polish failed" },
            { status: 500 }
          );
        }
      },
    },
  },
});
