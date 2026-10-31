import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const port = 4175;
const server = spawn(process.execPath, [
  "node_modules/vite/bin/vite.js", "preview", "--config", "vite.desktop.config.ts",
  "--host", "127.0.0.1", "--port", String(port), "--strictPort",
], { stdio: ["ignore", "pipe", "pipe"] });
server.stdout.on("data", data => process.stdout.write(data));
server.stderr.on("data", data => process.stderr.write(data));
const origin = "http://127.0.0.1:" + port;
async function ready() {
  for (let attempt = 0; attempt < 70; attempt++) {
    try { if ((await fetch(origin)).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 400));
  }
  throw Error("Preview server was not ready");
}
let browser;
try {
  await ready();
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", error => { errors.push(error.message); console.error("Runtime error:", error.message); });
  page.on("response", response => { const url = response.url(); if (url.includes("scriptblox.com/api/script/") || url.includes("robloxscripts.com/api/v1/scripts")) console.log("API_RESPONSE", response.status(), url); });
  page.on("requestfailed", request => console.log("REQUEST_FAILED", request.failure()?.errorText, request.url()));
  mkdirSync("screenshots", { recursive: true });

  await page.goto(origin, { waitUntil: "networkidle" });
  await page.getByRole("tab", { name: "Discover", exact: true }).click();
  await page.getByRole("heading", { name: "Discover scripts" }).waitFor();
  await page.locator("article.nd-discover-card").first().waitFor({ timeout: 30000 });
  assert.ok(!(await page.getByRole("alert").count()), "ScriptBlox API returned an error");
  await page.screenshot({ path: "screenshots/noethara-discover-scriptblox.png", fullPage: true, animations: "disabled" });
  console.log("PASS ScriptBlox live feed");

  await page.getByRole("combobox", { name: "Script source" }).selectOption("robloxscripts");
  await page.locator("article.nd-discover-card").first().waitFor({ timeout: 30000 });
  assert.ok(!(await page.getByRole("alert").count()), "RobloxScripts API returned an error");
  await page.screenshot({ path: "screenshots/noethara-discover-robloxscripts.png", fullPage: true, animations: "disabled" });
  console.log("PASS RobloxScripts live feed and source switch");

  const searchInput = page.locator('input[aria-label="Find scripts"]');
  console.log("SEARCH_INPUT", {
    visible: await searchInput.isVisible(),
    editable: await searchInput.isEditable(),
    enabled: await searchInput.isEnabled(),
  });
  await page.evaluate(() => { document.querySelector('input[aria-label="Find scripts"]')?.focus(); document.querySelector(".nd-discover-main")?.scrollTo(0, 0); });
  const searchRequest = page.waitForResponse(response => response.url().includes("/api/v1/scripts") &&
    new URL(response.url()).searchParams.get("q") === "blox fruits", { timeout: 25000 });
  await page.keyboard.insertText("blox fruits");
  console.log("TYPED_SEARCH", await searchInput.inputValue());
  await searchRequest;
  await page.waitForFunction(() => document.querySelector(".nd-discover-live")?.textContent?.includes("Live feed") &&
    !!document.querySelector("article.nd-discover-card"), { timeout: 25000 });
  console.log("PASS debounced search");
  await page.evaluate(() => document.querySelector('input[aria-label="Find scripts"]')?.focus());
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("Backspace");
  console.log("CLEARED_SEARCH", await searchInput.inputValue());
  await page.waitForFunction(() => document.querySelector(".nd-discover-live")?.textContent?.includes("Live feed") &&
    !!document.querySelector("article.nd-discover-card"), { timeout: 25000 });

  await page.getByRole("button", { name: "Next page" }).click();
  await page.getByText("Page 2 of", { exact: false }).waitFor({ timeout: 25000 });
  await page.locator("article.nd-discover-card").first().waitFor({ timeout: 25000 });
  console.log("PASS live page navigation");

  await page.getByRole("button", { name: "View script" }).first().click();
  await page.getByRole("dialog", { name: /^Script details/ }).waitFor();
  await page.getByText("Read-only · not executed").waitFor();
  await page.screenshot({ path: "screenshots/noethara-discover-details.png", fullPage: true, animations: "disabled" });
  console.log("PASS script details dialog");
  await page.getByRole("button", { name: "Open in Studio" }).click();
  await page.getByRole("toolbar", { name: "Movable editor action dock" }).waitFor({ timeout: 15000 });
  console.log("PASS open script in editor without executing");
  assert.deepEqual(errors, [], "Discovery frontend produced runtime errors");
  console.log("Live discovery integration tests passed.");
} finally {
  await browser?.close();
  server.kill();
}
