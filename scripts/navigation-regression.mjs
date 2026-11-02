import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const port = 4187;
const origin = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "preview", "--config", "vite.desktop.config.ts", "--host", "127.0.0.1", "--port", String(port), "--strictPort"], { stdio: ["ignore", "pipe", "pipe"] });
server.stdout.on("data", b => process.stdout.write(b));
server.stderr.on("data", b => process.stderr.write(b));

const waitForServer = async () => {
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(origin)).ok) return; } catch {}
    await new Promise(r => setTimeout(r, 300));
  }
  throw Error("Vite desktop preview never started");
};

let browser;
try {
  await waitForServer();
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1130, height: 720 }, reducedMotion: "no-preference" });
  const errors = [];
  page.on("pageerror", err => { errors.push(err.stack ?? err.message); console.error("BROWSER PAGE ERROR",err.stack ?? err.message); });
  page.on("console", msg => { if (msg.type() === "error" || msg.type() === "warn") console.error("BROWSER",msg.type(),msg.text()); });
  page.on("crash", () => console.error("BROWSER PAGE CRASHED"));
  page.setDefaultTimeout(12000);
  await page.goto(origin, { waitUntil: "domcontentloaded" });
  mkdirSync("screenshots", { recursive: true });
  await page.screenshot({ path: "screenshots/00-before-click.png", animations: "disabled" });
  console.log("CLICK: active welcome.lua tab");
  await page.getByRole("tab", { name: "welcome.lua", exact: true }).click({ timeout: 6000 });
  console.log("CLICK: inactive main.lua tab");
  await page.getByRole("tab", { name: "main.lua", exact: true }).click({ timeout: 6000 });
  console.log("AFTER MAIN CLICK URL", page.url());
  console.log("AFTER MAIN CLICK TABS", await page.locator('[role="tab"]').evaluateAll(els => els.map(el => ({ label: el.getAttribute('aria-label'), selected: el.getAttribute('aria-selected') }))));
  console.log("AFTER MAIN CLICK BODY", (await page.locator("body").innerText()).slice(0, 1300));
  await page.screenshot({ path: "screenshots/01-after-main-click.png", animations: "disabled" });
  await assert.equal(await page.getByRole("textbox", { name: "Code editor" }).count(), 1);
  await page.getByRole("tab", { name: "welcome.lua", exact: true }).click();

  // Persist a new script while switching main tabs, theme controls and settings pages.
  await page.getByRole("textbox", { name: "Code editor" }).fill('print("Saved across pages")');
  for (let i = 0; i < 5; i++) {
    await page.getByRole("tab", { name: "Library", exact: true }).click();
    await page.getByRole("heading", { name: "Appearance & Themes" }).waitFor();
    await page.getByRole("button", { name: "General", exact: true }).click();
    await page.getByText("Discord Rich Presence").waitFor();
    await page.getByRole("button", { name: "Editor", exact: true }).click();
    await page.getByRole("heading", { name: "Editor Preferences" }).waitFor();
    await page.getByRole("button", { name: "Appearance", exact: true }).click();
    await page.getByRole("heading", { name: "Appearance & Themes" }).waitFor();
    await page.getByRole("tab", { name: "Studio", exact: true }).click();
    await page.getByRole("textbox", { name: "Code editor" }).waitFor();
    await page.getByRole("tab", { name: "main.lua", exact: true }).click();
    await page.getByRole("tab", { name: "welcome.lua", exact: true }).click();
    assert.equal(await page.getByRole("textbox", { name: "Code editor" }).inputValue(), 'print("Saved across pages")');
  }
  // A refresh must recover the edited tab, not silently discard the workspace.
  await page.waitForTimeout(700);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("textbox", { name: "Code editor" }).waitFor();
  assert.equal(await page.getByRole("textbox", { name: "Code editor" }).inputValue(), 'print("Saved across pages")');
  await page.getByRole("tab", { name: "Discover", exact: true }).click();
  await page.getByRole("tab", { name: "Studio", exact: true }).click();
  await page.getByRole("textbox", { name: "Code editor" }).waitFor();
  assert.deepEqual(errors, [], "Uncaught browser errors during rapid navigation");
  mkdirSync("screenshots", { recursive: true });
  await page.screenshot({ path: "screenshots/noethara-rounded-stable.png", animations: "disabled" });
  console.log("PASS: 5 navigation loops, editor tab switches, settings, workspace recovery, screenshot and JS errors");
} finally {
  await browser?.close();
  server.kill();
}
