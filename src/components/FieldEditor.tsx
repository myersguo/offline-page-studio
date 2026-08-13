import type { TemplateField, TemplateValues } from "../types";

interface FieldEditorProps {
  fields: TemplateField[];
  values: TemplateValues;
  onChange: (key: string, value: string) => void;
}

export function FieldEditor({ fields, values, onChange }: FieldEditorProps) {
  return (
    <div className="field-list">
      {fields.map((field) => {
        const id = `field-${field.key}`;
        const commonProps = {
          id,
          name: field.key,
          value: values[field.key] ?? "",
          placeholder: field.placeholder,
          onChange: (
            event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
          ) => onChange(field.key, event.target.value),
        };

        return (
          <div className="field" key={field.key}>
            <label htmlFor={id}>{field.label}</label>
            {field.kind === "textarea" ? (
              <textarea {...commonProps} rows={field.rows ?? 5} />
            ) : (
              <input {...commonProps} type={field.kind} />
            )}
            <span className="field__help">{field.help ?? "\u00a0"}</span>
          </div>
        );
      })}
    </div>
  );
}
