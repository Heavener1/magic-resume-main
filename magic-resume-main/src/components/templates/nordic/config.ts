import { ResumeTemplate } from "@/types/template";

export const nordicConfig: ResumeTemplate = {
  id: "nordic",
  name: "北欧极简",
  description: "冷静灰蓝配色和克制排版，适合产品、设计与通用白领岗位。",
  thumbnail: "nordic",
  layout: "nordic",
  colorScheme: {
    primary: "#31556f",
    secondary: "#64748b",
    background: "#f8fafc",
    text: "#0f172a",
  },
  spacing: {
    sectionGap: 20,
    itemGap: 10,
    contentPadding: 38,
  },
  basic: {
    layout: "left",
  },
  availableSections: ["skills", "experience", "projects", "education", "selfEvaluation", "certificates"],
};
