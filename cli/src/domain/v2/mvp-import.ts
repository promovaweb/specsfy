/**
 * Native import of a structured `MVP.md` (spec 0032).
 *
 * The skill `specsfy-00-mvp` writes `MVP.md` with numbered features
 * (`MVP-001`…) in `## Funcionalidades`, each one with a situation
 * (`existente`, `parcial` or `planejada`, default `planejada`) or the
 * `[negócio]` mark, and with three tables: `## Mapa de telas`,
 * `## Mapa de entidades` and `## Padrões adotados`.
 *
 * `importStructuredMvp` turns that file into milestone M01, one backlog
 * item and one Draft spec per feature to build:
 *
 * - `existente` creates neither backlog nor spec; it is listed in M01;
 * - `parcial` and `planejada` create both;
 * - `[negócio]` stays only in `MVP.md`.
 *
 * Each spec receives the screens of the map that serve its feature, the
 * entities named in it, the adopted patterns and, in the `mockup-first`
 * flow, the interface phase separated from the server phase (in `spec.md`
 * and in `spec.json` as `phases`). Backlog items and specs are created by
 * the same embedded scripts the skills use (`iniciar_backlog.mjs` and
 * `iniciar_spec.mjs`), so numbering and templates stay identical.
 *
 * An `MVP.md` without the structured format keeps the v1 import by the
 * script `importar_mvp.mjs` (`isStructuredMvp` returns false).
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { promisify } from "node:util";
import { AppError, error } from "../../app/errors.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { runScript } from "../../engine/runner.ts";
import { writeTextAtomic } from "../filesystem.ts";
import { MVP_ID, setBacklogMvp, backlogMvpIds } from "./mvp-items.ts";
import { readProjectFile } from "./project-file.ts";
import { readSpecFile, writeSpecFile } from "./spec-file.ts";

const execFileAsync = promisify(execFile);

/** Situations a feature can have in `MVP.md`. */
export const MVP_SITUATIONS = ["existente", "parcial", "planejada"] as const;
export type MvpSituation = (typeof MVP_SITUATIONS)[number];

/** One feature of `## Funcionalidades`. */
export interface MvpFeature {
  /** `MVP-001`, or `null` for an unnumbered item (usually `[negócio]`). */
  id: string | null;
  /** Short title written as `**Título curto**:` right after the number, or `null`. */
  short: string | null;
  text: string;
  situation: MvpSituation;
  /** Item marked `[negócio]`: stays only in `MVP.md`. */
  business: boolean;
  /** Files cited after `Fonte:` (code mode). */
  sources: string[];
  line: number;
}

/** One row of `## Mapa de telas`. */
export interface MvpScreen {
  name: string;
  route: string;
  roles: string[];
  features: string[];
  variants: string[];
}

/** One row of `## Mapa de entidades`. */
export interface MvpEntity {
  name: string;
  fields: string[];
  relations: string;
  states: string[];
}

/** One row of `## Padrões adotados`. */
export interface MvpPattern {
  subject: string;
  pattern: string;
  reason: string;
  situation: string;
}

/** Everything the importer reads from a structured `MVP.md`. */
export interface StructuredMvp {
  title: string;
  problem: string | null;
  roles: Array<{ role: string; who: string; needs: string }>;
  features: MvpFeature[];
  screens: MvpScreen[];
  entities: MvpEntity[];
  patterns: MvpPattern[];
}

/** One created item. */
export interface ImportedItem {
  title: string;
  mvp: string;
  situation: MvpSituation;
  backlog: string;
  spec: string;
  screens: string[];
  entities: string[];
  reason: string;
}

/** Result of `importStructuredMvp`, shaped like the v1 script output plus the v2 details. */
export interface StructuredImportResult {
  milestone: string;
  source: string;
  flow: string;
  /** True when the specs were created with separate interface and server phases. */
  phases: boolean;
  items: ImportedItem[];
  /** Features that create no backlog item: `existente` ones. */
  skipped: Array<{ mvp: string | null; title: string; reason: string }>;
  /** `[negócio]` items, kept only in `MVP.md`. */
  business: string[];
  counts: { features: number; screens: number; entities: number; patterns: number };
}

/** Lower-case, accent-free text used to compare headings and labels. */
export function normalizeText(value: string): string {
  return value.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

/** Splits `MVP.md` into its `##` sections, keyed by normalized title. */
export function mvpSections(content: string): Map<string, { title: string; body: string; line: number }> {
  const sections = new Map<string, { title: string; body: string; line: number }>();
  const lines = content.split(/\r?\n/u);
  let current: { title: string; body: string[]; line: number } | null = null;
  const flush = () => {
    if (current && !sections.has(normalizeText(current.title))) sections.set(normalizeText(current.title), { title: current.title, body: current.body.join("\n"), line: current.line });
  };
  for (const [index, line] of lines.entries()) {
    const heading = /^##\s+(.+?)\s*#*\s*$/u.exec(line);
    if (heading && !line.startsWith("###")) {
      flush();
      current = { title: heading[1]!, body: [], line: index + 1 };
    } else if (current) current.body.push(line);
  }
  flush();
  return sections;
}

/** Parses the first Markdown table of a section into rows keyed by normalized header. */
export function parseTable(body: string): Array<Record<string, string>> {
  const rows = body.split(/\r?\n/u).filter((line) => /^\s*\|.*\|\s*$/u.test(line));
  if (rows.length < 2) return [];
  const cells = (line: string) => line.trim().replace(/^\|/u, "").replace(/\|$/u, "").split("|").map((cell) => cell.trim());
  const headers = cells(rows[0]!).map(normalizeText);
  return rows.slice(1)
    .filter((line) => !/^\s*\|(?:\s*:?-{3,}:?\s*\|)+\s*$/u.test(line))
    .map((line) => Object.fromEntries(cells(line).map((cell, index) => [headers[index] ?? String(index), cell])));
}

const list = (value: string | undefined) => (value ?? "").replace(/`/gu, "").split(/,|;|\s+e\s+/u).map((item) => item.trim()).filter(Boolean);
const clean = (value: string | undefined) => (value ?? "").replace(/`/gu, "").trim();

/**
 * Short title of a feature: `**Cadastro de pacientes**:` (or `—`, `-`)
 * right after the number and the situation, before the description.
 */
export const SHORT_TITLE = /^\*\*([^*]+?)\*\*\s*[:—–-]?\s*([\s\S]*)$/u;

/** Parses the list items of `## Funcionalidades`, joining wrapped lines. */
export function parseFeatures(body: string, offset = 0): MvpFeature[] {
  const items: Array<{ text: string; line: number }> = [];
  for (const [index, raw] of body.split(/\r?\n/u).entries()) {
    const start = /^\s{0,3}(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.*)$/u.exec(raw);
    if (start) items.push({ text: start[1]!.trim(), line: offset + index + 1 });
    else if (items.length && /^\s{2,}\S/u.test(raw)) items[items.length - 1]!.text += ` ${raw.trim()}`;
    else if (!raw.trim() && items.length) items.push({ text: "", line: -1 });
  }
  return items.filter((item) => item.text).map(({ text, line }) => {
    const idMatch = MVP_ID.exec(text);
    const business = /\[\s*neg[oó]cio\s*\]/iu.test(text);
    const situation = (/`?\b(existente|parcial|planejada)\b`?/iu.exec(text.slice(0, 60))?.[1]?.toLowerCase() ?? "planejada") as MvpSituation;
    const [main, ...rest] = text.split(/\s+Fonte:\s+/u);
    const sources = rest.join(" ").split(/,\s*/u).map((item) => item.replace(/`/gu, "").replace(/\.$/u, "").trim()).filter(Boolean);
    const cleaned = (main ?? text)
      .replace(MVP_ID, "")
      .replace(/`?\[\s*neg[oó]cio\s*\]`?/iu, "")
      .replace(/^\s*`?(existente|parcial|planejada)`?\s*/iu, "")
      .replace(/\s+/gu, " ")
      .trim();
    const titled = SHORT_TITLE.exec(cleaned);
    const short = titled ? titled[1]!.trim() : null;
    const described = titled ? titled[2]!.trim() : cleaned;
    const body = titled ? described.charAt(0).toUpperCase() + described.slice(1) : described;
    return { id: idMatch ? `MVP-${idMatch[1]!}` : null, short, text: body, situation, business, sources, line };
  });
}

/** True when `MVP.md` uses the structured format of `specsfy-00-mvp`. */
export function isStructuredMvp(content: string): boolean {
  const sections = mvpSections(content);
  if (sections.has("mapa de telas") || sections.has("mapa de entidades")) return true;
  const features = sections.get("funcionalidades");
  return Boolean(features && parseFeatures(features.body).some((feature) => feature.id));
}

/** Reads every part of a structured `MVP.md`. */
export function parseStructuredMvp(content: string): StructuredMvp {
  const sections = mvpSections(content);
  const title = /^#\s+(.+)$/mu.exec(content)?.[1]?.replace(/^MVP:\s*/iu, "").trim() ?? "MVP";
  const problemBody = sections.get("problema")?.body.trim() ?? "";
  const problem = problemBody ? problemBody.split(/\r?\n\s*\r?\n/u)[0]!.replace(/\s+/gu, " ").trim() : null;
  const roles = parseTable(sections.get("publico e papeis")?.body ?? sections.get("publico")?.body ?? "").map((row) => ({
    role: clean(row.papel), who: clean(row["quem e"]), needs: clean(row["o que precisa conseguir"]),
  })).filter((row) => row.role);
  const featureSection = sections.get("funcionalidades");
  const features = featureSection ? parseFeatures(featureSection.body, featureSection.line) : [];
  const screens = parseTable(sections.get("mapa de telas")?.body ?? "").map((row) => ({
    name: clean(row.tela),
    route: clean(row.rota),
    roles: list(row.papel),
    features: [...(row.funcionalidades ?? "").matchAll(/MVP-\d{3,}/gu)].map((match) => match[0]),
    variants: list(row.variacoes),
  })).filter((screen) => screen.name || screen.route);
  const entities = parseTable(sections.get("mapa de entidades")?.body ?? "").map((row) => ({
    name: clean(row.entidade), fields: list(row["campos principais"]), relations: clean(row.relacoes), states: list(row.estados),
  })).filter((entity) => entity.name);
  const patterns = parseTable(sections.get("padroes adotados")?.body ?? "").map((row) => ({
    subject: clean(row.assunto), pattern: clean(row.padrao), reason: clean(row.motivo), situation: clean(row.situacao),
  })).filter((pattern) => pattern.subject);
  return { title, problem, roles, features, screens, entities, patterns };
}

/**
 * Title of the backlog item and spec of a feature: the short title when
 * `MVP.md` has one, otherwise the first clause of the text, single line,
 * up to 60 characters, cut at a word and without an article or preposition
 * at the end. The MVP number is not part of the title.
 */
export function featureTitle(feature: MvpFeature): string {
  if (feature.short) return feature.short;
  const first = feature.text.split(/(?<=[.;])\s/u)[0]!.replace(/[.;]$/u, "");
  const words = first.split(/\s+/u);
  let short = "";
  for (const word of words) {
    if ((short + " " + word).trim().length > 60) break;
    short = `${short} ${word}`.trim();
  }
  if (short.length < first.length) {
    const kept = short.split(" ");
    while (kept.length > 1 && SLUG_STOPWORDS.has(slugWord(kept[kept.length - 1]!))) kept.pop();
    short = kept.join(" ").replace(/[,;:]$/u, "");
  }
  const title = (short || first.slice(0, 60)).trim();
  return title ? title.charAt(0).toUpperCase() + title.slice(1) : (feature.id ?? "MVP");
}

/** A word folded for the stopword list: no accents, lower case, letters and digits only. */
function slugWord(word: string): string {
  return word.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]/gu, "");
}

/** Articles and prepositions that never open or close a spec slug. */
const SLUG_STOPWORDS = new Set(["a", "o", "as", "os", "um", "uma", "uns", "umas", "de", "da", "do", "das", "dos", "em", "na", "no", "nas", "nos", "num", "numa", "por", "para", "pra", "com", "sem", "e", "ou", "ao", "aos", "pelo", "pela", "pelos", "pelas", "sob", "sobre", "entre", "ate", "que"]);

/**
 * Slug of the backlog item and spec of a feature: the short title in full,
 * or, without it, at most five words of the title. Articles and
 * prepositions are dropped from both ends; no \`mvp-NNN\` prefix (the link
 * to the MVP lives in `spec.json` and in the backlog).
 */
export function featureSlug(feature: MvpFeature): string {
  const words = featureTitle(feature).normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase().split(/[^a-z0-9]+/u).filter(Boolean);
  while (words.length && SLUG_STOPWORDS.has(words[0]!)) words.shift();
  const kept = feature.short ? words : words.slice(0, 5);
  while (kept.length > 1 && SLUG_STOPWORDS.has(kept[kept.length - 1]!)) kept.pop();
  return kept.join("-") || (feature.id ?? "mvp").toLowerCase();
}

/** Entities of the map whose name (or plural) appears in the feature text. */
export function entitiesOf(feature: MvpFeature, entities: readonly MvpEntity[]): MvpEntity[] {
  const text = normalizeText(feature.text);
  return entities.filter((entity) => {
    const name = normalizeText(entity.name);
    return new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}(?:s|es)?\\b`, "u").test(text);
  });
}

function containsSensitiveData(content: string): boolean {
  return /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\b(?:api[_-]?key|secret|token|password)\s*[:=]\s*\S+/iu.test(content);
}

/** Reads `MVP.md` from the project or its Git superproject, like the v1 script. */
export async function readMvpSource(root: string): Promise<{ content: string; source: string } | null> {
  const local = join(root, "MVP.md");
  try {
    return { content: await readFile(local, "utf8"), source: local };
  } catch (e) {
    if ((e as { code?: string }).code !== "ENOENT") throw e;
  }
  try {
    const { stdout } = await execFileAsync("git", ["-C", root, "rev-parse", "--show-superproject-working-tree"], { encoding: "utf8" });
    const parent = stdout.trim();
    if (!parent) return null;
    const source = join(parent, "MVP.md");
    return { content: await readFile(source, "utf8"), source };
  } catch {
    return null;
  }
}

async function runCreator(root: string, script: string, args: string[]): Promise<string> {
  const run = await runScript(script, [...args, "--root", root], { cwd: root });
  if (run.code !== 0) throw new AppError(ExitCode.GENERIC_ERROR, `${script} failed: ${(run.stderr || run.stdout).trim()}`);
  const path = run.stdout.trim().split(/\r?\n/u).pop() ?? "";
  if (!path) throw new AppError(ExitCode.GENERIC_ERROR, `${script} returned no path`);
  return resolve(root, path);
}

/** Inserts `lines` right after the first `heading` line; unchanged when the heading is missing. Shared with `migrate v2` (spec 0043). */
export function insertAfterHeading(content: string, heading: string, lines: string[]): string {
  if (!lines.length) return content;
  const index = content.indexOf(`\n${heading}\n`);
  if (index < 0) return content;
  const end = index + heading.length + 2;
  return `${content.slice(0, end)}\n${lines.join("\n")}\n${content.slice(end)}`;
}

function screenLine(screen: MvpScreen): string {
  const parts = [`**${screen.name}**`, screen.route ? `rota \`${screen.route}\`` : null, screen.roles.length ? `papel ${screen.roles.join(", ")}` : null, screen.variants.length ? `variações: ${screen.variants.join(", ")}` : null];
  return `- ${parts.filter(Boolean).join(" — ")} (Mapa de telas do \`MVP.md\`).`;
}

/** Markdown block of the two phases of a spec in the `mockup-first` flow. */
export function phasesBlock(screens: readonly MvpScreen[]): string[] {
  const routes = screens.map((screen) => `\`${screen.route}\``).filter((route) => route !== "``");
  return [
    "#### Fases do fluxo mockup-first",
    "",
    `- **Fase de interface (\`mockup\`)**: páginas Inertia, componentes, stories e dados falsos${routes.length ? ` das telas ${routes.join(", ")}` : ""}. As tarefas desta fase não criam código de servidor.`,
    "- **Fase de servidor (`backend`)**: liberada só depois da aprovação do mockup (`mockup.approvedAt`). O contrato vem de `specsfy backend contract` e cobre persistência, regras, rotas de escrita, validação e testes de servidor.",
  ];
}

/** Fills the parts of a Draft spec that the structured MVP answers; template placeholders stay for the refinement. */
export function renderImportedSpec(content: string, input: { feature: MvpFeature; mvp: StructuredMvp; screens: MvpScreen[]; entities: MvpEntity[]; phases: boolean }): string {
  const { feature, mvp, screens, entities, phases } = input;
  let rendered = content
    .replaceAll("| Milestones | |", "| Milestones | M01 |")
    .replaceAll("[Dor observável e contexto.]", () => mvp.problem ?? "Pendente: o MVP não declara o problema.")
    .replaceAll("[Mudança percebida pelo usuário ou negócio.]", () => feature.text)
    .replaceAll("[Capacidade incluída.]", () => `${feature.id}: ${feature.text}`);
  rendered = insertAfterHeading(rendered, "#### Telas e responsabilidades", screens.map(screenLine));
  rendered = insertAfterHeading(rendered, "#### Entidades", entities.map((entity) => `- **${entity.name}** (Mapa de entidades do \`MVP.md\`): campos ${entity.fields.join(", ") || "a definir"}; relações: ${entity.relations || "a definir"}; estados: ${entity.states.join(", ") || "a definir"}.`));
  rendered = insertAfterHeading(rendered, "### 4. Princípios e restrições do projeto", mvp.patterns.length
    ? ["Padrões adotados no `MVP.md` (a pessoa pode trocar qualquer um):", "", ...mvp.patterns.map((pattern) => `- **${pattern.subject}**: ${pattern.pattern}${pattern.reason ? `, porque ${pattern.reason}` : ""}${pattern.situation ? ` (${pattern.situation})` : ""}.`), ""]
    : []);
  if (feature.situation === "parcial") {
    rendered = insertAfterHeading(rendered, "#### Contexto existente", [`- A funcionalidade ${feature.id} está \`parcial\` no \`MVP.md\`: a spec termina o que falta.${feature.sources.length ? ` Fontes: ${feature.sources.map((item) => `\`${item}\``).join(", ")}.` : ""}`]);
  }
  if (phases) rendered = insertAfterHeading(rendered, "### 14. Tarefas", phasesBlock(screens));
  return rendered;
}

function evidenceBlock(feature: MvpFeature, screens: readonly MvpScreen[], entities: readonly MvpEntity[]): string {
  return [
    "## Registros confirmados no MVP",
    "",
    `- Funcionalidade: ${feature.id} (\`${feature.situation}\`) ${feature.text}`,
    ...(screens.length ? [`- Telas: ${screens.map((screen) => `${screen.name} (\`${screen.route}\`)`).join(", ")}.`] : ["- Telas: nenhuma no Mapa de telas (rotina, integração ou e-mail)."]),
    ...(entities.length ? [`- Entidades: ${entities.map((entity) => entity.name).join(", ")}.`] : []),
    ...(feature.sources.length ? [`- Fontes no código: ${feature.sources.map((item) => `\`${item}\``).join(", ")}.`] : []),
    "- Fonte de origem: `MVP.md`. Milestone de origem: `specs/milestones/M01.md`.",
    "",
  ].join("\n");
}

async function createMilestone(root: string, source: string, content: string, mvp: StructuredMvp, items: ImportedItem[], skipped: StructuredImportResult["skipped"], business: string[], phases: boolean): Promise<string> {
  const destination = join(root, "specs", "milestones", "M01.md");
  await mkdir(dirname(destination), { recursive: true });
  const hash = createHash("sha256").update(content).digest("hex");
  const milestone = [
    "# Milestone 1.0",
    "",
    "| Metadado | Valor |",
    "| --- | --- |",
    "| Status | Importada de MVP.md |",
    `| Origem | \`${relative(root, source) || "MVP.md"}\` |`,
    `| Integridade da origem | SHA-256 \`${hash}\` |`,
    "",
    "## Triagem da importação",
    "",
    `- Funcionalidades importadas: ${items.length} (${items.map((item) => item.mvp).join(", ") || "nenhuma"}).`,
    `- Funcionalidades \`existente\`, sem backlog nem spec de construção: ${skipped.length ? skipped.map((item) => item.mvp ?? item.title).join(", ") : "nenhuma"}.`,
    `- Itens de negócio, mantidos só no \`MVP.md\`: ${business.length}.`,
    `- Mapa de telas: ${mvp.screens.length} tela(s). Mapa de entidades: ${mvp.entities.length} entidade(s). Padrões adotados: ${mvp.patterns.length}.`,
    phases ? "- Fluxo `mockup-first`: cada spec separa a fase de interface da fase de servidor." : "- Fluxo `classic`: as specs seguem o modelo padrão.",
    "",
    "## Proveniência e próximos passos",
    "",
    "Cada funcionalidade `parcial` ou `planejada` gera um backlog e uma spec Draft.",
    "A importação não cria Inboxes e não reproduz conteúdo de negócio no Specsfy.",
    "",
  ].join("\n");
  try {
    await writeFile(destination, milestone, { encoding: "utf8", flag: "wx" });
  } catch (e) {
    if ((e as { code?: string }).code === "EEXIST") throw error.usage("specs/milestones/M01.md already exists and is not overwritten.", { path: destination });
    throw e;
  }
  return destination;
}

/**
 * Imports a structured `MVP.md`: milestone M01, then one backlog item and
 * one Draft spec per `parcial` or `planejada` feature, linked by number.
 * Refuses an existing M01, an empty file and apparent secrets.
 */
export async function importStructuredMvp(root: string, input?: { content: string; source: string }): Promise<StructuredImportResult> {
  const found = input ?? (await readMvpSource(root));
  if (!found) throw error.notFound("MVP.md not found in the project nor in the parent repository.");
  const { content, source } = found;
  if (!content.trim()) throw error.usage("MVP.md is empty.");
  if (containsSensitiveData(content)) throw error.usage("MVP.md contains apparent sensitive data; remove it before importing.");
  const mvp = parseStructuredMvp(content);
  const project = await readProjectFile(root);
  const flow = project.data.flow;
  const phases = flow === "mockup-first";
  const business = mvp.features.filter((feature) => feature.business).map((feature) => feature.text);
  const skipped = mvp.features
    .filter((feature) => !feature.business && feature.situation === "existente")
    .map((feature) => ({ mvp: feature.id, title: feature.id ? featureTitle(feature) : feature.text, reason: "existente: the system already does it; no construction spec" }));
  const build = mvp.features.filter((feature) => !feature.business && feature.situation !== "existente" && feature.id);
  const unnumbered = mvp.features.filter((feature) => !feature.business && feature.situation !== "existente" && !feature.id);
  for (const feature of unnumbered) skipped.push({ mvp: null, title: feature.text, reason: "no MVP-NNN number: number the feature to import it" });
  const items: ImportedItem[] = [];
  const pending: Array<{ feature: MvpFeature; title: string; slug: string; screens: MvpScreen[]; entities: MvpEntity[] }> = build.map((feature) => ({
    feature,
    title: featureTitle(feature),
    slug: featureSlug(feature),
    screens: mvp.screens.filter((screen) => screen.features.includes(feature.id!)),
    entities: entitiesOf(feature, mvp.entities),
  }));
  const milestone = await createMilestone(root, source, content, mvp, pending.map(({ feature, title, screens, entities }) => ({
    title, mvp: feature.id!, situation: feature.situation, backlog: "", spec: "", screens: screens.map((screen) => screen.route), entities: entities.map((entity) => entity.name), reason: "",
  })), skipped, business, phases);
  for (const { feature, title, slug, screens, entities } of pending) {
    const roles = [...new Set(screens.flatMap((screen) => screen.roles))];
    const person = roles.length
      ? roles.map((role) => {
        const known = mvp.roles.find((row) => normalizeText(row.role) === normalizeText(role));
        return known?.who ? `${role} (${known.who})` : role;
      }).join(", ")
      : "Lacuna: o Mapa de telas não indica o papel desta funcionalidade.";
    const backlog = await runCreator(root, "specsfy-02-backlog/scripts/iniciar_backlog.mjs", [
      "--title", title,
      "--slug", slug,
      "--idea", `${feature.id} ${feature.text}`,
      "--problem", mvp.problem ?? "Lacuna: o MVP não declara o problema.",
      "--person", person,
      "--result", feature.text,
      "--context", `Funcionalidade ${feature.id} (${feature.situation}) importada de MVP.md e vinculada à milestone M01.`,
    ]);
    const spec = await runCreator(root, "specsfy-03-specify/scripts/iniciar_spec.mjs", ["--title", title, "--slug", slug]);
    await writeTextAtomic(spec, renderImportedSpec(await readFile(spec, "utf8"), { feature, mvp, screens, entities, phases }));
    const specRelative = relative(root, spec);
    let backlogContent = await readFile(backlog, "utf8");
    backlogContent = backlogContent
      .replace("| Status | Captured |", "| Status | Promoted |")
      .replace("| Milestones | |", "| Milestones | M01 |")
      .replace("| Spec promovida | Nenhuma |", () => `| Spec promovida | \`${specRelative}\` |`)
      .replace("## Referências relacionadas\n", () => `${evidenceBlock(feature, screens, entities)}\n## Referências relacionadas\n`);
    backlogContent = setBacklogMvp(backlogContent, [...new Set([...backlogMvpIds(backlogContent), feature.id!])]);
    await writeTextAtomic(backlog, backlogContent);
    const loaded = await readSpecFile(spec);
    loaded.data.mvp = [...new Set([...(Array.isArray(loaded.data.mvp) ? loaded.data.mvp as string[] : []), feature.id!])];
    loaded.data.screens = screens.map((screen) => ({ route: screen.route, name: screen.name, roles: screen.roles, variants: screen.variants }));
    loaded.data.entities = entities.map((entity) => entity.name);
    if (phases) {
      loaded.data.phases = {
        interface: { phase: "mockup", routes: screens.map((screen) => screen.route).filter(Boolean) },
        backend: { phase: "backend", requires: "mockup.approvedAt" },
      };
    }
    await writeSpecFile(loaded);
    items.push({
      title,
      mvp: feature.id!,
      situation: feature.situation,
      backlog: relative(root, backlog),
      spec: specRelative,
      screens: screens.map((screen) => screen.route),
      entities: entities.map((entity) => entity.name),
      reason: `${feature.situation} feature of MVP.md`,
    });
  }
  return {
    milestone: relative(root, milestone),
    source: relative(root, source) || "MVP.md",
    flow,
    phases,
    items,
    skipped,
    business,
    counts: { features: mvp.features.length, screens: mvp.screens.length, entities: mvp.entities.length, patterns: mvp.patterns.length },
  };
}
