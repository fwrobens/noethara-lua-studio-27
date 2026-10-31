import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const port = 4173;
const server = spawn(process.execPath, [
  "node_modules/vite/bin/vite.js", "preview", "--config", "vite.desktop.config.ts",
  "--host", "127.0.0.1", "--port", String(port), "--strictPort",
], { stdio: ["ignore", "pipe", "pipe"] });
server.stdout.on("data", data => process.stdout.write(data));
server.stderr.on("data", data => process.stderr.write(data));
async function ready() {
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch("http://127.0.0.1:" + port)).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 350));
  }
  throw Error("Preview did not start");
}
let browser;
try {
  await ready();
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("http://127.0.0.1:" + port, { waitUntil: "networkidle" });
  await page.getByRole("toolbar", { name: "Movable editor action dock" }).waitFor();
  mkdirSync("screenshots", { recursive: true });
  await page.getByRole("button", { name: "Attach demo client" }).click();
  await page.getByText("1 attached").waitFor();
  await page.getByRole("button", { name: "Execute demo script" }).click();
  await page.getByText("Demo completed • no code was executed on a client").waitFor();
  await page.waitForTimeout(620);
  await page.screenshot({ path: "screenshots/noethara-dock-preview-1280.png", fullPage: true, animations: "disabled" });
  console.log("SCREENSHOT desktop 1280x800");

  const handle = page.getByRole("button", { name: "Drag floating dock" });
  const dock = page.getByRole("toolbar", { name: "Movable editor action dock" });
  const start = await dock.boundingBox();
  const hb = await handle.boundingBox();
  assert.ok(start && hb, "Dock and drag handle must be visible");
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await page.mouse.down();
  await page.mouse.move(hb.x + hb.width / 2 - 120, hb.y + hb.height / 2 - 105, { steps: 15 });
  await page.mouse.up();
  const end = await dock.boundingBox();
  assert.ok(end && (Math.abs(end.x - start.x) > 30 || Math.abs(end.y - start.y) > 30), "Floating dock did not move");
  const bounds = await page.locator(".nd-editor-stage").boundingBox();
  assert.ok(bounds && end.x >= bounds.x - 2 && end.y >= bounds.y - 2 &&
    end.x + end.width <= bounds.x + bounds.width + 2 &&
    end.y + end.height <= bounds.y + bounds.height + 2, "Dock escaped editor constraints");
  console.log("PASS dock draggable within editor bounds");
  await page.screenshot({ path: "screenshots/noethara-dock-dragged.png", fullPage: true, animations: "disabled" });

  await page.setViewportSize({ width: 980, height: 680 });
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Attach demo client" }).click();
  await page.getByRole("button", { name: "Execute demo script" }).click();
  await page.waitForTimeout(620);
  await page.screenshot({ path: "screenshots/noethara-dock-preview-980.png", fullPage: true, animations: "disabled" });
  console.log("SCREENSHOT compact desktop 980x680");

  const data = Buffer.from("print('import test')", "utf8");
  const chooserPromise = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Import Lua script" }).click();
  const chooser = await chooserPromise;
  await chooser.setFiles({ name: "sample.lua", mimeType: "text/plain", buffer: data });
  await page.waitForTimeout(750);
  console.log("IMPORT DEBUG", JSON.stringify(await page.locator('[aria-label="Open files"] [role="tab"]').evaluateAll(nodes => nodes.map(node => node.getAttribute("aria-label")))));
  console.log("IMPORT DEBUG console entry", await page.getByText("Imported sample.lua into workspace").count());
  await page.locator('[aria-label="Open files"] [role="tab"][aria-label="sample.lua"]').waitFor({ state: "attached", timeout: 10000 });
  console.log("PASS import Lua file from disk");

  await page.getByRole("tab", { name: "Discover", exact: true }).click();
  await page.getByRole("heading", { name: "Discover" }).waitFor();
  await page.getByRole("tab", { name: "Library", exact: true }).click();
  await page.getByRole("heading", { name: "Appearance & Themes" }).waitFor();
  await page.getByRole("tab", { name: "Studio", exact: true }).click();
  await page.getByRole("toolbar", { name: "Movable editor action dock" }).waitFor();
  assert.deepEqual(errors, [], "JavaScript errors occurred in preview");
  console.log("PASS navigation Studio / Discover / Library and no runtime JS errors");
} finally {
  await browser?.close();
  server.kill();
}
