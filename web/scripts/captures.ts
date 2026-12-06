/**
 * Captures every screen of the panel with Playwright, at 390, 820, 1366 and
 * 1920 px, in light and dark themes, into `.captures/` (outside Git).
 *
 * Usage: start `bun run dev:mock` and run
 *   bun scripts/captures.ts [baseUrl] [--only overview,spec]
 */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const base = process.argv.find((arg) => arg.startsWith("http")) ?? "http://localhost:4391";
const onlyArg = process.argv.indexOf("--only");
const only = onlyArg > 0 ? process.argv[onlyArg + 1]!.split(",") : null;
const widthsArg = process.argv.indexOf("--widths");
const widths = widthsArg > 0 ? process.argv[widthsArg + 1]!.split(",").map(Number) : [390, 820, 1366, 1920];
const themesArg = process.argv.indexOf("--themes");
const themes = (themesArg > 0 ? process.argv[themesArg + 1]!.split(",") : ["light", "dark"]) as Array<"light" | "dark">;

const screens: Array<[string, string]> = [
  ["01-visao-geral", "/"],
  ["02-specs-quadro", "/specs"],
  ["03-specs-lista", "/specs?view=list"],
  ["04-spec-tarefas", "/specs/0004"],
  ["05-spec-documento", "/specs/0004?tab=document"],
  ["06-spec-historico", "/specs/0004?tab=history"],
  ["07-backlog", "/backlog"],
  ["08-milestones", "/milestones"],
  ["09-linha-do-tempo", "/timeline"],
  ["10-linha-do-tempo-lista", "/timeline?view=list"],
  ["11-versoes", "/releases"],
  ["12-arquivos", "/files?path=MVP.md"],
  ["13-arquivos-editor", "/files?path=PROJECT.md&mode=edit"],
  ["14-folha-de-ponto", "/timesheet"],
  ["15-agentes", "/agents"],
  ["16-mockup", "/mockup"],
  ["17-storybook", "/storybook"],
  ["18-servidores", "/servers"],
];

const browser = await chromium.launch();
for (const theme of themes) {
  await mkdir(`.captures/${theme}`, { recursive: true });
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: width < 800 ? 844 : 1000 }, colorScheme: theme, reducedMotion: "reduce", deviceScaleFactor: 1 });
    await context.addInitScript((value) => localStorage.setItem("specsfy.theme", value), theme);
    const page = await context.newPage();
    for (const [name, path] of screens) {
      if (only && !only.some((item) => name.includes(item))) continue;
      await page.goto(base + path, { waitUntil: "networkidle" });
      await page.waitForTimeout(700);
      await page.screenshot({ path: `.captures/${theme}/${width}-${name}.png`, fullPage: true });
      process.stdout.write(`${theme} ${width} ${name}\n`);
    }
    await context.close();
  }
}
await browser.close();
