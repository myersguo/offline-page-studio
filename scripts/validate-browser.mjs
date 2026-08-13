import { writeFile } from "node:fs/promises";

const CDP_URL = "http://127.0.0.1:9333";
const APP_URL = process.env.APP_URL ?? "http://127.0.0.1:4174/";
const OFFLINE_PATH = "/tmp/offline-page-studio-export.html";
const widths = [320, 375, 414, 768, 1280];

async function createPage(url) {
  const response = await fetch(`${CDP_URL}/json/new?${encodeURIComponent(url)}`, {
    method: "PUT",
  });
  if (!response.ok) throw new Error(`Unable to create CDP page: ${response.status}`);
  return response.json();
}

function connect(webSocketDebuggerUrl) {
  const socket = new WebSocket(webSocketDebuggerUrl);
  let nextId = 0;
  const pending = new Map();
  const listeners = new Map();

  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const request = pending.get(message.id);
      if (!request) return;
      pending.delete(message.id);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
      return;
    }
    for (const listener of listeners.get(message.method) ?? []) listener(message.params);
  });

  return {
    ready: new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", reject, { once: true });
    }),
    send(method, params = {}) {
      const id = ++nextId;
      socket.send(JSON.stringify({ id, method, params }));
      return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
    },
    on(method, listener) {
      const current = listeners.get(method) ?? [];
      current.push(listener);
      listeners.set(method, current);
    },
    close() {
      socket.close();
    },
  };
}

async function waitForLoad(client) {
  await new Promise((resolve) => setTimeout(resolve, 250));
}

async function waitForApp(client) {
  const result = await client.send("Runtime.evaluate", {
    expression: `(async () => {
      const deadline = Date.now() + 5000;
      while (Date.now() < deadline) {
        const iframe = document.querySelector("iframe");
        if (
          document.querySelectorAll(".template-choice").length >= 2 &&
          iframe?.getAttribute("srcdoc")?.startsWith("<!doctype html>")
        ) {
          return true;
        }
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      return false;
    })()`,
    returnByValue: true,
    awaitPromise: true,
  });
  if (!result.result.value) throw new Error("React app did not mount within 5 seconds");
}

async function evaluate(client, expression, contextId) {
  const result = await client.send("Runtime.evaluate", {
    expression,
    contextId,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text ?? "Runtime evaluation failed");
  }
  return result.result.value;
}

const page = await createPage("about:blank");
const client = connect(page.webSocketDebuggerUrl);
await client.ready;

const errors = [];
const requests = [];
client.on("Runtime.exceptionThrown", ({ exceptionDetails }) => {
  errors.push(exceptionDetails.text ?? "Uncaught exception");
});
client.on("Log.entryAdded", ({ entry }) => {
  if (entry.level === "error") errors.push(entry.text);
});
client.on("Network.requestWillBeSent", ({ request }) => requests.push(request.url));

await client.send("Page.enable");
await client.send("Runtime.enable");
await client.send("Log.enable");
await client.send("Network.enable");

const results = [];
const exportedPages = [];

for (const width of widths) {
  await client.send("Emulation.setDeviceMetricsOverride", {
    width,
    height: 900,
    deviceScaleFactor: 1,
    mobile: width < 768,
  });
  await client.send("Page.navigate", { url: APP_URL });
  await waitForLoad(client);
  await waitForApp(client);

  const host = await evaluate(
    client,
    `(() => {
      const buttons = [...document.querySelectorAll("button")];
      const iframe = document.querySelector("iframe");
      return {
        title: document.title,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        wrappedButtons: buttons.filter((button) => {
          const style = getComputedStyle(button);
          return style.whiteSpace !== "nowrap" || button.scrollWidth > button.clientWidth + 1;
        }).map((button) => button.textContent.trim()),
        iframeSource: iframe?.getAttribute("srcdoc") ?? "",
        templateCount: document.querySelectorAll(".template-choice").length,
      };
    })()`,
  );

  if (width === 375) {
    exportedPages.push({ template: "terminal", html: host.iframeSource });
    await evaluate(
      client,
      `(() => {
        const choice = [...document.querySelectorAll(".template-choice")].find((button) =>
          button.textContent.includes("Field Note")
        );
        if (!choice) return false;
        choice.click();
        return true;
      })()`,
    );
    await new Promise((resolve) => setTimeout(resolve, 100));
    const secondTemplateSource = await evaluate(
      client,
      `document.querySelector("iframe")?.getAttribute("srcdoc") ?? ""`,
    );
    exportedPages.push({ template: "field-note", html: secondTemplateSource });
  }
  results.push({
    width,
    hostOverflow: host.overflow,
    wrappedButtons: host.wrappedButtons,
    templateCount: host.templateCount,
  });
}

if (
  exportedPages.length !== 2 ||
  exportedPages.some(({ html }) => !html.startsWith("<!doctype html>"))
) {
  throw new Error("Preview did not expose both complete template documents");
}

const offlineResults = [];
requests.length = 0;
for (const pageToValidate of exportedPages) {
  const offlinePath = OFFLINE_PATH.replace(".html", `-${pageToValidate.template}.html`);
  await writeFile(offlinePath, pageToValidate.html, "utf8");
  for (const width of widths) {
    await client.send("Emulation.setDeviceMetricsOverride", {
      width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: width < 768,
    });
    await client.send("Page.navigate", { url: `file://${offlinePath}` });
    await waitForLoad(client);
    offlineResults.push({
      template: pageToValidate.template,
      width,
      ...(await evaluate(
        client,
        `({
          title: document.title,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          readyState: document.readyState,
          externalResources: [...document.querySelectorAll("[src],[href]")].some((node) => {
            const value = node.getAttribute("src") || node.getAttribute("href") || "";
            return /^(?:https?:)?\\/\\//i.test(value);
          }),
        })`,
      )),
    });
  }
}

const invalidResults = results.filter(
  (result) =>
    result.hostOverflow > 0 ||
    result.wrappedButtons.length > 0 ||
    result.templateCount < 2,
);
const invalidOfflineResults = offlineResults.filter(
  (result) =>
    result.overflow > 0 ||
    result.readyState !== "complete" ||
    result.externalResources,
);
const externalOfflineRequests = requests.filter(
  (url) => !url.startsWith("file://") && !url.startsWith("data:"),
);

console.log(
  JSON.stringify(
    {
      appUrl: APP_URL,
      results,
      offline: {
        pathPattern: OFFLINE_PATH.replace(".html", "-<template>.html"),
        results: offlineResults,
        externalRequests: externalOfflineRequests,
      },
      runtimeErrors: errors,
    },
    null,
    2,
  ),
);

client.close();

if (
  invalidResults.length > 0 ||
  invalidOfflineResults.length > 0 ||
  externalOfflineRequests.length > 0 ||
  errors.length > 0
) {
  process.exitCode = 1;
}
