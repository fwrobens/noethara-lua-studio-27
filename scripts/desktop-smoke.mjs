import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const port = 4173;
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "preview", "--config", "vite.desktop.config.ts", "--host", "127.0.0.1", "--port", String(port), "--strictPort"], { stdio: ["ignore", "pipe", "pipe"] });
server.stdout.on("data", d => process.stdout.write(d));
server.stderr.on("data", d => process.stderr.write(d));
async function ready() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch("http://127.0.0.1:" + port);
      if (res.ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw Error("Vite preview did not start");
}
let browser;
try {
  await ready();
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 980, height: 680 } });
  const errors = [];
  page.on("pageerror", err => { errors.push(err.stack || err.message); console.error("Page error:", err); });
  await page.goto("http://127.0.0.1:" + port, { waitUntil: "networkidle" });
  for (const [tab, heading] of [["Discover", "Discover"], ["Library", "Appearance & Themes"], ["Studio", "WORKSPACE"]]) {
    await page.getByRole("tab", { name: tab, exact: true }).click();
    await page.getByText(heading, { exact: heading !== "WORKSPACE" }).first().waitFor({ timeout: 10000 });
    assert.ok(!(await page.getByText("This page didn't load").count()), tab + " crashed");
    assert.deepEqual(errors, [], tab + " generated a JavaScript error");
    console.log("PASS navigation:", tab, new URL(page.url()).hash);
  }
  console.log("Desktop navigation smoke test passed.");
} finally {
  await browser?.close();
  server.kill();
}
