#!/usr/bin/env node
/** Valida evidência material das tarefas concluídas no contrato opt-in. */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve, relative, isAbsolute } from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { parseEnv } from "node:util";

const IN_MEMORY_TEST_CMD = /(?:^|[\s;&|])(?:php\s+artisan\s+test|(?:\.\/)?vendor\/bin\/(?:pest|phpunit)|specsfy\s+test)(?:\s|$)/i;
const MIGRATION_TEST_TRAIT = /\b(?:RefreshDatabase|DatabaseMigrations)\b/u;

/** Confere se `.env.testing` configura SQLite em memória (`DB_CONNECTION=sqlite` e `DB_DATABASE=:memory:`). */
async function usesInMemorySqliteTesting(root) {
  const envPath = resolve(root, ".env.testing");
  if (!existsSync(envPath)) return false;
  try {
    const parsed = parseEnv(await readFile(envPath, "utf8"));
    return String(parsed.DB_CONNECTION ?? "").trim().toLowerCase() === "sqlite"
      && String(parsed.DB_DATABASE ?? "").trim() === ":memory:";
  } catch {
    return false;
  }
}

/** Verifica se algum arquivo de teste listado em `files` da tarefa ou da spec usa `RefreshDatabase` ou `DatabaseMigrations`. */
async function hasInMemoryMigrationTest(root, taskFiles, allEvidence) {
  const candidates = new Set();
  const collect = (list) => {
    if (!Array.isArray(list)) return;
    for (const file of list) {
      if (typeof file !== "string") continue;
      const normalized = file.replaceAll("\\", "/");
      if (/(?:^|\/)tests?\/.+\.php$|Test\.php$/i.test(normalized)) candidates.add(file);
    }
  };
  collect(taskFiles);
  for (const item of allEvidence.values()) collect(item?.files);
  for (const file of candidates) {
    const candidate = resolve(root, file);
    if (!insideRoot(root, candidate) || !existsSync(candidate)) continue;
    try {
      const content = await readFile(candidate, "utf8");
      if (MIGRATION_TEST_TRAIT.test(content)) return true;
    } catch {
      // Ignora arquivo ilegível.
    }
  }
  return false;
}

/** Usa o caminho relativo para conferir contenção em Windows e POSIX. */
const insideRoot = (root, candidate) => {
  const inner = relative(root, candidate);
  return !/^\.\.(?:[\\/]|$)/u.test(inner) && !isAbsolute(inner);
};

/**
 * Lê padrões adicionais do consumidor, sem executar os comandos registrados.
 * Ausência mantém os runners nativos; configuração inválida reprova o contrato.
 * As expressões usam a sintaxe de RegExp do JavaScript, sem flags implícitas.
 */
async function loadMigrationPatterns(root, errors) {
  const patterns = { apply: [], status: [], paths: [] };
  const path = resolve(root, ".specsfy/migrations.json");
  let source;
  try {
    source = await readFile(path, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return patterns;
    errors.push(`.specsfy/migrations.json: ${error.message}`);
    return patterns;
  }
  try {
    const config = JSON.parse(source);
    if (!config || typeof config !== "object" || Array.isArray(config)) {
      throw new Error("esperado um objeto com paths ou com apply e status");
    }
    if (config.paths !== undefined) patterns.paths = migrationFolders(config.paths);
    // Só com paths, o projeto usa os comandos nativos; apply e status andam juntos.
    const runner = config.apply !== undefined || config.status !== undefined;
    if (!runner && config.paths === undefined) throw new Error("declare paths ou apply e status");
    for (const name of runner ? ["apply", "status"] : []) {
      if (!Array.isArray(config[name]) || !config[name].length) {
        throw new Error(`${name} exige uma lista não vazia de expressões`);
      }
      patterns[name] = config[name].map((pattern) => {
        if (typeof pattern !== "string" || !pattern.trim()) {
          throw new Error(`${name} exige expressões em strings não vazias`);
        }
        return new RegExp(pattern);
      });
    }
  } catch (error) {
    errors.push(`.specsfy/migrations.json: ${error.message}`);
    return { apply: [], status: [], paths: [] };
  }
  return patterns;
}

/**
 * Comandos de migration do próprio projeto, lidos dos scripts do
 * `package.json` (SQL puro, SQLite, Knex e outros runners sem padrão nativo).
 * Aplicação: script `migrate`, `db:migrate` ou `migrate:up|apply|run|latest|deploy`.
 * Conferência: `db:status`, `migrate:status` ou `migrations:list`.
 * Script que apaga, recria ou zera o banco nunca conta.
 */
async function projectMigrationScripts(root) {
  const found = { apply: [], status: [] };
  let scripts;
  try {
    scripts = JSON.parse(await readFile(resolve(root, "package.json"), "utf8")).scripts;
  } catch {
    return found;
  }
  if (!scripts || typeof scripts !== "object") return found;
  const destructive = /\b(?:fresh|reset|refresh|rollback|down|drop|wipe|clean|truncate)\b|\brm\s+-|DROP\s+(?:TABLE|DATABASE|SCHEMA)|TRUNCATE/iu;
  for (const [name, body] of Object.entries(scripts)) {
    if (typeof body !== "string" || destructive.test(name) || destructive.test(body)) continue;
    if (/^(?:db:)?migrat(?:e|ions?)(?::(?:up|apply|run|latest|deploy))?$/u.test(name)) found.apply.push(name);
    else if (/^(?:db:status|(?:db:)?migrat(?:e|ions?):(?:status|list))$/u.test(name)) found.status.push(name);
  }
  return found;
}

/** Verdadeiro quando o comando chama um dos scripts pelo gerenciador de pacotes. */
function runsProjectScript(command, names) {
  return names.some((name) => {
    const quoted = name.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
    return new RegExp(`(?:^|[;&|]\\s*)(?:npm\\s+run(?:-script)?|pnpm(?:\\s+run)?|yarn(?:\\s+run)?|bun\\s+run|node\\s+--run)\\s+${quoted}(?=\\s|$)`, "u").test(command.trim());
  });
}

/** Normaliza as pastas de `paths`: relativas à raiz do projeto, sem sair dela. */
function migrationFolders(paths) {
  if (!Array.isArray(paths) || !paths.length) throw new Error("paths exige uma lista não vazia de pastas");
  return paths.map((path) => {
    const folder = typeof path === "string" ? path.trim().replaceAll("\\", "/").replace(/^(?:\.\/)+/u, "").replace(/\/+$/u, "") : "";
    if (!folder || folder === "." || /^(?:\/|[A-Za-z]:)/u.test(folder) || folder.split("/").includes("..")) throw new Error("paths exige pastas relativas à raiz do projeto");
    return folder;
  });
}

/** Tarefas R abertas das seções `Comentários e revisão` e `Rodada de bugs`; o script roda sozinho, sem importar outra skill. */
function openReviewTasks(text) {
  const open = []; let inReview = false, level = 0;
  for (const line of text.split(/\r?\n/u)) {
    const heading = /^(#{1,6})[ \t]/u.exec(line);
    if (heading) { const opening = /^(#{1,6})[ \t]+(?:\d+\.[ \t]+)?(?:Coment[aá]rios e revis[aã]o|Rodada de bugs)[ \t]*$/u.exec(line.trimEnd()); if (opening) { inReview = true; level = opening[1].length; } else if (inReview && heading[1].length <= level) inReview = false; continue; }
    const task = inReview && /^\s?[-*+]\s*\[([ xX~!])\]\s+(?:\*\*|`)?(R\d+)\b/u.exec(line);
    if (task && task[1].toLowerCase() !== "x") open.push(task[2]);
  }
  return open;
}

const args = process.argv.slice(2); const values = args.filter((arg) => !arg.startsWith("--")); const [spec, root] = values; const option = (name) => args.includes(name) ? args[args.indexOf(name) + 1] : undefined; const json = args.includes("--json"); const delivery = args.includes("--delivery"); const taskFilter = option("--task"); const attestation = option("--attestation");
if (!spec || !root || !existsSync(spec) || !existsSync(root)) { console.error("ERRO: spec ou raiz inexistente."); process.exitCode = 2; }
else {
  const specPath = resolve(spec); const rootPath = resolve(root); const text = await readFile(specPath, "utf8"); const contract = text.match(/^\|\s*Evidence Contract\s*\|\s*(\d+)\s*\|\s*$/imu); let payload;
  if (!contract) payload = { schema_version: 1, result: "passed", mode: "legacy", commands_mode: "declared", commands_declared: 0, tasks: [], errors: [], warnings: ["Evidence Contract ausente; compatibilidade legada aplicada."] };
  else if (contract[1] !== "1") payload = { schema_version: 1, result: "failed", mode: "strict", commands_mode: "declared", commands_declared: 0, tasks: [], errors: [`Evidence Contract não suportado: ${contract[1]}`], warnings: [] };
  else {
    const definitions = new Set([...text.matchAll(/\b(?:US|FR|NFR|AC|BR|API)-\d{3,}\b/g)].map((item) => item[0])); const errors = []; const evidence = new Map();
    const migrationPatterns = await loadMigrationPatterns(rootPath, errors);
    const inMemorySqlite = await usesInMemorySqliteTesting(rootPath);
    const projectScripts = await projectMigrationScripts(rootPath);
    for (const found of text.matchAll(/^\s*<!--\s*specsfy:evidence\s+(\{.*?\})\s*-->\s*$/gm)) { try { const item = JSON.parse(found[1]); if (typeof item.task !== "string") errors.push("evidence sem task"); else { if (evidence.has(item.task)) errors.push(`${item.task}: evidence duplicada`); evidence.set(item.task, item); } } catch (error) { errors.push(`evidence JSON inválido: ${error.message}`); } }
    const reports = [];
    let commandsDeclared = 0;
    for (const found of text.matchAll(/^- \[([ xX~!])\] (T\d{3,})\b(.+?)[—-] Refs: (.+?) [—-] Depends:/gm)) { const complete = found[1].toLowerCase() === "x"; const id = found[2]; const taskText = found[3]; const migration = taskText.includes("[MIGRATION]"); if (taskFilter && taskFilter !== id) continue; if (delivery && migration && !complete) { const taskErrors = ["migration planejada ainda não foi concluída"]; reports.push({ task: id, errors: taskErrors }); errors.push(`${id}: ${taskErrors[0]}`); continue; } if (!complete || (!taskText.includes("[CODE]") && !migration && !(attestation && evidence.has(id)))) continue; const item = evidence.get(id); const taskErrors = []; if (!item) taskErrors.push("evidence ausente"); else { if (Array.isArray(item.commands)) commandsDeclared += item.commands.length; if (!Array.isArray(item.refs) || !item.refs.length) taskErrors.push("refs ausentes"); else { const invalid = item.refs.filter((ref) => typeof ref !== "string" || !definitions.has(ref)); if (invalid.length) taskErrors.push(`refs inválidas: ${invalid.join(", ")}`); } if (!Array.isArray(item.files) || !item.files.length) taskErrors.push("files ausentes"); else for (const file of item.files) { const candidate = resolve(rootPath, String(file)); if (typeof file !== "string" || !insideRoot(rootPath, candidate) || !existsSync(candidate)) taskErrors.push(`arquivo inexistente ou inseguro: ${file}`); } if (!Array.isArray(item.commands) || !item.commands.length) taskErrors.push("comando sem run ou exit 0"); else for (const command of item.commands) { if (!command || typeof command.run !== "string" || !command.run) taskErrors.push("comando sem run válido"); else if (command.expect !== undefined && !Number.isInteger(command.expect)) taskErrors.push(`comando "${command.run}" com expect inválido`); else if (!Number.isInteger(command.exit)) taskErrors.push(`comando "${command.run}" sem exit inteiro`); else { const expected = command.expect === undefined ? 0 : command.expect; if (command.exit !== expected) taskErrors.push(`comando "${command.run}": exit ${command.exit} diferente do esperado ${expected}`); } } if (migration) { const files = Array.isArray(item.files) ? item.files : []; const commands = Array.isArray(item.commands) ? item.commands.filter((command) => command?.exit === 0 && typeof command.run === "string").map((command) => command.run) : []; const migrationFile = files.some((file) => typeof file === "string" && (/(?:^|\/)(?:database\/migrations|migrations|prisma\/migrations|supabase\/migrations|db\/migrate|db\/migrations|db\/migration|drizzle|alembic\/versions)\//i.test(file) || migrationPatterns.paths.some((folder) => file.replaceAll("\\", "/").replace(/^(?:\.\/)+/u, "").startsWith(`${folder}/`)))); const inMemoryVerified = inMemorySqlite && commands.some((command) => IN_MEMORY_TEST_CMD.test(command)) && await hasInMemoryMigrationTest(rootPath, files, evidence); const applied = inMemoryVerified || commands.some((command) => /(?:artisan\s+migrate\b(?!:status)|(?:go\s+run\s+\S+|laravel|cargo\s+run(?:\s+(?!--(?:\s|$))-\S+)*\s+--)\s+migrate\b(?!:status)|prisma\s+migrate\s+(?:deploy|dev)|supabase\s+(?:db\s+push|migration\s+up)|(?:flyway|liquibase)\s+migrate\b|(?:rails|rake)\s+db:migrate(?![:\w])|alembic\b[^;&|]*\supgrade\b|manage\.py\s+migrate\b|sqlx\s+migrate\s+run\b|dotnet\s+ef\s+database\s+update\b|drizzle-kit\s+migrate\b|(?:wrangler|cf)\b(?=[^;&|]*\s--local(?:=true)?(?=\s|$))(?![^;&|]*\s(?:--remote|--preview|--no-local|--local=(?!true)|--local\s+false))[^;&|]*\bd1\s+migrations\s+apply\b|goose\b[^;&|]*\sup\b|dbmate\s+(?:up|migrate)\b|\bmvnw?\b[^;&|]*flyway:migrate\b|gradlew?\b[^;&|]*flywayMigrate\b)/i.test(command) || migrationPatterns.apply.some((pattern) => pattern.test(command)) || runsProjectScript(command, projectScripts.apply)); const verified = inMemoryVerified || commands.some((command) => /(?:artisan\s+migrate:status|(?:go\s+run\s+\S+|laravel|cargo\s+run(?:\s+(?!--(?:\s|$))-\S+)*\s+--)\s+migrate:status\b|prisma\s+migrate\s+status|supabase\s+migration\s+list|(?:flyway|liquibase)\s+(?:info|status)\b|(?:rails|rake)\s+db:migrate:status\b|alembic\b[^;&|]*\s(?:current|check)\b|manage\.py\s+showmigrations\b|sqlx\s+migrate\s+info\b|dotnet\s+ef\s+migrations\s+list\b|(?:wrangler|cf)\b[^;&|]*\bd1\s+migrations\s+list\b|goose\b[^;&|]*\sstatus\b|dbmate\s+status\b|\bmvnw?\b[^;&|]*flyway:info\b|gradlew?\b[^;&|]*flywayInfo\b)/i.test(command) || migrationPatterns.status.some((pattern) => pattern.test(command)) || runsProjectScript(command, projectScripts.status)); if (!migrationFile) taskErrors.push("migration não aparece nos arquivos produzidos"); if (!applied) taskErrors.push("comando de aplicação da migration ausente"); if (!verified) taskErrors.push(inMemorySqlite ? "comando de conferência da migration ausente: SQLite :memory: no .env.testing exige registrar specsfy test com exit 0 e um arquivo de teste com RefreshDatabase ou DatabaseMigrations em files da tarefa ou da spec. migrate:status em outro processo não compartilha esse banco." : "comando de conferência da migration ausente"); } } reports.push({ task: id, errors: taskErrors }); errors.push(...taskErrors.map((message) => `${id}: ${message}`)); }
    if (delivery) { const openReviews = openReviewTasks(text); if (openReviews.length) errors.push(`tarefas de revisão abertas (Comentários e revisão ou Rodada de bugs): ${openReviews.join(", ")}`); }
    if (attestation) { try { const statement = JSON.parse(await readFile(attestation, "utf8")); if (statement.schema_version !== 2 || statement.result !== "passed") errors.push("atestação exige schema_version 2 com result passed"); if (!/^[0-9a-f]{64}$/.test(String(statement.policy_digest ?? ""))) errors.push("atestação possui policy_digest inválido"); const current = spawnSync("git", ["rev-parse", "HEAD"], { cwd: rootPath, encoding: "utf8" }).stdout.trim(); if (statement.commit_sha != null && statement.commit_sha !== current) errors.push(`commit divergente: atestado=${statement.commit_sha} atual=${current}`); const bindings = new Map((statement.evidence_bindings ?? []).filter((binding) => binding?.spec === relative(rootPath, specPath).replaceAll("\\", "/")).map((binding) => [binding.task, binding])); for (const report of reports) { const binding = bindings.get(report.task); const inline = evidence.get(report.task); if (!binding) { errors.push(`${report.task}: binding atestado ausente`); continue; } if (JSON.stringify(binding.refs) !== JSON.stringify(inline.refs) || JSON.stringify(binding.commands) !== JSON.stringify(inline.commands)) errors.push(`${report.task}: dados atestados divergentes`); for (const file of inline.files ?? []) { if (typeof file !== "string") continue; const currentHash = createHash("sha256").update(await readFile(resolve(rootPath, file))).digest("hex"); if (binding.files?.[file] !== currentHash) errors.push(`${report.task}: hash divergente para ${file}`); } } } catch (error) { errors.push(`atestação inválida: ${error.message}`); } }
    payload = { schema_version: 1, result: errors.length ? "failed" : "passed", mode: attestation ? "attested" : "strict", commands_mode: "declared", commands_declared: commandsDeclared, tasks: reports, errors, warnings: [] };
  }
  if (json) console.log(JSON.stringify(payload, null, 2)); else { console.log(`Evidência: ${payload.result.toUpperCase()} (${payload.mode})`); console.log(`Comandos: ${payload.commands_declared} lido(s) como declarado(s), sem execução.`); payload.errors.forEach((error) => console.log(`ERRO: ${error}`)); payload.warnings.forEach((warning) => console.log(`AVISO: ${warning}`)); }
  process.exitCode = payload.result === "passed" ? 0 : 1;
}
