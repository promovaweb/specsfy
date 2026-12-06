/**
 * Reports screens whose page is wider than the viewport (horizontal overflow).
 * Usage: bun scripts/overflow.ts [baseUrl]
 */
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:4391";
const paths = ["/", "/specs", "/specs?view=list", "/specs/0004", "/specs/0004?tab=document", "/specs/0004?tab=history", "/backlog", "/milestones", "/timeline", "/timeline?view=list", "/releases", "/files?path=MVP.md", "/files?path=PROJECT.md&mode=edit", "/timesheet", "/agents", "/mockup", "/storybook", "/servers"];
const browser = await chromium.launch();
let failures = 0;
for (const width of [390, 820]) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: "reduce" });
  for (const path of paths) {
    await page.goto(base + path, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    const result = await page.evaluate(() => {
      const doc = document.documentElement;
      const culprits = [...document.querySelectorAll("body *")]
        .filter((el) => el.getBoundingClientRect().right > doc.clientWidth + 1 && !el.closest("[class*=overflow-x-auto],[class*=overflow-hidden],[class*=overflow-y-auto]"))
        .slice(0, 3)
        .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 70)}`);
      return { scroll: doc.scrollWidth, client: doc.clientWidth, culprits };
    });
    if (result.scroll > result.client) {
      failures++;
      console.log(width, path, result.scroll, result.culprits.join(" | "));
    }
  }
  await page.close();
}
await browser.close();
console.log(failures ? `${failures} telas com estouro` : "nenhum estouro horizontal");
