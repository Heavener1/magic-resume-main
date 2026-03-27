import { ResumeTemplate } from "@/types/template";

export const executiveConfig: ResumeTemplate = {
  id: "executive",
  name: "行政商务",
  description: "沉稳留白与深墨蓝点缀，适合管理岗、咨询和商务方向。",
  thumbnail: "executive",
  layout: "executive",
  colorScheme: {
    primary: "#17324d",
    secondary: "#6b7280",
    background: "#fbfaf7",
    text: "#1f2937",
  },
  spacing: {
    sectionGap: 18,
    itemGap: 12,
    contentPadding: 36,
  },
  basic: {
    layout: "center",
  },
  availableSections: ["skills", "experience", "projects", "education", "selfEvaluation", "certificates"],
};
