import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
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
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  mkdirSync("screenshots", { recursive: true });
  const screenshot = async (name) => {
    await page.waitForTimeout(400);
    await page.screenshot({ path: "screenshots/" + name + ".png", fullPage: true, animations: "disabled" });
    console.log("SCREENSHOT:", name);
  };
  const errors = [];
  page.on("pageerror", err => { errors.push(err.stack || err.message); console.error("Page error:", err); });
  await page.goto("http://127.0.0.1:" + port, { waitUntil: "networkidle" });
  await screenshot("01-studio");
  for (const [tab, heading, fileName] of [["Discover", "Discover", "02-discover"], ["Library", "Appearance & Themes", "03-library-appearance"], ["Studio", "WORKSPACE", null]]) {
    await page.getByRole("tab", { name: tab, exact: true }).click();
    await page.getByText(heading, { exact: heading !== "WORKSPACE" }).first().waitFor({ timeout: 10000 });
    assert.ok(!(await page.getByText("This page didn't load").count()), tab + " crashed");
    assert.deepEqual(errors, [], tab + " generated a JavaScript error");
    console.log("PASS navigation:", tab, new URL(page.url()).hash);
    if (fileName) await screenshot(fileName);
  }
  console.log("Desktop navigation smoke test passed.");
  await page.getByRole("tab", { name: "Library", exact: true }).click();
  await page.getByRole("heading", { name: "Appearance & Themes" }).waitFor();
  for (const [name, fileName] of [
    ["General", "04-settings-general"],
    ["Editor", "05-settings-editor"],
    ["Execution", "06-settings-execution"],
    ["Console", "07-settings-console"],
    ["Account", "08-settings-account"],
    ["About", "09-settings-about"],
    ["Saved Scripts", "10-settings-saved-scripts"],
  ]) {
    await page.getByRole("button", { name: name === "Saved Scripts" ? /^Saved Scripts/ : name, exact: name !== "Saved Scripts" }).click();
    assert.deepEqual(errors, [], name + " produced a JavaScript error");
    await screenshot(fileName);
  }
  console.log("All requested page screenshots captured.");
} finally {
  await browser?.close();
  server.kill();
}
