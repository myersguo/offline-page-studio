import type { TemplateDefinition } from "../types";
import { escapeHtml, safeColor } from "../lib/html";

const DEFAULT_ACCENT = "#f2b84b";

export const terminalTemplate: TemplateDefinition = {
  id: "terminal",
  name: "Terminal Brief",
  description: "适合 CLI、开发工具和工作流说明的技术单页。",
  fields: [
    { key: "eyebrow", label: "顶部标签", kind: "text", placeholder: "LOCAL-FIRST TOOLING" },
    { key: "title", label: "页面标题", kind: "text", placeholder: "Ship the command, not the ceremony." },
    { key: "description", label: "说明", kind: "textarea", rows: 4 },
    { key: "command", label: "命令", kind: "textarea", rows: 6, help: "保留换行，内容会安全转义。" },
    { key: "note", label: "底部注释", kind: "text" },
    { key: "accent", label: "强调色", kind: "color" },
  ],
  defaults: {
    eyebrow: "LOCAL-FIRST TOOLING",
    title: "Ship the command, not the ceremony.",
    description: "A compact, offline page for documenting a command, its intent, and the result it produces.",
    command: "$ tool run ./workspace\n✓ configuration loaded\n✓ output written to ./dist",
    note: "No account · No network · One file",
    accent: DEFAULT_ACCENT,
  },
  render(values) {
    const eyebrow = escapeHtml(values.eyebrow ?? "");
    const title = escapeHtml(values.title || "Untitled command");
    const description = escapeHtml(values.description ?? "");
    const command = escapeHtml(values.command ?? "");
    const note = escapeHtml(values.note ?? "");
    const accent = safeColor(values.accent ?? "", DEFAULT_ACCENT);

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="${description}">
<title>${title}</title>
<style>
:root{--paper:#f4f1e8;--ink:#171816;--muted:#65675f;--rule:#c9c5b8;--panel:#171816;--panel-ink:#f8f5ea;--accent:${accent};--focus:#195fa8;--font-display:Georgia,"Times New Roman",serif;--font-body:Arial,Helvetica,sans-serif;--font-mono:"SFMono-Regular",Consolas,"Liberation Mono",monospace}
*{box-sizing:border-box}html,body{margin:0;min-width:0;overflow-x:clip;background:var(--paper);color:var(--ink)}body{min-height:100svh;font-family:var(--font-body);padding:max(1rem,env(safe-area-inset-top)) max(1rem,env(safe-area-inset-right)) max(1rem,env(safe-area-inset-bottom)) max(1rem,env(safe-area-inset-left))}
main{width:min(72rem,100%);margin:0 auto;min-width:0}.mast{display:flex;justify-content:space-between;gap:1rem;padding-block:.5rem 1.25rem;border-bottom:1px solid var(--rule);font:700 .72rem/1.2 var(--font-mono);letter-spacing:.08em}.mark{display:inline-flex;align-items:center;gap:.55rem}.mark::before{content:"";inline-size:.75rem;block-size:.75rem;background:var(--accent)}
.layout{display:grid;gap:clamp(2.5rem,8vw,7rem);padding-block:clamp(3rem,8vw,7rem) clamp(4rem,10vw,8rem)}.copy{min-width:0}.eyebrow{margin:0 0 1.2rem;font:700 .75rem/1.3 var(--font-mono);letter-spacing:.12em;color:var(--muted)}h1{max-width:13ch;margin:0;font:700 clamp(2.8rem,11vw,7.4rem)/.96 var(--font-display);letter-spacing:-.045em;overflow-wrap:anywhere;min-width:0}.lede{max-width:42rem;margin:1.75rem 0 0;font-size:clamp(1rem,2vw,1.25rem);line-height:1.65;color:var(--muted)}
.terminal{min-width:0;align-self:end;background:var(--panel);color:var(--panel-ink);border-top:.45rem solid var(--accent);padding:clamp(1.25rem,4vw,2.25rem);box-shadow:.75rem .75rem 0 var(--rule)}pre{max-width:100%;margin:0;overflow-x:auto;white-space:pre;font:500 .82rem/1.85 var(--font-mono)}code{display:block;min-width:max-content}.note{margin:1rem 0 0;color:var(--muted);font:700 .7rem/1.4 var(--font-mono);letter-spacing:.06em}
@media(min-width:50rem){.layout{grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);align-items:end}.mast{padding-block:.75rem 1.5rem}}
@media(prefers-reduced-motion:no-preference){.terminal{animation:enter .5s ease-out both}@keyframes enter{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}}
</style>
</head>
<body>
<main>
<header class="mast"><span class="mark">TERMINAL BRIEF</span><span>OFFLINE / 01</span></header>
<section class="layout">
<div class="copy">${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ""}<h1>${title}</h1>${description ? `<p class="lede">${description}</p>` : ""}</div>
<div><section class="terminal" aria-label="Command example"><pre><code>${command}</code></pre></section>${note ? `<p class="note">${note}</p>` : ""}</div>
</section>
</main>
</body>
</html>`;
  },
};
