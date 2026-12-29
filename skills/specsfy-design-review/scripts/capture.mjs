#!/usr/bin/env node
/**
 * Captura uma página com o Playwright do projeto, um PNG por viewport e tema
 * em `.specsfy/visual/<name>/`. O manifesto registra overflow, erros de console
 * e da página, imagens incompletas e altura do documento por captura.
 *
 *   node .agents/skills/specsfy-design-review/scripts/capture.mjs <url> \
 *     --viewport mobile,tablet,desktop,wide --theme light,dark --name orders-r1
 *
 * Options: --viewport <names or WxH>, --theme light|dark (comma list),
 * --reduced-motion, --fold (only the first screen), --name <folder>,
 * --project <dir>, --executable-path <file> (precedência sobre a variável
 * PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH). Não procura navegadores no sistema.
 * Exit codes: 0 captured, 2 wrong usage, 3 Playwright or its
 * browser missing, 5 page unreachable, 10 captured with horizontal overflow.
 */
import { mkdirSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Named viewports, the widths every design skill verifies. */
export const VIEWPORTS = { mobile: [390, 844], tablet: [820, 1180], desktop: [1440, 900], wide: [1920, 1080] };
const THEMES = ["light", "dark"];

/** Lê argumentos e o navegador explícito. A flag prevalece sobre a variável. */
export function parseArguments(argv) {
  const options = { url: undefined, viewports: ["mobile", "desktop"], themes: ["light"], reducedMotion: false, fold: false, name: "capture", project: process.cwd(), executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined };
  const values = { "--viewport": "viewports", "--theme": "themes", "--name": "name", "--project": "project", "--executable-path": "executablePath" };
  for (let i = 0; i < argv.length; i += 1) {
    const argument = argv[i];
    if (argument === "--reduced-motion") options.reducedMotion = true;
    else if (argument === "--fold") options.fold = true;
    else if (argument in values) {
      const value = argv[i + 1];
      if (!value || value.startsWith("--")) throw new Error(`${argument} needs a value`);
      options[values[argument]] = ["--viewport", "--theme"].includes(argument) ? value.split(",") : value;
      i += 1;
    } else if (argument.startsWith("--") || options.url) throw new Error(`unknown argument: ${argument}`);
    else options.url = argument;
  }
  if (!/^https?:\/\//u.test(options.url ?? "")) throw new Error("give the page address, such as http://localhost:5173/orders");
  if (!/^[a-z0-9][a-z0-9._-]*$/iu.test(options.name)) throw new Error("--name accepts letters, numbers, dot, dash and underscore");
  const theme = options.themes.find((item) => !THEMES.includes(item));
  if (theme) throw new Error(`unknown theme: ${theme}; use ${THEMES.join(" or ")}`);
  options.viewports = options.viewports.map((label) => {
    const size = VIEWPORTS[label] ?? /^(\d{2,5})x(\d{2,5})$/u.exec(label)?.slice(1).map(Number);
    if (!size) throw new Error(`unknown viewport: ${label}; use ${Object.keys(VIEWPORTS).join(", ")} or WIDTHxHEIGHT`);
    return { label, width: size[0], height: size[1] };
  });
  return options;
}

/** Loads Playwright from the project, never from a global install. */
function loadPlaywright(project) {
  const require = createRequire(join(project, "package.json"));
  for (const name of ["playwright", "@playwright/test", "playwright-core"]) {
    try { return require(name).chromium; } catch { /* try the next package */ }
  }
  return undefined;
}

async function main() {
  let options;
  try { options = parseArguments(process.argv.slice(2)); } catch (error) { console.error(`error: ${error.message}`); return 2; }
  const project = resolve(options.project);
  if (options.executablePath) {
    options.executablePath = resolve(options.executablePath);
    try {
      if (!statSync(options.executablePath).isFile()) throw new Error("not a file");
    } catch {
      console.error(`error: browser executable is not an existing file: ${options.executablePath}`);
      return 2;
    }
  }
  const install = "run in the project: npm install --save-dev playwright && npx playwright install chromium";
  const browserHelp = `${install}; or point to an existing browser with --executable-path <file> or PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`;
  const chromium = loadPlaywright(project);
  if (!chromium) { console.error(`error: Playwright is not installed; ${install}`); return 3; }
  let browser;
  try { browser = await chromium.launch(options.executablePath ? { executablePath: options.executablePath } : {}); } catch (error) { console.error(`error: the browser did not start; ${browserHelp}\n${error.message.split("\n")[0]}`); return 3; }
  const folder = join(project, ".specsfy", "visual", options.name);
  mkdirSync(folder, { recursive: true });
  const captures = [];
  try {
    for (const theme of options.themes) for (const viewport of options.viewports) {
      const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, colorScheme: theme, reducedMotion: options.reducedMotion ? "reduce" : "no-preference" });
      const page = await context.newPage();
      const consoleErrors = [];
      const pageErrors = [];
      page.on("console", (message) => { if (message.type() === "error") consoleErrors.push(message.text()); });
      page.on("pageerror", (error) => pageErrors.push(error.message));
      try {
        const response = await page.goto(options.url, { waitUntil: "load", timeout: 30_000 });
        if (response && response.status() >= 400) throw new Error(`HTTP ${response.status()}`);
      } catch (error) { console.error(`error: ${options.url}: ${error.message.split("\n")[0]}`); return 5; }
      await page.evaluate((mode) => {
        document.documentElement.classList.toggle("dark", mode === "dark");
        document.documentElement.dataset.theme = mode;
        document.documentElement.style.colorScheme = mode;
      }, theme);
      // Walks the page once so lazy images and scroll reveals are in place.
      if (!options.fold) await page.evaluate(async () => {
        for (let y = 0, steps = 0; y < document.documentElement.scrollHeight && steps < 60; y += innerHeight, steps += 1) {
          scrollTo(0, y);
          await new Promise((done) => setTimeout(done, 60));
        }
        scrollTo(0, 0);
      });
      // A page that polls never goes idle; the capture proceeds after 3 s.
      await page.waitForLoadState("networkidle", { timeout: 3_000 }).catch(() => undefined);
      const { extra, documentHeight, unfinishedImages } = await page.evaluate(() => ({
        extra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        documentHeight: document.documentElement.scrollHeight,
        unfinishedImages: [...document.images].filter((image) => !image.complete || image.naturalWidth === 0).map((image) => image.currentSrc || image.src),
      }));
      const file = join(folder, `${viewport.label}-${theme}${options.reducedMotion ? "-reduced" : ""}.png`);
      await page.screenshot({ path: file, fullPage: !options.fold });
      captures.push({ file: relative(folder, file), viewport: viewport.label, width: viewport.width, height: viewport.height, theme, reducedMotion: options.reducedMotion, fold: options.fold, overflowX: extra > 0, overflowPixels: Math.max(extra, 0), documentHeight, unfinishedImages, consoleErrors, pageErrors });
      console.log(`${relative(project, file)}  ${viewport.width}x${viewport.height}${extra > 0 ? `  overflow: ${extra}px` : ""}`);
      await context.close();
    }
  } finally { await browser.close(); }
  writeFileSync(join(folder, "manifest.json"), `${JSON.stringify({ url: options.url, at: new Date().toISOString(), captures }, null, 2)}\n`);
  return captures.some((item) => item.overflowX) ? 10 : 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) process.exitCode = await main();
