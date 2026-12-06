/**
 * Default agent targets of `skills add` (spec 0025): the framework skills are
 * installed for Claude Code, Codex, Antigravity CLI and OpenCode, and
 * `universal` always leads because the installer checks `.agents/skills/`.
 */
import { expect, test } from "bun:test";
import { SETTINGS_SCHEMA } from "../../src/config/settings.ts";
import { DEFAULT_SKILL_AGENTS, normalizeAgents } from "../../src/domain/installer.ts";

const FOUR = ["claude-code", "codex", "antigravity-cli", "opencode"];

test("the default agent list covers the four supported agents", () => {
  expect(DEFAULT_SKILL_AGENTS.split(",")).toEqual(FOUR);
  expect(normalizeAgents(undefined)).toEqual(["universal", ...FOUR]);
});

test("an explicit list is kept, trimmed and deduplicated behind universal", () => {
  expect(normalizeAgents(" codex , codex,claude-code ")).toEqual(["universal", "codex", "claude-code"]);
  expect(normalizeAgents("universal")).toEqual(["universal"]);
});

test("the skills.agents setting defaults to the four agents", () => {
  const setting = SETTINGS_SCHEMA.find(({ key }) => key === "skills.agents");
  expect(setting?.default).toBe(DEFAULT_SKILL_AGENTS);
});
