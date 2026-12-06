/**
 * Changelog and releases of the consumer project (spec 0040):
 * `changelog show|add|remove|check|import|build` and
 * `release plan|cut|list|show|target`. Native definitions shared with the
 * MCP tools `changelog_show`, `changelog_add`, `changelog_check`,
 * `release_plan`, `release_cut` and `release_list`. Specsfy writes the
 * version file and, with `--tag`, a local Git tag; it never pushes,
 * publishes or deploys.
 */
import { relative } from "node:path";
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import {
  addChangelogItem,
  buildChangelog,
  checkChangelog,
  importChangelog,
  ITEM_TYPES,
  removeChangelogItem,
  showChangelog,
  TYPE_TITLES,
  type ChangelogItem,
} from "../../domain/v2/changelog.ts";
import { cutRelease, listReleases, planRelease, showRelease, targetRelease, type ReleaseView } from "../../domain/v2/releases.ts";
import { toCommand, type NativeProjectCommandDef } from "../../engine/script-command.ts";

const bin = manifest.bin;

function hours(seconds: number): string {
  return `${Math.floor(seconds / 3600)}h${String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")}`;
}

function itemLine(item: ChangelogItem): string {
  const refs = [item.spec ? `spec ${item.spec}` : null, item.milestone, ...item.mvp].filter(Boolean).join(", ");
  return `  ${item.id.padEnd(10)} ${TYPE_TITLES[item.type].padEnd(10)} ${item.text.split("\n")[0]}${refs ? `  (${refs})` : ""}`;
}

function releaseHeading(release: Pick<ReleaseView, "version" | "status" | "date" | "target">): string {
  if (release.status === "unreleased") return "Não lançado";
  if (release.status === "planned") return `${release.version} (planned${release.target ? `, target ${release.target}` : ""})`;
  return `${release.version}${release.date ? ` - ${release.date}` : ""}`;
}

export const changelogShowDef: NativeProjectCommandDef = {
  name: "show",
  tool: "changelog_show",
  description: "Show .specsfy/changelog.json: unreleased items, planned and released versions.",
  effect: "read",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [{ name: "version", kind: "option", placeholder: "version", description: "Only this version; unreleased for the open block." }],
  examples: [`${bin} changelog show`, `${bin} changelog show --version 0.2.0 --json`],
  async execute(project, values) {
    const data = await showChangelog(project, values.version as string | undefined);
    return {
      data: { ...data, json: relative(project, data.json), markdown: relative(project, data.markdown) },
      text: () => [
        ...(data.exists ? [] : ["No .specsfy/changelog.json yet. Add items with changelog add or run changelog import."]),
        ...data.releases.flatMap((release) => [releaseHeading(release), ...(release.items.length ? release.items.map(itemLine) : ["  (no items)"])]),
        data.in_sync ? "CHANGELOG.md in sync." : "CHANGELOG.md diverges; see changelog check.",
      ].join("\n"),
    };
  },
};

export const changelogAddDef: NativeProjectCommandDef = {
  name: "add",
  tool: "changelog_add",
  description: "Add an item to the unreleased block and rewrite CHANGELOG.md.",
  longDescription: "With --spec, the milestone and the MVP items default to the ones the spec declares. Write the text for the people who use the system, from the delivered acceptance criteria.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [
    { name: "type", kind: "option", required: true, values: ITEM_TYPES, placeholder: "type", description: "Item type." },
    { name: "text", kind: "option", required: true, placeholder: "text", description: "Item text, in the language of the users." },
    { name: "spec", kind: "option", placeholder: "spec", description: "Spec of origin: number, folder name, slug or path." },
    { name: "milestone", kind: "option", placeholder: "id", description: "Milestone, such as M01. Defaults to the first milestone of the spec." },
    { name: "mvp", kind: "list", placeholder: "ids", description: "MVP items, such as MVP-012. Defaults to the mvp of the spec.json." },
    { name: "breaking", kind: "flag", description: "Incompatible change: the next version suggestion becomes major." },
  ],
  examples: [`${bin} changelog add --type added --text "Cadastro de clientes com busca." --spec 0004`],
  async execute(project, values) {
    const data = await addChangelogItem(project, values);
    return { data: { item: data.item, json: relative(project, data.json), markdown: relative(project, data.markdown) }, text: `Added\t${data.item.id}\t${data.item.type}\t${data.item.text.split("\n")[0]}` };
  },
};

export const changelogRemoveDef: NativeProjectCommandDef = {
  name: "remove",
  tool: "changelog_remove",
  description: "Remove an item of the unreleased block and rewrite CHANGELOG.md.",
  longDescription: "Items of released versions are history and are not removed (exit code 2).",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [{ name: "id", kind: "positional", required: true, description: "Item ID, such as i-0004-01." }],
  examples: [`${bin} changelog remove i-0004-01`],
  async execute(project, values) {
    const data = await removeChangelogItem(project, String(values.id));
    return { data: { removed: data.removed, json: relative(project, data.json), markdown: relative(project, data.markdown) }, text: `Removed\t${data.removed.id}` };
  },
};

export const changelogCheckDef: NativeProjectCommandDef = {
  name: "check",
  tool: "changelog_check",
  description: "Report divergence between .specsfy/changelog.json and CHANGELOG.md.",
  longDescription: "Exits with code 10 when CHANGELOG.md is missing, has no specsfy:changelog markers or was edited inside them. A project with neither file is in sync.",
  effect: "read",
  exitCodes: [ExitCode.GATE_FAILED],
  params: [],
  examples: [`${bin} changelog check`, `${bin} changelog check --json`],
  async execute(project) {
    const data = await checkChangelog(project);
    return {
      data: { ...data },
      code: data.ok ? ExitCode.SUCCESS : ExitCode.GATE_FAILED,
      text: () => data.ok
        ? "✓ CHANGELOG.md matches .specsfy/changelog.json."
        : [...data.problems.map((problem) => `✗ ${problem}`), ...data.differences.map((d) => `  line ${d.line}: expected ${JSON.stringify(d.expected)}, found ${JSON.stringify(d.found)}`)].join("\n"),
    };
  },
};

export const changelogImportDef: NativeProjectCommandDef = {
  name: "import",
  tool: "changelog_import",
  description: "Build .specsfy/changelog.json from an existing CHANGELOG.md and add the specsfy:changelog markers.",
  longDescription: "Text that cannot be classified becomes a changed item; text outside the version sections is kept. Refuses to replace an existing JSON without --force.",
  effect: "write",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [{ name: "force", kind: "flag", description: "Replace an existing .specsfy/changelog.json." }],
  examples: [`${bin} changelog import`],
  async execute(project, values) {
    const data = await importChangelog(project, { force: values.force === true || values.force === "true" });
    return { data: { ...data, json: relative(project, data.json), markdown: relative(project, data.markdown) }, text: `Imported\t${data.releases} versions\t${data.items} items` };
  },
};

export const changelogBuildDef: NativeProjectCommandDef = {
  name: "build",
  tool: "changelog_build",
  description: "Rewrite CHANGELOG.md from .specsfy/changelog.json, keeping the text outside the markers.",
  effect: "write",
  exitCodes: [],
  params: [],
  examples: [`${bin} changelog build`],
  async execute(project) {
    const data = await buildChangelog(project);
    return { data: { ...data, json: relative(project, data.json), markdown: relative(project, data.markdown) }, text: `Built\t${relative(project, data.markdown)}` };
  },
};

function releaseText(release: ReleaseView): string {
  return [
    `${releaseHeading(release)}\t${release.items.length} items\t${release.specs.length} specs\t${hours(release.seconds)}${release.tag ? `\ttag ${release.tag}` : ""}`,
    ...(release.summary ? [`  ${release.summary}`] : []),
    ...(release.milestones.length ? [`  Milestones: ${release.milestones.join(", ")}`] : []),
    ...release.specs.map((spec) => `  spec ${spec.spec}\t${spec.title ?? "(not found)"}\t${spec.folder ?? "-"}\t${hours(spec.seconds)}`),
    ...release.items.map(itemLine),
  ].join("\n");
}

export const releasePlanDef: NativeProjectCommandDef = {
  name: "plan",
  tool: "release_plan",
  description: "Show the unreleased items, the specs and milestones involved and the suggested SemVer version.",
  longDescription: "An incompatible change (item --breaking or breaking: true in spec.json) asks for major; added or removed asks for minor, the rest for patch. A removed item asks for major only when marked --breaking.",
  effect: "read",
  exitCodes: [],
  params: [],
  examples: [`${bin} release plan`, `${bin} release plan --json`],
  async execute(project) {
    const data = await planRelease(project);
    return {
      data: { ...data },
      text: () => [
        `Latest release: ${data.latest ?? "none"}\tSuggested: ${data.suggestion.version} (${data.suggestion.bump}: ${data.suggestion.reason})`,
        `Version file: ${data.version_file ?? "VERSION (created on cut)"}`,
        releaseText(data.unreleased),
        ...data.planned.map((release) => releaseText(release)),
      ].join("\n"),
    };
  },
};

export const releaseCutDef: NativeProjectCommandDef = {
  name: "cut",
  tool: "release_cut",
  description: "Close a version: move the unreleased items, write the version file and record release in the specs.",
  longDescription:
    "Without <version>, uses the suggested one. Writes the version in release.versionFile, composer.json, package.json, Cargo.toml or VERSION. " +
    "--tag first commits only the files the cut wrote (version file, changelog, spec.json) as \"release: <version>\" and creates the local Git tag <release.tagPrefix><version> on that commit, so the tag carries the version and the changelog. Specsfy never pushes, publishes or deploys.",
  effect: "write",
  exitCodes: [],
  params: [
    { name: "version", kind: "positional", description: "SemVer version; defaults to the suggested one." },
    { name: "tag", kind: "flag", description: "Create the local Git tag." },
    { name: "summary", kind: "option", placeholder: "text", description: "One-line summary of the version." },
    { name: "date", kind: "option", placeholder: "date", description: "Release day, YYYY-MM-DD; defaults to today (UTC)." },
  ],
  examples: [`${bin} release cut`, `${bin} release cut 0.2.0 --tag --summary "Cadastro de clientes."`],
  async execute(project, values) {
    const data = await cutRelease(project, values);
    return {
      data: { ...data, json: relative(project, data.json), markdown: relative(project, data.markdown) },
      warning: data.specs_missing.length ? `Specs not found, release not recorded: ${data.specs_missing.join(", ")}` : undefined,
      text: () => [
        `Released\t${data.release.version}\t${data.release.date}\t${data.release.items.length} items`,
        `Version file\t${data.version_file.path}\t${data.version_file.previous ?? "-"} → ${data.release.version}`,
        `Specs\t${data.specs_updated.join(", ") || "-"}`,
        ...(data.commit ? [`Commit\t${data.commit.slice(0, 12)} release: ${data.release.version}`] : []),
        ...(data.tag ? [`Tag\t${data.tag} (local; push it yourself)`] : []),
      ].join("\n"),
    };
  },
};

export const releaseListDef: NativeProjectCommandDef = {
  name: "list",
  tool: "release_list",
  description: "List the versions with date, items, specs, milestones and time spent on their specs.",
  effect: "read",
  exitCodes: [],
  params: [],
  examples: [`${bin} release list`, `${bin} release list --json`],
  async execute(project) {
    const releases = await listReleases(project);
    return {
      data: { count: releases.length, releases },
      text: () => releases.map((release) => `${releaseHeading(release).padEnd(28)} ${String(release.items.length).padStart(3)} items  ${String(release.specs.length).padStart(3)} specs  ${hours(release.seconds)}${release.milestones.length ? `  ${release.milestones.join(", ")}` : ""}`).join("\n"),
    };
  },
};

export const releaseShowDef: NativeProjectCommandDef = {
  name: "show",
  tool: "release_show",
  description: "Show one version (unreleased for the open block) with items, specs, milestones and time.",
  effect: "read",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [{ name: "version", kind: "positional", required: true, description: "SemVer version or unreleased." }],
  examples: [`${bin} release show 0.2.0`, `${bin} release show unreleased --json`],
  async execute(project, values) {
    const release = await showRelease(project, String(values.version));
    return { data: { ...release }, text: () => releaseText(release) };
  },
};

export const releaseTargetDef: NativeProjectCommandDef = {
  name: "target",
  tool: "release_target",
  description: "Link milestones to a future version, with an optional target day.",
  longDescription: "The timeline shows a date for a version or milestone only when it was set here. --date none clears the target day; --clear replaces the milestones instead of adding.",
  effect: "write",
  exitCodes: [],
  params: [
    { name: "version", kind: "positional", required: true, description: "Future SemVer version." },
    { name: "milestone", kind: "list", placeholder: "ids", description: "Milestones of the version, such as M01." },
    { name: "date", kind: "option", placeholder: "date", description: "Target day, YYYY-MM-DD, or none." },
    { name: "summary", kind: "option", placeholder: "text", description: "One-line summary of the version." },
    { name: "clear", kind: "flag", description: "Replace the milestones instead of adding to them." },
  ],
  examples: [`${bin} release target 0.3.0 --milestone M02 --date 2027-02-01`],
  async execute(project, values) {
    const data = await targetRelease(project, values.version, { milestones: values.milestone, date: values.date, summary: values.summary, clear: values.clear });
    return { data: { release: data.release, json: relative(project, data.json), markdown: relative(project, data.markdown) }, text: `Planned\t${data.release.version}\t${data.release.milestones.join(", ") || "-"}\t${data.release.target ?? "no target day"}` };
  },
};

/** `changelog` subcommands, in display order. */
export const changelogDefs: readonly NativeProjectCommandDef[] = [changelogShowDef, changelogAddDef, changelogRemoveDef, changelogCheckDef, changelogImportDef, changelogBuildDef];
/** `release` subcommands, in display order. */
export const releaseDefs: readonly NativeProjectCommandDef[] = [releasePlanDef, releaseCutDef, releaseListDef, releaseShowDef, releaseTargetDef];
/** Definitions exposed as MCP tools (spec 0040 surface). */
export const releaseToolDefs: readonly NativeProjectCommandDef[] = [changelogShowDef, changelogAddDef, changelogCheckDef, releasePlanDef, releaseCutDef, releaseListDef];
export const changelogCommands = changelogDefs.map(toCommand);
export const releaseCommands = releaseDefs.map(toCommand);
