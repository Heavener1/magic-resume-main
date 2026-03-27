import { ResumeTemplate } from "@/types/template";

export const terracottaConfig: ResumeTemplate = {
  id: "terracotta",
  name: "陶土人文",
  description: "暖陶土点缀与柔和纸张底色，适合教育、内容、品牌和文职岗位。",
  thumbnail: "terracotta",
  layout: "terracotta",
  colorScheme: {
    primary: "#b4533d",
    secondary: "#7c5d55",
    background: "#fffaf5",
    text: "#2b211d",
  },
  spacing: {
    sectionGap: 16,
    itemGap: 12,
    contentPadding: 34,
  },
  basic: {
    layout: "left",
  },
  availableSections: ["skills", "experience", "projects", "education", "selfEvaluation", "certificates"],
};
