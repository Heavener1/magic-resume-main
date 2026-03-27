import { ResumeTemplate } from "@/types/template";

export const obsidianConfig: ResumeTemplate = {
  id: "obsidian",
  name: "曜石对比",
  description: "深色强调侧栏与强对比标题，适合技术、运营和个人品牌表达。",
  thumbnail: "obsidian",
  layout: "obsidian",
  colorScheme: {
    primary: "#111827",
    secondary: "#4b5563",
    background: "#ffffff",
    text: "#111827",
  },
  spacing: {
    sectionGap: 10,
    itemGap: 6,
    contentPadding: 8,
  },
  basic: {
    layout: "center",
  },
  availableSections: ["skills", "experience", "projects", "education", "selfEvaluation", "certificates"],
};
