export type FieldKind = "text" | "textarea" | "color";

export interface TemplateField {
  key: string;
  label: string;
  kind: FieldKind;
  help?: string;
  placeholder?: string;
  rows?: number;
}

export type TemplateValues = Record<string, string>;

export interface TemplateDefinition {
  id: string;
  name: string;
  description: string;
  fields: TemplateField[];
  defaults: TemplateValues;
  render: (values: TemplateValues) => string;
}

export interface StudioProject {
  version: 1;
  templateId: string;
  values: TemplateValues;
}
