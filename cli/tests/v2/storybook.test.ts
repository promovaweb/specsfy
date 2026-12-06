/**
 * Spec 0034: Storybook scan, scaffold, approval with hash and reopening,
 * the Storybook gate by flow, the delivery rule in mockup-first and the
 * mockup approval condition on stories.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ExitCode } from "../../src/app/exit-codes.ts";
import { AppError } from "../../src/app/errors.ts";
import { initProject } from "../../src/domain/v2/project-file.ts";
import { deliveryReviewPolicy, storybookVerifyPolicy } from "../../src/domain/v2/policies.ts";
import { approveComponent, initStorybook, revokeComponent, scaffoldComponent, scanStorybook, storybookGate, storyNames } from "../../src/domain/v2/storybook.ts";
import { approvalConditions } from "../../src/domain/v2/mockup.ts";
import { isolate, json, makeProject, SPEC } from "./helpers.ts";

let project: ReturnType<typeof makeProject>;
let restore: () => void;
const components = () => join(project.root, "resources", "js", "components");

const CARD = `export interface CustomerCardProps { variant?: 'default' | 'compact'; isLoading?: boolean; error?: string | null; }
export function CustomerCard({ variant, isLoading, error }: CustomerCardProps) {
  if (isLoading) return <div>Loading</div>;
  if (error) return <div>{error}</div>;
  return <div data-variant={variant}>Card</div>;
}
`;
const STORY = `import type { Meta, StoryObj } from '@storybook/react-vite';
import { CustomerCard } from './customer-card';
const meta = { component: CustomerCard } satisfies Meta<typeof CustomerCard>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { args: {} };
export const Loading: Story = { args: { isLoading: true } };
export const Error: Story = { args: { error: 'x' } };
`;

beforeEach(() => {
  project = makeProject(SPEC.replace("Criar a página de pedidos", "Criar a página de pedidos com `CustomerCard` e o Button"));
  restore = isolate(project.home);
  mkdirSync(join(components(), "ui"), { recursive: true });
  writeFileSync(join(components(), "customer-card.tsx"), CARD);
  writeFileSync(join(components(), "ui", "button.tsx"), "export function Button() { return <button>ok</button>; }\n");
});
afterEach(() => {
  restore();
  project.cleanup();
});

async function code(run: () => Promise<unknown>): Promise<number> {
  try {
    await run();
    return 0;
  } catch (e) {
    return e instanceof AppError ? e.code : -1;
  }
}

describe("scan and scaffold", () => {
  test("scan lists components with and without story", async () => {
    writeFileSync(join(components(), "customer-card.stories.tsx"), STORY);
    const views = await scanStorybook(project.root);
    expect(views.map((view) => [view.component, view.approval])).toEqual([
      ["resources/js/components/customer-card.tsx", "pending"],
      ["resources/js/components/ui/button.tsx", "no-story"],
    ]);
    expect(views[0]).toMatchObject({ name: "CustomerCard", stories: ["Default", "Loading", "Error"], required: ["Default", "Loading", "Error"], missing: [] });
    expect(storyNames("export const Big = { args: {} } satisfies Story;")).toEqual(["Big"]);
  });

  test("scaffold creates the story with the variants and states", async () => {
    const created = await scaffoldComponent(project.root, "CustomerCard");
    expect(created).toMatchObject({ story: "resources/js/components/customer-card.stories.tsx", stories: ["Default", "Compact", "Loading", "Error"] });
    const content = readFileSync(join(project.root, created.story), "utf8");
    expect(content).toContain("import { CustomerCard } from './customer-card';");
    expect(content).toContain("export const Compact: Story");
    expect(await code(() => scaffoldComponent(project.root, "customer-card"))).toBe(ExitCode.USAGE);
  });

  test("init writes .storybook and the package.json entries", async () => {
    writeFileSync(join(project.root, "package.json"), JSON.stringify({ private: true }));
    const plan = await initStorybook(project.root, { dryRun: true });
    expect(plan.files).toEqual([{ path: ".storybook/main.ts", action: "create" }, { path: ".storybook/preview.tsx", action: "create" }]);
    expect(existsSync(join(project.root, ".storybook"))).toBe(false);
    await initStorybook(project.root);
    expect(existsSync(join(project.root, ".storybook", "preview.tsx"))).toBe(true);
    expect(json(join(project.root, "package.json"))).toMatchObject({ devDependencies: { storybook: expect.any(String) }, scripts: { storybook: expect.stringContaining("storybook dev") } });
  });
});

describe("approval", () => {
  test("approval keeps the hash and reopens after a change of the component", async () => {
    expect(await code(() => approveComponent(project.root, "customer-card"))).toBe(ExitCode.USAGE);
    writeFileSync(join(components(), "customer-card.stories.tsx"), STORY.replace(/export const Error[^\n]+\n/u, ""));
    expect(await code(() => approveComponent(project.root, "customer-card"))).toBe(ExitCode.USAGE);
    writeFileSync(join(components(), "customer-card.stories.tsx"), STORY);
    const approved = await approveComponent(project.root, "customer-card", { by: "luiz", spec: "0007" });
    expect(approved).toMatchObject({ approval: "approved", approvedBy: "luiz", spec: "0007" });
    const record = json(join(project.root, ".specsfy", "storybook.json"));
    expect(record.schema).toBe("specsfy.storybook/1");
    expect(record.components["resources/js/components/customer-card.tsx"].hash).toMatch(/^sha256:[0-9a-f]{64}$/u);
    writeFileSync(join(components(), "customer-card.tsx"), `${CARD}// changed\n`);
    expect((await scanStorybook(project.root))[0]!.approval).toBe("stale");
    await approveComponent(project.root, "customer-card");
    await revokeComponent(project.root, "customer-card", { by: "luiz" });
    const revoked = (await scanStorybook(project.root))[0]!;
    expect(revoked).toMatchObject({ approval: "revoked", revokedBy: "luiz", approvedAt: null });
    expect(revoked.revokedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/u);
    expect(json(join(project.root, ".specsfy", "storybook.json")).components["resources/js/components/customer-card.tsx"]).toMatchObject({ revokedBy: "luiz", approvedAt: null });
    const again = await approveComponent(project.root, "customer-card");
    expect(again).toMatchObject({ approval: "approved", revokedAt: null, revokedBy: null });
  });
});

describe("gate", () => {
  test("classic without Storybook is skipped; mockup-first fails without story, missing stories and approval", async () => {
    expect(await storybookGate(project.root, "0007")).toMatchObject({ skipped: true, ok: true });
    await initProject(project.root, { flow: "mockup-first", mvp: "skipped" });
    let gate = await storybookGate(project.root, "0007");
    expect(gate).toMatchObject({ skipped: false, ok: false });
    expect(gate.problems.map((item) => item.reason)).toEqual(["no-story"]);
    writeFileSync(join(components(), "customer-card.stories.tsx"), STORY.replace(/export const Error[^\n]+\n/u, ""));
    gate = await storybookGate(project.root, "0007");
    expect(gate.problems.map((item) => item.reason)).toEqual(["missing-stories", "not-approved"]);
    writeFileSync(join(components(), "customer-card.stories.tsx"), STORY);
    expect((await storybookGate(project.root, "0007")).problems.map((item) => item.reason)).toEqual(["not-approved"]);
    expect((await deliveryReviewPolicy(project.root, { spec: "0007" }, true))?.rule).toBe("storybook");
    expect((await storybookVerifyPolicy(project.root, "0007"))?.fail).toBe(true);
    await approveComponent(project.root, "CustomerCard");
    expect(await storybookGate(project.root, "0007")).toMatchObject({ ok: true });
    expect(await deliveryReviewPolicy(project.root, { spec: "0007" }, true)).toBeNull();
  });

  test("classic with Storybook runs the gate but the delivery rule stays off", async () => {
    mkdirSync(join(project.root, ".storybook"));
    expect((await storybookGate(project.root, "0007")).ok).toBe(false);
    expect(await deliveryReviewPolicy(project.root, { spec: "0007" }, true)).toBeNull();
    expect(await storybookVerifyPolicy(project.root, "0007")).toBeNull();
  });

  test("the mockup approval condition counts every component", async () => {
    const conditions = await approvalConditions(project.root);
    expect(conditions.find((item) => item.id === "stories-approved")).toMatchObject({ ok: false });
  });
});
