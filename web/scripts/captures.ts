/**
 * Captures every screen of the panel with Playwright, at 390, 820, 1366 and
 * 1920 px, in light and dark themes, into `.captures/` (outside Git).
 *
 * Usage: start `bun run dev:mock` and run
 *   bun scripts/captures.ts [baseUrl] [--only overview,spec]
 *
 * Against a real `specsfy serve`: `--spec <id>` picks the spec of the spec
 * screens (default 0004, from the mock), `--out <dir>` writes elsewhere and
 * `--file <path>` opens another file in Arquivos. Page errors and failed
 * API calls are printed, and the run exits with 1 when any happened.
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
const option = (name: string, fallback: string) => {
  const index = process.argv.indexOf(name);
  return index > 0 ? process.argv[index + 1]! : fallback;
};
const spec = option("--spec", "0004");
const out = option("--out", ".captures");
const file = option("--file", "MVP.md");
const problems: string[] = [];

const screens: Array<[string, string]> = [
  ["01-visao-geral", "/"],
  ["02-specs-quadro", "/specs"],
  ["03-specs-lista", "/specs?view=list"],
  ["04-spec-tarefas", `/specs/${spec}`],
  ["05-spec-documento", `/specs/${spec}?tab=document`],
  ["06-spec-historico", `/specs/${spec}?tab=history`],
  ["07-backlog", "/backlog"],
  ["08-milestones", "/milestones"],
  ["09-linha-do-tempo", "/timeline"],
  ["10-linha-do-tempo-lista", "/timeline?view=list"],
  ["11-versoes", "/releases"],
  ["12-arquivos", `/files?path=${encodeURIComponent(file)}`],
  ["13-arquivos-editor", "/files?path=PROJECT.md&mode=edit"],
  ["14-folha-de-ponto", "/timesheet"],
  ["15-agentes", "/agents"],
  ["16-mockup", "/mockup"],
  ["17-storybook", "/storybook"],
  ["18-servidores", "/servers"],
];

const browser = await chromium.launch();
for (const theme of themes) {
  await mkdir(`${out}/${theme}`, { recursive: true });
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: width < 800 ? 844 : 1000 }, colorScheme: theme, reducedMotion: "reduce", deviceScaleFactor: 1 });
    await context.addInitScript((value) => localStorage.setItem("specsfy.theme", value), theme);
    const page = await context.newPage();
    let current = "";
    page.on("pageerror", (error) => problems.push(`${current}: ${error.message}`));
    page.on("response", (response) => {
      if (response.url().includes("/api/v1/") && response.status() >= 400) problems.push(`${current}: ${response.status()} ${response.url()}`);
    });
    for (const [name, path] of screens) {
      if (only && !only.some((item) => name.includes(item))) continue;
      current = `${theme} ${width} ${name}`;
      await page.goto(base + path, { waitUntil: "load" });
      await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => undefined);
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${out}/${theme}/${width}-${name}.png`, fullPage: true });
      process.stdout.write(`${theme} ${width} ${name}\n`);
    }
    await context.close();
  }
}
await browser.close();
if (problems.length) {
  console.error(`${problems.length} problem(s):\n${[...new Set(problems)].join("\n")}`);
  process.exit(1);
}
