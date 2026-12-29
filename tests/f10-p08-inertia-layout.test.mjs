import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");

describe("F10 / P08: specsfy-specialist-inertia layout guidance", () => {
  it("warns against wrapping AppLayout in page JSX when app.tsx configures a global layout", async () => {
    const skill = await readFile(
      resolve(root, "specialists/specsfy-specialist-inertia/SKILL.md"),
      "utf8",
    );
    const guide = await readFile(
      resolve(root, "specialists/specsfy-specialist-inertia/references/pages-layouts.md"),
      "utf8",
    );

    assert.match(skill, /app\.tsx/u);
    assert.match(skill, /duplic/iu);
    assert.match(guide, /duplic/iu);
    assert.match(guide, /\.layout\s*=\s*\{\s*breadcrumbs/u);
  });
});
