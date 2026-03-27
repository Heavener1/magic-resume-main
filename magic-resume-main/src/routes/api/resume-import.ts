import { createFileRoute } from "@tanstack/react-router";
import { ensureQwenProxyDispatcher, formatQwenErrorMessage } from "@/lib/server/qwen";

const parseJsonPayload = (content: string) => {
  const text = content.trim();
  try {
    return JSON.parse(text);
  } catch (error) {}

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    try {
      return JSON.parse(fenced[1].trim());
    } catch (error) {}
  }

  const objectBlock = text.match(/\{[\s\S]*\}/);
  if (objectBlock?.[0]) {
    try {
      return JSON.parse(objectBlock[0]);
    } catch (error) {}
  }

  return null;
};

export const Route = createFileRoute("/api/resume-import")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const { apiKey, model, content, images, locale } = body as {
            apiKey: string;
            model?: string;
            content?: string;
            images?: string[];
            locale?: string;
            polishText?: boolean;
          };
          const { polishText } = body as { polishText?: boolean };

          if (!apiKey || (!content && (!images || images.length === 0))) {
            return Response.json(
              { error: "Missing API key or resume content/images" },
              { status: 400 }
            );
          }

          const language = locale === "en" ? "English" : "Chinese";
          const qwenModel = model || "qwen-vl-max-latest";
          const userContent: Array<Record<string, unknown>> = [
            {
              type: "text",
              text: `You are a professional resume parsing assistant.
Extract resume information from the provided text or images and return only one valid JSON object.

Output rules:
1. Return JSON only. Do not return Markdown or explanations.
2. If a field is uncertain, use an empty string or empty array.
3. All text values should be written in ${language}.
4. The description/details fields must be arrays of readable bullet-like sentences.
5. Never invent facts that are not supported by the resume.
6. ${content?.trim() && polishText
                  ? `If the resume text is rough, fragmented, or colloquial, first internally rewrite it into a clearer and more professional resume narrative while preserving all facts, then extract JSON from that polished version.`
                  : `Keep the original facts and normalize formatting without adding new claims.`}

JSON schema:
{
  "title": "",
  "basic": {
    "name": "",
    "title": "",
    "email": "",
    "phone": "",
    "location": "",
    "employementStatus": "",
    "birthDate": ""
  },
  "education": [
    {
      "school": "",
      "major": "",
      "degree": "",
      "startDate": "",
      "endDate": "",
      "gpa": "",
      "description": ["", ""]
    }
  ],
  "experience": [
    {
      "company": "",
      "position": "",
      "date": "",
      "details": ["", ""]
    }
  ],
  "projects": [
    {
      "name": "",
      "role": "",
      "date": "",
      "description": ["", ""],
      "link": "",
      "linkLabel": ""
    }
  ],
  "skills": ["", ""]
}

${content?.trim() ? `Resume content:\n${content.trim()}` : "Please read the resume from the images and output JSON only."}`,
            },
          ];

          if (Array.isArray(images)) {
            for (const image of images) {
              userContent.push({
                type: "image_url",
                image_url: {
                  url: image,
                },
              });
            }
          }

          ensureQwenProxyDispatcher();
          const response = await fetch("https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model: qwenModel,
              response_format: {
                type: "json_object",
              },
              messages: [
                {
                  role: "user",
                  content: userContent,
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
          const aiContent = data?.choices?.[0]?.message?.content;

          if (!aiContent || typeof aiContent !== "string") {
            return Response.json(
              { error: "AI did not return structured content" },
              { status: 500 }
            );
          }

          const parsedResume = parseJsonPayload(aiContent);
          if (!parsedResume) {
            return Response.json(
              { error: "Failed to parse AI JSON output" },
              { status: 500 }
            );
          }

          return Response.json({ resume: parsedResume });
        } catch (error) {
          console.error("Error in resume import:", error);
          return Response.json(
            { error: error instanceof Error ? error.message : "Resume import failed" },
            { status: 500 }
          );
        }
      },
    },
  },
});
