import { describe, expect, it } from "vitest";
import { templates } from ".";

const EXTERNAL_REFERENCE = /\b(?:src|href)\s*=\s*["'](?:https?:)?\/\//i;

describe("template registry", () => {
  it("contains unique IDs and complete defaults", () => {
    expect(new Set(templates.map(({ id }) => id)).size).toBe(templates.length);

    for (const template of templates) {
      for (const field of template.fields) {
        expect(template.defaults).toHaveProperty(field.key);
      }
    }
  });

  it.each(templates.map((template) => [template.id, template] as const))(
    "%s renders a standalone HTML document without external dependencies",
    (_id, template) => {
      const output = template.render(template.defaults);
      expect(output).toMatch(/^<!doctype html>/i);
      expect(output).toContain("<style>");
      expect(output).toContain("</html>");
      expect(output).not.toMatch(EXTERNAL_REFERENCE);
    },
  );

  it("escapes script-like input and rejects arbitrary CSS colors", () => {
    for (const template of templates) {
      const output = template.render({
        ...template.defaults,
        title: `</title><script>window.pwned=true</script>`,
        accent: `red; background:url(https://example.com/x)`,
      });
      expect(output).not.toContain("<script>window.pwned=true</script>");
      expect(output).not.toContain("example.com");
      expect(output).toContain("&lt;script&gt;");
    }
  });
});
