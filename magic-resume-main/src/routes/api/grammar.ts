import { createFileRoute } from "@tanstack/react-router";
import { AIModelType, AI_MODEL_CONFIGS } from "@/config/ai";
import { formatQwenErrorMessage } from "@/lib/server/qwen";

export const Route = createFileRoute("/api/grammar")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const { apiKey, model, content, modelType, apiEndpoint } = body as {
            apiKey: string;
            model: string;
            content: string;
            modelType: AIModelType;
            apiEndpoint?: string;
          };

          const modelConfig = AI_MODEL_CONFIGS[modelType];
          if (!modelConfig) {
            throw new Error("Invalid model type");
          }

          const systemPrompt = `你是一名专业的中文简历语法检查助手。你的任务是只找出简历中的错别字和严重标点错误。

严格限制：
1. 不要提供风格、语气、润色或改写建议。
2. 如果没有发现错别字或标点错误，返回 {"errors": []}。
3. 不要过度纠正专业术语，除非能明确判断是打字错误。

返回 JSON 格式：
{
  "errors": [
    {
      "context": "包含错误的完整原句",
      "text": "错误片段",
      "suggestion": "修正后的片段",
      "reason": "错别字/标点错误",
      "type": "spelling"
    }
  ]
}`;

          const response = await fetch(modelConfig.url(apiEndpoint), {
            method: "POST",
            headers: modelConfig.headers(apiKey),
            body: JSON.stringify({
              model: modelConfig.requiresModelId ? model : modelConfig.defaultModel,
              response_format: {
                type: "json_object",
              },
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
            }),
          });

          if (!response.ok) {
            return Response.json(
              { error: await formatQwenErrorMessage(response) },
              { status: response.status }
            );
          }

          const data = await response.json();
          return Response.json(data);
        } catch (error) {
          console.error("Error in grammar check:", error);
          return Response.json(
            { error: error instanceof Error ? error.message : "Grammar check failed" },
            { status: 500 }
          );
        }
      },
    },
  },
});
