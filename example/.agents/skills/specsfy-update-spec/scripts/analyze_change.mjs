#!/usr/bin/env node
/** Projeta o impacto entre a spec no Git e a versão no worktree. */
import { existsSync, realpathSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, relative, resolve } from "node:path";
import { spawnSync } from "node:child_process";
/** `git rev-parse --show-toplevel` devolve o caminho físico; a spec precisa estar no mesmo espaço (ex.: /tmp -> /private/tmp no macOS). */
const real = (path) => { try { return realpathSync.native(path); } catch { return path; } };
const areas = { definition: new Set(["problema e resultado", "research e esclarecimentos", "escopo e atores", "principios e restricoes do projeto", "historias de usuario", "cenarios bdd de aceite", "requisitos", "decisoes", "definition of done"]), mockup: new Set(["interfaces e contratos"]), plan: new Set(["plano tecnico", "modelo de dados", "tarefas", "ordem de execucao", "dependencias riscos e suposicoes"]), evidence: new Set(["estrategia tdd", "plano de testes e rastreabilidade", "validacoes"]) };
const normalize = (value) => value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
/** Captura cada ID (US, FR, NFR, AC, BR, API, DEC) com seu bloco completo (título + corpo até próximo heading/item). */
function identifiers(text) {
  const found = new Map();
  const lines = text.split(/\r?\n/u);
  const headingId = /^\s*#{4,6}\s+((?:US|FR|NFR|AC|BR|API|DEC)-\d{3,})\b/u;
  const bulletId = /^\s*[-*+]\s+\*\*((?:US|FR|NFR|AC|BR|API|DEC)-\d{3,})\*\*/u;
  const tableId = /^\s*\|\s*`?((?:US|FR|NFR|AC|BR|API|DEC)-\d{3,})`?\s*\|/u;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const h = headingId.exec(line);
    if (h) {
      const id = h[1];
      const chunk = [line];
      for (let j = i + 1; j < lines.length; j += 1) {
        if (/^\s*#{1,6}\s+/u.test(lines[j])) break;
        chunk.push(lines[j]);
      }
      found.set(id, chunk.join("\n").replace(/\s+/gu, " ").trim());
      continue;
    }
    const b = bulletId.exec(line);
    if (b) {
      const id = b[1];
      const chunk = [line];
      for (let j = i + 1; j < lines.length; j += 1) {
        if (!lines[j].trim() || /^\s*#{1,6}\s+/u.test(lines[j]) || /^\s*[-*+]\s+/u.test(lines[j])) break;
        chunk.push(lines[j]);
      }
      found.set(id, chunk.join("\n").replace(/\s+/gu, " ").trim());
      continue;
    }
    const t = tableId.exec(line);
    if (t && !found.has(t[1])) {
      found.set(t[1], line.replace(/\s+/gu, " ").trim());
    }
  }
  return found;
}
function sections(text) { const matches = [...text.matchAll(/^###\s+(\d+)\.\s+(.+?)\s*$/gm)]; return new Map(matches.map((match, index) => [normalize(match[2]), { number: Number(match[1]), title: match[2].trim(), body: text.slice(match.index + match[0].length, index + 1 < matches.length ? matches[index + 1].index : text.length).trim() }])); }
const SPEC_STATES = ["draft", "defined", "planned", "in-progress", "review", "completed"];
const SPEC_STATE_PATH = /^(.*\/)?specs\/(draft|defined|planned|in-progress|review|completed)\/(\d{4}-[^/]+)\/spec\.md$/;

function readBaseSpec(root, base, specRelative) {
  const direct = spawnSync("git", ["show", `${base}:${specRelative}`], { cwd: root, encoding: "utf8" });
  if (direct.status === 0) return { content: direct.stdout, error: null };
  const match = SPEC_STATE_PATH.exec(specRelative);
  if (match) {
    const [, prefix = "", currentState, slug] = match;
    const found = [];
    for (const state of SPEC_STATES) {
      if (state === currentState) continue;
      const candidate = `${prefix}specs/${state}/${slug}/spec.md`;
      const probe = spawnSync("git", ["show", `${base}:${candidate}`], { cwd: root, encoding: "utf8" });
      if (probe.status === 0) found.push({ path: candidate, content: probe.stdout });
    }
    if (found.length === 1) return { content: found[0].content, error: null };
    if (found.length > 1) {
      return {
        content: "",
        error: `referência-base ambígua em ${base} para ${slug}: ${found.map((item) => item.path).join(", ")}`,
      };
    }
  }
  return { content: "", error: `referência-base indisponível: ${base}:${specRelative}` };
}

const args = process.argv.slice(2); const specInput = args.find((arg) => !arg.startsWith("--")); const base = args.includes("--base") ? args[args.indexOf("--base") + 1] : "HEAD"; const mode = args.includes("--mode") ? args[args.indexOf("--mode") + 1] : "impact"; const json = args.includes("--json");
if (!specInput || !existsSync(specInput) || !["impact", "changelog"].includes(mode)) { console.error("ERRO: spec inexistente ou modo inválido."); process.exitCode = 2; }
else { const spec = real(resolve(specInput)); const rootResult = spawnSync("git", ["rev-parse", "--show-toplevel"], { cwd: dirname(spec), encoding: "utf8" }); const root = rootResult.status === 0 ? resolve(rootResult.stdout.trim()) : null; const specRelative = root ? relative(root, spec).replaceAll("\\", "/") : ""; let error; let old = ""; if (!root || specRelative === ".." || specRelative.startsWith("../")) error = "repositório Git indisponível"; else { const resolved = readBaseSpec(root, base, specRelative); error = resolved.error; old = resolved.content; } if (error) { const payload = { schema_version: 1, mode, result: "error", base, errors: [error] }; console.log(json ? JSON.stringify(payload, null, 2) : `ERRO: ${error}`); process.exitCode = 2; } else { const fresh = await readFile(spec, "utf8"), before = identifiers(old), after = identifiers(fresh), previous = sections(old), current = sections(fresh); const added = [...after.keys()].filter((id) => !before.has(id)).sort(), removed = [...before.keys()].filter((id) => !after.has(id)).sort(), changed = [...after.keys()].filter((id) => before.has(id) && before.get(id) !== after.get(id)).sort(); const titles = [...new Set([...previous.keys(), ...current.keys()])].filter((title) => previous.get(title)?.body !== current.get(title)?.body).sort(); const changedSections = [...new Set(titles.map((title) => (current.get(title) ?? previous.get(title)).number))].sort((a, b) => a - b); const changedAreas = [...new Set(titles.map((title) => { const normalized = normalize((current.get(title) ?? previous.get(title)).title); return Object.entries(areas).find(([, titles]) => titles.has(normalized))?.[0] ?? "unknown"; }))].sort(); const reopen = changedAreas.includes("definition") || changedAreas.includes("unknown") ? "Ato I" : changedAreas.includes("mockup") ? "Ato II" : changedAreas.includes("plan") ? "Ato III" : "Nenhum"; const payload = { schema_version: 1, mode, base, result: "passed", added, removed, changed, errors: [], ...(mode === "impact" ? { changed_sections: changedSections, changed_areas: changedAreas, reopen_from: reopen, invalidated_gates: reopen === "Ato I" ? ["Definition Gate", "Mockup Gate", "Plan Gate", "Delivery Gate"] : reopen === "Ato II" ? ["Mockup Gate", "Plan Gate", "Delivery Gate"] : reopen === "Ato III" ? ["Plan Gate", "Delivery Gate"] : [] } : {}) }; if (json) console.log(JSON.stringify(payload, null, 2)); else if (mode === "impact") { console.log(`Impacto: reabrir de ${payload.reopen_from}`); console.log(`Gates: ${payload.invalidated_gates.join(", ") || "nenhum"}`); } else ["added", "removed", "changed"].forEach((key) => console.log(`${key}: ${payload[key].join(", ") || "nenhum"}`)); } }
