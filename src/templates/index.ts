import type { TemplateDefinition } from "../types";
import { fieldNoteTemplate } from "./fieldNote";
import { terminalTemplate } from "./terminal";

export const templates = [terminalTemplate, fieldNoteTemplate] satisfies TemplateDefinition[];

export const templateRegistry = new Map(
  templates.map((template) => [template.id, template] as const),
);

export const defaultTemplate = templates[0];

export function getTemplate(templateId: string): TemplateDefinition {
  return templateRegistry.get(templateId) ?? defaultTemplate;
}
