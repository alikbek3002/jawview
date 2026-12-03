// Колода питча JawView: deck.html → docs/pitch/01.png … 12.png (1920×1080), затем PDF, pptx и обзорный лист (pack.py).
// Запуск из корня репо: node docs/pitch/src/build.mjs
// Playwright — из node_modules репо (PW_ROOT, если запускаете из worktree без node_modules).
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, "..");
const root = process.env.PW_ROOT || process.cwd();
const require = createRequire(path.join(root, "package.json"));
const { chromium } = require("playwright");

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(path.join(here, "deck.html")).href, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(500);
const ids = await page.$$eval("section.slide", (els) => els.map((e) => e.id));
for (const id of ids) {
  const out = path.join(outDir, `${id.padStart(2, "0")}.png`);
  await page.locator(`section[id="${id}"]`).screenshot({ path: out });
}
await browser.close();
console.log(`slides: ${ids.length}`);
if (!process.argv.includes("--png-only")) {
  execFileSync("python", ["-P", path.join(here, "pack.py")], { stdio: "inherit" });
}
