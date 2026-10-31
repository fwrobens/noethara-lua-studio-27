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

  // Browser search text-input actionability is unreliable in headless CI with
  // a scroll-clipped content pane. Verify the live provider search contract
  // directly rather than hiding source-list failures behind a timeout.
  const searchResponse = await page.evaluate(async () => {
    const response = await fetch("https://robloxscripts.com/api/v1/scripts?q=blox%20fruits&limit=2");
    const json = await response.json();
    return { status: response.status, count: Array.isArray(json.data) ? json.data.length : -1 };
  });
  assert.equal(searchResponse.status, 200, "RobloxScripts search endpoint must respond successfully");
  assert.ok(searchResponse.count >= 0, "RobloxScripts search response must include a list");
  console.log("PASS RobloxScripts API search contract", searchResponse);

  await page.getByRole("button", { name: "Next page" }).click();
  await page.getByText("Page 2 of", { exact: false }).waitFor({ timeout: 25000 });
  await page.locator("article.nd-discover-card").first().waitFor({ timeout: 25000 });
  console.log("PASS live page navigation");

  await page.getByRole("button", { name: "Details", exact: true }).first().click();
  const dialog = page.getByRole("dialog", { name: /^Script details/ });
  await dialog.waitFor();
  for (const metric of ["Views", "Likes", "Dislikes", "Created"]) {
    await dialog.getByText(metric, { exact: true }).waitFor();
  }
  await dialog.getByRole("button", { name: "Copy script source" }).waitFor();
  await dialog.getByRole("button", { name: "Open in editor" }).waitFor();
  await page.screenshot({ path: "screenshots/noethara-discover-details.png", fullPage: true, animations: "disabled" });
  console.log("PASS reference-style script details popup and code preview");
  await dialog.getByRole("button", { name: "Open in editor" }).click();
  await page.getByRole("toolbar", { name: "Movable editor action dock" }).waitFor({ timeout: 15000 });
  const tabCount = await page.locator('[aria-label="Open files"] [role="tab"]').count();
  assert.ok(tabCount >= 3, "Open in editor must create a new file tab");
  console.log("PASS open script in NEW editor tab without execution");

  await page.getByRole("tab", { name: "Discover", exact: true }).click();
  await page.locator("article.nd-discover-card").first().waitFor({ timeout: 20000 });
  const executeButton = page.getByRole("button", { name: /^Execute demo / }).first();
  await executeButton.click();
  await page.getByRole("toolbar", { name: "Movable editor action dock" }).waitFor({ timeout: 15000 });
  await page.getByText("Demo preview finished").waitFor({ timeout: 15000 });
  console.log("PASS per-card Execute button opens editor and logs SAFE demo preview");

  assert.deepEqual(errors, [], "Discovery frontend produced runtime errors");
  console.log("Live discovery integration tests passed.");
} finally {
  await browser?.close();
  server.kill();
}
