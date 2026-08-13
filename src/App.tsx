import { useMemo, useRef, useState } from "react";
import { FieldEditor } from "./components/FieldEditor";
import { downloadText, safeFilename } from "./lib/html";
import { defaultTemplate, getTemplate, templates } from "./templates";
import type { StudioProject, TemplateValues } from "./types";

type ViewMode = "preview" | "source";
type Notice = { tone: "success" | "error"; text: string } | null;

function cloneDefaults(values: TemplateValues): TemplateValues {
  return { ...values };
}

function isStudioProject(value: unknown): value is StudioProject {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<StudioProject>;
  return (
    candidate.version === 1 &&
    typeof candidate.templateId === "string" &&
    !!candidate.values &&
    typeof candidate.values === "object" &&
    !Array.isArray(candidate.values) &&
    Object.values(candidate.values).every((fieldValue) => typeof fieldValue === "string")
  );
}

export default function App() {
  const [templateId, setTemplateId] = useState(defaultTemplate.id);
  const [values, setValues] = useState<TemplateValues>(() =>
    cloneDefaults(defaultTemplate.defaults),
  );
  const [viewMode, setViewMode] = useState<ViewMode>("preview");
  const [notice, setNotice] = useState<Notice>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const template = getTemplate(templateId);
  const generatedHtml = useMemo(() => template.render(values), [template, values]);

  function showNotice(nextNotice: NonNullable<Notice>) {
    setNotice(nextNotice);
    window.setTimeout(() => {
      setNotice((current) => (current?.text === nextNotice.text ? null : current));
    }, 2600);
  }

  function selectTemplate(nextTemplateId: string) {
    const nextTemplate = getTemplate(nextTemplateId);
    setTemplateId(nextTemplate.id);
    setValues(cloneDefaults(nextTemplate.defaults));
    setNotice(null);
  }

  function resetTemplate() {
    setValues(cloneDefaults(template.defaults));
    showNotice({ tone: "success", text: "已恢复当前模板示例" });
  }

  async function copyHtml() {
    try {
      await navigator.clipboard.writeText(generatedHtml);
      showNotice({ tone: "success", text: "HTML 源码已复制" });
    } catch {
      showNotice({ tone: "error", text: "复制失败，请从源码视图手动复制" });
    }
  }

  function exportHtml() {
    downloadText(
      safeFilename(values.title || template.name),
      generatedHtml,
      "text/html;charset=utf-8",
    );
    showNotice({ tone: "success", text: "独立 HTML 已下载" });
  }

  function exportProject() {
    const project: StudioProject = { version: 1, templateId, values };
    downloadText(
      "offline-page-project.json",
      JSON.stringify(project, null, 2),
      "application/json;charset=utf-8",
    );
    showNotice({ tone: "success", text: "项目配置已下载" });
  }

  async function importProject(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const project: unknown = JSON.parse(await file.text());
      if (!isStudioProject(project) || !templates.some(({ id }) => id === project.templateId)) {
        throw new Error("Invalid project");
      }
      const importedTemplate = getTemplate(project.templateId);
      setTemplateId(importedTemplate.id);
      setValues({ ...importedTemplate.defaults, ...project.values });
      showNotice({ tone: "success", text: "项目配置已导入" });
    } catch {
      showNotice({ tone: "error", text: "无法导入：文件不是有效的 Studio 项目" });
    }
  }

  return (
    <main className="studio">
      <header className="studio-header">
        <div className="brand">
          <span className="brand__index">OPS / 01</span>
          <div>
            <p className="brand__kicker">OFFLINE PAGE STUDIO</p>
            <h1>模板可扩展，交付仍是一个文件。</h1>
          </div>
        </div>
        <div className="header-actions">
          <button className="button button--quiet" type="button" onClick={exportProject}>
            导出项目
          </button>
          <button
            className="button button--quiet"
            type="button"
            onClick={() => importRef.current?.click()}
          >
            导入项目
          </button>
          <input
            ref={importRef}
            className="visually-hidden"
            type="file"
            accept="application/json,.json"
            onChange={importProject}
          />
          <button className="button button--primary" type="button" onClick={exportHtml}>
            下载 HTML
          </button>
        </div>
      </header>

      <section className="workspace" aria-label="页面模板编辑器">
        <aside className="template-rail" aria-label="模板">
          <p className="rail-label">模板</p>
          <div className="template-list">
            {templates.map((item, index) => (
              <button
                className="template-choice"
                data-active={item.id === templateId}
                key={item.id}
                type="button"
                onClick={() => selectTemplate(item.id)}
                aria-pressed={item.id === templateId}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{item.name}</strong>
                <small>{item.description}</small>
              </button>
            ))}
          </div>
          <div className="rail-note">
            <strong>新增模板</strong>
            <p>
              在 <code>src/templates/</code> 实现一个定义，再加入注册表即可。
            </p>
          </div>
        </aside>

        <section className="editor">
          <div className="panel-heading">
            <div>
              <p className="panel-heading__label">内容</p>
              <h2>{template.name}</h2>
            </div>
            <button className="text-action" type="button" onClick={resetTemplate}>
              恢复示例
            </button>
          </div>
          <FieldEditor
            fields={template.fields}
            values={values}
            onChange={(key, value) =>
              setValues((current) => ({ ...current, [key]: value }))
            }
          />
        </section>

        <section className="output">
          <div className="output-toolbar">
            <div className="mode-switch" role="tablist" aria-label="输出视图">
              <button
                role="tab"
                type="button"
                aria-selected={viewMode === "preview"}
                onClick={() => setViewMode("preview")}
              >
                预览
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={viewMode === "source"}
                onClick={() => setViewMode("source")}
              >
                源码
              </button>
            </div>
            <button className="text-action" type="button" onClick={copyHtml}>
              复制源码
            </button>
          </div>

          <div className="output-frame">
            {viewMode === "preview" ? (
              <iframe
                title="生成页面预览"
                srcDoc={generatedHtml}
                sandbox=""
                data-testid="preview"
              />
            ) : (
              <textarea
                className="source-view"
                aria-label="生成的 HTML 源码"
                value={generatedHtml}
                readOnly
                spellCheck={false}
              />
            )}
          </div>
          <footer className="output-meta">
            <span>单文件</span>
            <span>零外链</span>
            <span>{new Blob([generatedHtml]).size.toLocaleString()} bytes</span>
          </footer>
        </section>
      </section>

      <div
        className="notice"
        data-visible={Boolean(notice)}
        data-tone={notice?.tone}
        role="status"
        aria-live="polite"
      >
        {notice?.text}
      </div>
    </main>
  );
}
