import { createFileRoute } from "@tanstack/react-router";
import { ensureQwenProxyDispatcher, formatQwenErrorMessage } from "@/lib/server/qwen";

const imageToDataUrl = async (url: string) => {
  const imageResponse = await fetch(url);
  if (!imageResponse.ok) {
    throw new Error("Failed to download generated image");
  }

  const contentType = imageResponse.headers.get("content-type") || "image/png";
  const arrayBuffer = await imageResponse.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  return `data:${contentType};base64,${base64}`;
};

const mapBeautyInstruction = (beautyLevel: number, locale: string) => {
  const language = locale === "en" ? "English" : "Chinese";

  if (beautyLevel <= 25) {
    return `Respond visually with a natural and realistic finish. Keep skin texture, face shape, and identity stable. Output style notes in ${language}.`;
  }

  if (beautyLevel <= 60) {
    return `Use light professional retouching: cleaner skin, brighter complexion, slightly refined hair and facial details, but still realistic. Output style notes in ${language}.`;
  }

  return `Use polished and attractive studio retouching while preserving the person's identity. Make the look elegant, confident, and more refined, but avoid uncanny or over-edited results. Output style notes in ${language}.`;
};

const buildPrompt = (locale: string, beautyInstruction: string, customPrompt?: string) => {
  const basePrompt =
    locale === "en"
      ? `Turn this portrait into a professional ID photo for a resume.
Keep the same person and preserve facial identity.
Replace the clothing with a clean formal business suit, shirt, and neat professional styling.
Use a simple studio background, centered composition, chest-up framing, and even lighting.
Make it suitable for a resume, LinkedIn, and job applications.`
      : `把这张人物照片改造成适合简历使用的正式证件照。
保持同一个人，严格保留五官特征和身份一致性。
将服装替换为干净利落的正式西装与衬衫，整体气质专业、可信、精神。
使用简洁影棚背景，人物居中，胸像构图，光线均匀。
适合用于简历、求职主页和职业形象展示。`;

  const customPromptInstruction = customPrompt?.trim()
    ? locale === "en"
      ? `Additional user instructions: ${customPrompt.trim()}`
      : `用户补充要求：${customPrompt.trim()}`
    : "";

  return [basePrompt, beautyInstruction, customPromptInstruction]
    .filter(Boolean)
    .join("\n");
};

export const Route = createFileRoute("/api/generate-headshot")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const { apiKey, image, beautyLevel = 35, locale = "zh", customPrompt } = body as {
            apiKey: string;
            image: string;
            beautyLevel?: number;
            locale?: string;
            customPrompt?: string;
          };

          if (!apiKey || !image) {
            return Response.json(
              { error: "Missing Qwen API key or source image" },
              { status: 400 }
            );
          }

          const model = "qwen-image-2.0-pro";
          const beautyInstruction = mapBeautyInstruction(beautyLevel, locale);
          const prompt = buildPrompt(locale, beautyInstruction, customPrompt);

          ensureQwenProxyDispatcher();
          const response = await fetch(
            "https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${apiKey}`,
              },
              body: JSON.stringify({
                model,
                input: {
                  messages: [
                    {
                      role: "user",
                      content: [
                        {
                          image,
                        },
                        {
                          text: prompt,
                        },
                      ],
                    },
                  ],
                },
                parameters: {
                  n: 1,
                  size: "1024*1024",
                  watermark: false,
                  prompt_extend: true,
                  negative_prompt: " ",
                },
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
          const imageUrl =
            data?.output?.choices?.[0]?.message?.content?.find?.(
              (item: { image?: string }) => typeof item?.image === "string"
            )?.image || "";

          if (!imageUrl) {
            return Response.json(
              { error: "AI did not return a generated image" },
              { status: 500 }
            );
          }

          const imageDataUrl = await imageToDataUrl(imageUrl);
          return Response.json({ image: imageDataUrl });
        } catch (error) {
          console.error("Generate headshot error:", error);
          return Response.json(
            {
              error:
                error instanceof Error ? error.message : "Generate headshot failed",
            },
            { status: 500 }
          );
        }
      },
    },
  },
});
