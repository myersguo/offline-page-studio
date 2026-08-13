import type { TemplateDefinition } from "../types";
import { escapeHtml, safeColor } from "../lib/html";

const DEFAULT_ACCENT = "#d45235";

export const fieldNoteTemplate: TemplateDefinition = {
  id: "field-note",
  name: "Field Note",
  description: "适合公告、活动说明和轻量产品介绍的编辑式单页。",
  fields: [
    { key: "issue", label: "期号 / 日期", kind: "text", placeholder: "ISSUE 01 · 2026" },
    { key: "title", label: "标题", kind: "text" },
    { key: "summary", label: "摘要", kind: "textarea", rows: 4 },
    { key: "details", label: "正文", kind: "textarea", rows: 8, help: "空行会保留为段落分隔。" },
    { key: "signature", label: "署名", kind: "text" },
    { key: "accent", label: "强调色", kind: "color" },
  ],
  defaults: {
    issue: "ISSUE 01 · FIELD NOTES",
    title: "Make room for the work that matters.",
    summary: "A focused one-page note with enough structure to explain an idea without turning it into a pitch deck.",
    details:
      "Start with a clear statement. Keep the supporting detail concrete and let the page breathe.\n\nThis template is intentionally self-contained: the exported document carries its own styles and needs no network connection.",
    signature: "Published locally",
    accent: DEFAULT_ACCENT,
  },
  render(values) {
    const issue = escapeHtml(values.issue ?? "");
    const title = escapeHtml(values.title || "Untitled note");
    const summary = escapeHtml(values.summary ?? "");
    const detailParagraphs = (values.details ?? "")
      .split(/\n\s*\n/)
      .filter(Boolean)
      .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`)
      .join("");
    const signature = escapeHtml(values.signature ?? "");
    const accent = safeColor(values.accent ?? "", DEFAULT_ACCENT);

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="${summary}">
<title>${title}</title>
<style>
:root{--paper:#f7f2e8;--paper-2:#ece4d5;--ink:#1b1c19;--muted:#66665f;--rule:#bab3a7;--accent:${accent};--accent-ink:#fffaf0;--font-display:Georgia,"Times New Roman",serif;--font-body:Arial,Helvetica,sans-serif;--font-mono:"SFMono-Regular",Consolas,monospace}
*{box-sizing:border-box}html,body{margin:0;min-width:0;overflow-x:clip;background:var(--paper);color:var(--ink)}body{font-family:var(--font-body);padding:max(1rem,env(safe-area-inset-top)) max(1rem,env(safe-area-inset-right)) max(1rem,env(safe-area-inset-bottom)) max(1rem,env(safe-area-inset-left))}
article{width:min(68rem,100%);margin:0 auto}.topline{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.75rem;padding-block:.75rem 1.25rem;border-bottom:1px solid var(--ink);font:700 .72rem/1.3 var(--font-mono);letter-spacing:.08em}.issue{color:var(--accent)}
.hero{padding-block:clamp(3rem,10vw,8rem) clamp(4rem,13vw,10rem)}h1{max-width:12ch;margin:0;font:700 clamp(3rem,12vw,8.5rem)/.94 var(--font-display);letter-spacing:-.055em;overflow-wrap:anywhere;min-width:0}.summary{max-width:44rem;margin:2rem 0 0;font-size:clamp(1.1rem,2.5vw,1.55rem);line-height:1.5;color:var(--muted)}
.body{display:grid;gap:2rem;padding-block:2rem 5rem;border-top:1px solid var(--ink)}.body-label{font:700 .72rem/1.3 var(--font-mono);letter-spacing:.08em}.body-copy{min-width:0}.body-copy p{max-width:42rem;margin:0 0 1.35rem;font:400 clamp(1rem,2vw,1.18rem)/1.75 var(--font-body)}.signature{display:inline-block;margin-top:1rem;padding:.7rem .9rem;background:var(--accent);color:var(--accent-ink);font:700 .72rem/1 var(--font-mono);white-space:nowrap}
@media(min-width:48rem){.body{grid-template-columns:minmax(0,.35fr) minmax(0,1fr);gap:4rem}.topline{padding-block:1rem 1.5rem}}
</style>
</head>
<body>
<article>
<header class="topline"><span class="issue">${issue || "FIELD NOTE"}</span><span>ONE PAGE / OFFLINE</span></header>
<section class="hero"><h1>${title}</h1>${summary ? `<p class="summary">${summary}</p>` : ""}</section>
<section class="body"><div class="body-label">THE NOTE</div><div class="body-copy">${detailParagraphs}${signature ? `<span class="signature">${signature}</span>` : ""}</div></section>
</article>
</body>
</html>`;
  },
};
