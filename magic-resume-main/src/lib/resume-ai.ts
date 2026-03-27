import type { ResumeData } from "@/types/resume";

export type ResumeAssistantSectionId =
  | "basic"
  | "education"
  | "experience"
  | "projects"
  | "skills"
  | "selfEvaluation"
  | "certificates"
  | string;

const cleanText = (value?: string | null) => value?.trim() || "";

const appendLines = (
  lines: string[],
  title: string,
  values: Array<string | undefined>
) => {
  const filtered = values.map((value) => cleanText(value)).filter(Boolean);
  if (filtered.length > 0) {
    lines.push(`- ${title}: ${filtered.join(" | ")}`);
  }
};

const hasVisibleCustomItems = (resume: ResumeData, sectionId: string) =>
  (resume.customData[sectionId] || []).some((item) => item.visible !== false);

export const getResumeAssistantSections = (resume: ResumeData) => {
  const orderedSections = [...resume.menuSections].sort((a, b) => a.order - b.order);

  return orderedSections
    .filter((section) => {
      if (!section.enabled) return false;

      switch (section.id) {
        case "basic":
          return true;
        case "education":
          return resume.education.some((item) => item.visible !== false);
        case "experience":
          return resume.experience.some((item) => item.visible !== false);
        case "projects":
          return resume.projects.some((item) => item.visible !== false);
        case "skills":
          return Boolean(cleanText(resume.skillContent));
        case "selfEvaluation":
          return Boolean(cleanText(resume.selfEvaluationContent));
        case "certificates":
          return resume.certificates.length > 0;
        default:
          return hasVisibleCustomItems(resume, section.id);
      }
    })
    .map((section) => ({
      id: section.id,
      title: cleanText(section.title) || section.id,
    }));
};

export const serializeResumeForAI = (
  resume: ResumeData,
  locale = "zh",
  selectedSectionIds?: ResumeAssistantSectionId[]
) => {
  const lines: string[] = [];
  const selected = new Set(
    (selectedSectionIds && selectedSectionIds.length > 0
      ? selectedSectionIds
      : getResumeAssistantSections(resume).map((section) => section.id)
    ).filter(Boolean)
  );
  const title = cleanText(resume.title);
  const basic = resume.basic;

  lines.push(`# ${title || (locale === "en" ? "Resume" : "简历")}`);

  if (selected.has("basic")) {
    lines.push("");
    lines.push("## Basic Info");
    appendLines(lines, "Name", [basic.name]);
    appendLines(lines, "Title", [basic.title]);
    appendLines(lines, "Email", [basic.email]);
    appendLines(lines, "Phone", [basic.phone]);
    appendLines(lines, "Location", [basic.location]);
    appendLines(lines, "Employment Status", [basic.employementStatus]);
    appendLines(lines, "Birth Date", [basic.birthDate]);

    const customFields = basic.customFields
      ?.filter((field) => field.visible !== false)
      .map(
        (field) => `${cleanText(field.label) || "Field"}: ${cleanText(field.value)}`
      )
      .filter((value) => !value.endsWith(": "));
    if (customFields?.length) {
      lines.push("- Custom Fields:");
      customFields.forEach((field) => lines.push(`  - ${field}`));
    }
  }

  if (selected.has("education")) {
    lines.push("");
    lines.push("## Education");
    if (resume.education.length === 0) {
      lines.push("- None");
    } else {
      resume.education
        .filter((item) => item.visible !== false)
        .forEach((item, index) => {
          lines.push(`### Education ${index + 1}`);
          appendLines(lines, "School", [item.school]);
          appendLines(lines, "Major", [item.major]);
          appendLines(lines, "Degree", [item.degree]);
          appendLines(lines, "Dates", [item.startDate, item.endDate]);
          appendLines(lines, "GPA", [item.gpa]);
          appendLines(lines, "Description", [item.description]);
        });
    }
  }

  if (selected.has("experience")) {
    lines.push("");
    lines.push("## Work Experience");
    if (resume.experience.length === 0) {
      lines.push("- None");
    } else {
      resume.experience
        .filter((item) => item.visible !== false)
        .forEach((item, index) => {
          lines.push(`### Experience ${index + 1}`);
          appendLines(lines, "Company", [item.company]);
          appendLines(lines, "Position", [item.position]);
          appendLines(lines, "Dates", [item.date]);
          appendLines(lines, "Details", [item.details]);
        });
    }
  }

  if (selected.has("projects")) {
    lines.push("");
    lines.push("## Projects");
    if (resume.projects.length === 0) {
      lines.push("- None");
    } else {
      resume.projects
        .filter((item) => item.visible !== false)
        .forEach((item, index) => {
          lines.push(`### Project ${index + 1}`);
          appendLines(lines, "Name", [item.name]);
          appendLines(lines, "Role", [item.role]);
          appendLines(lines, "Dates", [item.date]);
          appendLines(lines, "Description", [item.description]);
          appendLines(lines, "Link", [item.linkLabel || item.link]);
        });
    }
  }

  if (selected.has("skills")) {
    lines.push("");
    lines.push("## Skills");
    lines.push(cleanText(resume.skillContent) || "- None");
  }

  if (selected.has("selfEvaluation")) {
    lines.push("");
    lines.push("## Self Evaluation");
    lines.push(cleanText(resume.selfEvaluationContent) || "- None");
  }

  if (selected.has("certificates")) {
    lines.push("");
    lines.push("## Certificates");
    lines.push(
      resume.certificates.length > 0 ? `- ${resume.certificates.length} uploaded` : "- None"
    );
  }

  for (const section of resume.menuSections.sort((a, b) => a.order - b.order)) {
    if (
      ["basic", "education", "experience", "projects", "skills", "selfEvaluation", "certificates"].includes(
        section.id
      )
    ) {
      continue;
    }

    if (!selected.has(section.id)) continue;

    const items = (resume.customData[section.id] || []).filter(
      (item) => item.visible !== false
    );

    lines.push("");
    lines.push(`## ${cleanText(section.title) || section.id}`);

    if (items.length === 0) {
      lines.push("- None");
      continue;
    }

    items.forEach((item, index) => {
      lines.push(`### Item ${index + 1}`);
      appendLines(lines, "Title", [item.title]);
      appendLines(lines, "Subtitle", [item.subtitle]);
      appendLines(lines, "Date Range", [item.dateRange]);
      appendLines(lines, "Description", [item.description]);
    });
  }

  return lines.join("\n");
};
