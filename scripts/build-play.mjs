import { build } from "vite";
import { Buffer } from "node:buffer";
import { log } from "node:console";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

// Self-contained output for static hosts and offline sharing. No API, accounts
// or operator drafts are included in the bundle.
const out = resolve("dist/playtest");
const result = await build({
  configFile: false,
  publicDir: false,
  logLevel: "warn",
  resolve: { alias: { "~": resolve("app") } },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  esbuild: { jsx: "automatic" },
  build: {
    target: "es2020",
    write: false,
    cssCodeSplit: false,
    minify: "esbuild",
    rollupOptions: {
      input: resolve("app/play/main.tsx"),
      output: { format: "iife", inlineDynamicImports: true },
    },
  },
});
const js = result.output.find((f) => f.type === "chunk");
const style = result.output.find((f) => f.fileName.endsWith(".css"));
if (!js || !style || result.output.length !== 2) throw new Error("Expected a single script and stylesheet");
const html = `<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content">
<meta name="theme-color" content="#105b49"><meta name="description" content="街巡 · 三条中日双语解谜路线，打开即可试玩。">
<link rel="icon" href="data:,"><title>街巡 · 在线解谜试玩</title>
<style>${
  style.source
}</style></head><body><div id="root"><noscript>请启用 JavaScript · JavaScriptを有効にしてください。</noscript></div>
<script>${js.code.replace(/<\/script/gi, "<\\/script")}</script></body></html>`;
await mkdir(out, { recursive: true });
await writeFile(resolve(out, "index.html"), html);
log("dist/playtest/index.html", Buffer.byteLength(html), "bytes");
