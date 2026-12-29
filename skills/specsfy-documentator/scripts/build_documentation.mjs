#!/usr/bin/env node
/** Reconstrói documentação técnica a partir do código existente, sem sobrescrever notas humanas. */
import { spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, extname, join, relative, resolve } from "node:path";

const START = "<!-- specsfy:documentator:start -->";
const END = "<!-- specsfy:documentator:end -->";
const ignored = new Set([".git", ".agents", ".claude", ".specify", ".venv", "venv", "__pycache__", ".pytest_cache", "node_modules.locked", "build", "coverage", "dist", "docs", "node_modules", "storage", "vendor"]);
const args = process.argv.slice(2);
const project = resolve(args.includes("--project") ? args[args.indexOf("--project") + 1] : process.cwd());
const check = args.includes("--check");
const blank = "Finalidade não descrita nos metadados locais.";

async function json(path) { try { return JSON.parse(await readFile(path, "utf8")); } catch { return {}; } }
async function text(path) { try { return await readFile(path, "utf8"); } catch { return ""; } }
const skip = (name) => ignored.has(name) || name.startsWith("venv_");
async function walk(folder) {
  const output = [];
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    if (skip(entry.name)) continue;
    const path = join(folder, entry.name);
    if (entry.isDirectory()) output.push(...await walk(path)); else output.push(path);
  }
  return output;
}
/** Lista arquivos rastreados e não ignorados pelo Git; devolve null fora de um repositório. */
function gitFiles(folder) {
  const result = spawnSync("git", ["-C", folder, "ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (result.error || result.status !== 0) return null;
  const isFile = (path) => { try { return statSync(path).isFile(); } catch { return false; } };
  return [...new Set(result.stdout.split("\0").filter(Boolean))]
    .filter((local) => !local.split("/").some(skip))
    .map((local) => join(folder, ...local.split("/")))
    .filter(isFile);
}
/** Prefere o Git, que respeita o .gitignore do projeto; a lista fixa vale nos dois caminhos. */
async function sourceFiles(folder) { return (gitFiles(folder) ?? await walk(folder)).sort(); }
function cleanCell(value) {
  return String(value ?? "—").replaceAll("|", "\\|").replace(/\r?\n/gu, " ").trim();
}
function table(headers, rows) {
  return `| ${headers.join(" | ")} |\n| ${headers.map(() => "---").join(" | ")} |\n${rows.map((row) => `| ${row.map(cleanCell).join(" | ")} |`).join("\n")}`;
}
function hasTitleOutside(existing, title) {
  const escaped = title.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  const pattern = new RegExp(`^#\\s+${escaped}\\s*$`, "im");
  if (!existing.trim()) return true;
  if (existing.includes(START) && existing.includes(END)) {
    const outside = `${existing.split(START)[0]}\n${existing.split(END).slice(1).join(END)}`;
    return pattern.test(outside);
  }
  return pattern.test(existing);
}
function merge(existing, title, generated) {
  const escaped = title.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  const body = hasTitleOutside(existing, title)
    ? generated.trim().replace(new RegExp(`^#\\s+${escaped}\\s*(?:\\r?\\n)+`, "i"), "")
    : generated.trim();
  const block = `${START}\n${body}\n${END}`;
  if (existing.includes(START) && existing.includes(END)) return `${existing.split(START)[0]}${block}${existing.split(END).slice(1).join(END)}`.trimEnd() + "\n";
  return `${existing.trim() || `# ${title}`}\n\n${block}\n`;
}
function repo(value) {
  const raw = typeof value === "string" ? value : value?.url ?? "";
  return raw.replace(/^git\+/, "").replace(/\.git$/, "").trim();
}
/** Extrai tabelas, colunas e relações de arquivos SQL reais em ordem de declaração (CREATE TABLE / REFERENCES / ALTER TABLE / DROP TABLE). */
function parseSqlSchema(sqlEntries) {
  const tables = new Map();
  const relations = [];
  const normIdent = (raw) => raw.replace(/^["'`[]|["'`\]]$/gu, "").trim();
  const normType = (raw) => raw.replace(/\s+/gu, " ").replace(/\(.*?\)/gu, "").trim().toLowerCase() || "text";
  for (const { source, content } of sqlEntries) {
    const cleaned = content.replace(/--[^\n]*/gu, "").replace(/\/\*[\s\S]*?\*\//gu, "");
    for (const rawStmt of cleaned.split(";")) {
      const stmt = rawStmt.trim();
      if (!stmt) continue;
      const drop = /^\bDROP\s+TABLE\s+(?:IF\s+EXISTS\s+)?([A-Za-z_"`[\]][\w."`[\]]*)/iu.exec(stmt);
      if (drop) {
        const dropped = normIdent(drop[1].split(".").at(-1));
        tables.delete(dropped);
        for (let i = relations.length - 1; i >= 0; i -= 1) {
          if (relations[i].from === dropped || relations[i].to === dropped) relations.splice(i, 1);
        }
        continue;
      }
      const rename = /^\bALTER\s+TABLE\s+([A-Za-z_"`[\]][\w."`[\]]*)\s+RENAME\s+TO\s+([A-Za-z_"`[\]][\w."`[\]]*)/iu.exec(stmt);
      if (rename) {
        const from = normIdent(rename[1].split(".").at(-1));
        const to = normIdent(rename[2].split(".").at(-1));
        if (tables.has(from)) {
          const entry = tables.get(from);
          tables.delete(from);
          tables.set(to, { ...entry, name: to, source });
        }
        for (const rel of relations) {
          if (rel.from === from) rel.from = to;
          if (rel.to === from) rel.to = to;
        }
        for (const entry of tables.values()) {
          entry.relations = entry.relations.map((r) => r.replace(new RegExp(`->\\s*${from}$`, "u"), `-> ${to}`));
        }
        continue;
      }
      const create = /^\bCREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([A-Za-z_"`[\]][\w."`[\]]*)\s*\(([\s\S]*)\)$/iu.exec(stmt);
      if (create) {
        const tableName = normIdent(create[1].split(".").at(-1));
        const columns = [];
        const tableRelations = [];
        for (const rawLine of create[2].split(/,(?![^()]*\))/gu)) {
          const line = rawLine.trim();
          if (!line) continue;
          const fkConstraint = /\bFOREIGN\s+KEY\s*\(([^)]+)\)\s*REFERENCES\s+([A-Za-z_"`[\]][\w."`[\]]*)/iu.exec(line);
          if (fkConstraint) {
            const target = normIdent(fkConstraint[2].split(".").at(-1));
            tableRelations.push(`-> ${target}`);
            relations.push({ from: target, to: tableName, label: normIdent(fkConstraint[1]) });
            continue;
          }
          if (/^(?:PRIMARY\s+KEY|UNIQUE|CHECK|CONSTRAINT)\b/iu.test(line)) continue;
          const colMatch = /^([A-Za-z_"`[\]][\w"`[\]]*)\s+([A-Za-z]+(?:\s*\([^)]*\))?)/u.exec(line);
          if (!colMatch) continue;
          const colName = normIdent(colMatch[1]);
          const colType = normType(colMatch[2]);
          columns.push({ name: colName, type: colType });
          const inlineRef = /\bREFERENCES\s+([A-Za-z_"`[\]][\w."`[\]]*)/iu.exec(line);
          if (inlineRef) {
            const target = normIdent(inlineRef[1].split(".").at(-1));
            tableRelations.push(`${colName} -> ${target}`);
            relations.push({ from: target, to: tableName, label: colName });
          }
        }
        tables.set(tableName, { name: tableName, columns, relations: tableRelations, source });
      }
    }
  }
  const activeNames = new Set(tables.keys());
  const activeRelations = relations.filter((rel) => activeNames.has(rel.from) && activeNames.has(rel.to));
  return { tables: [...tables.values()], relations: activeRelations };
}
/** Lê finalidade e fonte dos pacotes npm já registrados no arquivo de pacotes. */
function documentedPackages(content) {
  const known = new Map();
  for (const line of content.split(/\r?\n/u)) {
    if (!line.startsWith("| ")) continue;
    const cells = line.replace(/\s*\|\s*$/u, "").slice(1).split(/(?<!\\)\|/u).map((cell) => cell.trim().replaceAll("\\|", "|"));
    if (!["npm", "Terceiro"].includes(cells[0]) || cells.length < 5) continue;
    const entry = { purpose: cells[4] === blank ? "" : cells[4], source: cells[5] ?? "" };
    for (const key of [`${cells[2]}@${cells[3]}`, cells[2]]) if (!known.has(key)) known.set(key, entry);
  }
  return known;
}
function category(path) {
  const value = path.replaceAll("\\", "/");
  if (/(^|\/)(tests?|spec)\//i.test(value) || /\.(test|spec)\./.test(value)) return "Testes";
  if (/\/(Services?|service)\//i.test(value)) return "Serviços";
  if (/\/(routes|api)\//i.test(value) || /route\.(?:ts|js)$/.test(value)) return "Rotas e APIs";
  if (/\/(pages?|views?|app)\//i.test(value) || /page\.(?:tsx?|jsx?)$/.test(value)) return "Páginas";
  if (/\/(components?)\//i.test(value)) return "Componentes";
  if (/(^|\/)(tests?|spec)\//i.test(value) || /\.(test|spec)\./.test(value)) return "Testes";
  return "Outras fontes";
}
function symbols(content) {
  return [...new Set([...content.matchAll(/\b(?:class|function|interface|enum)\s+([A-Z_a-z][\w]*)|\b(?:const|function)\s+([A-Z][\w]*)/g)].map((match) => match[1] ?? match[2]).filter(Boolean))].slice(0, 8).join(", ");
}

if (!existsSync(project)) {
  console.error(`projeto inexistente: ${project}`);
  process.exitCode = 2;
} else {
  const files = await sourceFiles(project);
  const manifests = files.filter((path) => path.endsWith("package.json"));
  const rootPackage = await json(join(project, "package.json"));
  const composer = await json(join(project, "composer.json"));
  const rows = [];
  const push = (manager, scope, name, version, purpose = blank, source = "") => rows.push([manager, scope, name, version, purpose, source]);
  const addManifest = (manifest, nodeScope = false) => {
    for (const [scope, values] of [["produção", manifest.dependencies], ["desenvolvimento", manifest.devDependencies], ["opcional", manifest.optionalDependencies], ["peer", manifest.peerDependencies]]) for (const [name, version] of Object.entries(values ?? {})) push("npm", scope, name, version);
  };
  addManifest(rootPackage);
  for (const path of manifests.filter((path) => path !== join(project, "package.json"))) addManifest(await json(path));
  for (const [scope, values] of [["produção", composer.require], ["desenvolvimento", composer["require-dev"]]]) for (const [name, version] of Object.entries(values ?? {})) push("Composer", scope, name, version);
  const composerLock = await json(join(project, "composer.lock"));
  for (const item of [...(composerLock.packages ?? []), ...(composerLock["packages-dev"] ?? [])]) push("Composer", "transitiva", item.name, item.version, item.description ?? blank, repo(item.source));
  function legacyLock(dependencies) { for (const [name, item] of Object.entries(dependencies ?? {})) { push("npm", "transitiva", name, item?.version ?? "—", item?.description ?? blank, repo(item?.repository)); legacyLock(item?.dependencies); } }
  for (const lockPath of files.filter((path) => path.endsWith("package-lock.json"))) {
    const lock = await json(lockPath);
    for (const [key, item] of Object.entries(lock.packages ?? {})) if (key.includes("node_modules/")) push("npm", "transitiva", key.split("node_modules/").at(-1), item?.version ?? "—", item?.description ?? blank, repo(item?.repository));
    legacyLock(lock.dependencies);
  }
  const metadataRoots = [...new Set([project, ...manifests.map(dirname)])];
  // node_modules varia com a instalação e a plataforma. A conferência usa só o que está
  // versionado; a gravação lê os pacotes instalados e conserva o que já estava registrado.
  const documented = documentedPackages((await text(join(project, ".specsfy", "PACKAGES.md"))) || (await text(join(project, "docs", "packages.md"))));
  for (const row of rows) {
    if (row[0] !== "npm") continue;
    const known = documented.get(`${row[2]}@${row[3]}`) ?? documented.get(row[2]);
    if (known?.purpose) row[4] = known.purpose;
    if (known?.source) row[5] = known.source;
    for (const root of check ? [] : metadataRoots) {
      const metadata = await json(join(root, "node_modules", row[2], "package.json"));
      if (Object.keys(metadata).length) {
        const desc = String(metadata.description ?? "").replace(/\r?\n/gu, " ").trim();
        if (desc) row[4] = desc;
        if (repo(metadata.repository)) row[5] = repo(metadata.repository);
        break;
      }
    }
  }
  const seen = new Set();
  const packages = rows.filter((row) => { const key = `${row[0]}:${row[1]}:${row[2]}:${row[3]}`; if (seen.has(key)) return false; seen.add(key); return true; });
  const code = files.filter((path) => [".astro", ".css", ".go", ".mjs", ".cjs", ".py", ".js", ".jsx", ".php", ".rb", ".rs", ".ts", ".tsx", ".vue"].includes(extname(path)) || path.endsWith(".blade.php"));
  const testFiles = code.filter((path) => category(relative(project, path)) === "Testes");
  const declared = Object.keys({ ...(rootPackage.dependencies ?? {}), ...(rootPackage.devDependencies ?? {}), ...(composer.require ?? {}), ...(composer["require-dev"] ?? {}) });
  const frameworks = [["astro", "Astro"], ["next", "Next.js"], ["react", "React"], ["laravel/framework", "Laravel"]].flatMap(([key, label]) => declared.includes(key) ? [label] : []);
  const runner = declared.includes("pestphp/pest") ? "Pest" : declared.includes("vitest") ? "Vitest" : declared.includes("phpunit/phpunit") || files.some((path) => /phpunit\.xml(?:\.dist)?$/.test(path)) ? "PHPUnit" : "não identificado";
  const scripts = Object.entries({ ...(rootPackage.scripts ?? {}), ...(composer.scripts ?? {}) }).map(([name, value]) => `${name}: ${typeof value === "string" ? value : "comando composto"}`);
  const applicationRows = [];
  for (const path of code.filter((path) => category(relative(project, path)) !== "Testes")) {
    const local = relative(project, path).replaceAll("\\", "/");
    applicationRows.push([category(local), local, symbols(await text(path)) || "—"]);
  }
  const frontendFiles = code.filter((path) => /\.(?:tsx|jsx|vue|astro|css)$/.test(path) || /tailwind\.config/.test(path));
  const frontendContent = await Promise.all(frontendFiles.map(text));
  const tailwind = declared.includes("tailwindcss") || frontendFiles.some((path) => /tailwind\.config/.test(path)) || frontendContent.some((item) => item.includes("tailwindcss"));
  const tokens = [...new Set(frontendContent.flatMap((item) => [...item.matchAll(/--[\w-]+/g)].map((match) => match[0])))];
  const persistenceFiles = files.filter((path) => /migration|prisma|\.sql$|(?:^|\/)(?:db\/migrate|alembic\/versions)\//i.test(path));
  const sqlEntries = await Promise.all(
    persistenceFiles
      .filter((path) => path.toLowerCase().endsWith(".sql"))
      .map(async (path) => ({ source: relative(project, path).replaceAll("\\", "/"), content: await text(path) })),
  );
  const parsedSql = parseSqlSchema(sqlEntries);
  const erDiagramLines = parsedSql.tables.length
    ? [
        ...parsedSql.tables.flatMap((tbl) => [
          `  ${tbl.name} {`,
          ...(tbl.columns.length ? tbl.columns.map((col) => `    ${col.type} ${col.name}`) : ["    string id"]),
          "  }",
        ]),
        ...parsedSql.relations.map((rel) => `  ${rel.from} ||--o{ ${rel.to} : ${rel.label}`),
      ]
    : ["  ENTITY { string id }"];
  const databaseSection = parsedSql.tables.length
    ? `## Fontes de persistência\n\n${table(["Arquivo"], persistenceFiles.map((path) => [relative(project, path).replaceAll("\\", "/")]))}\n\n## Estruturas confirmadas\n\n${table(["Tabela", "Colunas", "Relações", "Fonte"], parsedSql.tables.map((tbl) => [tbl.name, tbl.columns.map((col) => `${col.name}:${col.type}`).join(", ") || "—", tbl.relations.join(", ") || "—", tbl.source]))}\n\n\`\`\`mermaid\nerDiagram\n${erDiagramLines.join("\n")}\n\`\`\``
    : `## Fontes de persistência\n\n${table(["Arquivo"], persistenceFiles.map((path) => [relative(project, path).replaceAll("\\", "/")]).concat([["Nenhuma estrutura confirmada além das fontes listadas."]]))}\n\n\`\`\`mermaid\nerDiagram\n  ENTITY { string id }\n\`\`\``;
  const docData = {
    "README.md": ["Documentação técnica", `## Visão geral\n\n- Frameworks detectados: ${frameworks.join(", ") || "não identificados"}.\n- Arquivos de código: ${code.length}.\n- Arquivos de teste: ${testFiles.length}.\n\n## Roteiro\n\n- [Arquitetura](architecture.md)\n- [Aplicação](application.md)\n- [Banco de dados](database.md)\n- [Testes](testing.md)\n- [Pacotes](packages.md)`],
    "architecture.md": ["Arquitetura", `## Componentes\n\n${table(["Tipo", "Quantidade"], [["Código", code.length], ["Testes", testFiles.length]])}\n\n## Diagramas\n\n\`\`\`mermaid\nflowchart TD\n  Application[Aplicação]\n\`\`\`\n\n\`\`\`mermaid\nclassDiagram\n  class Application\n\`\`\``],
    "application.md": ["Aplicação e implementações", `## Superfícies\n\nCategorias: Serviços, Rotas e APIs, Páginas, Componentes, Testes e Outras fontes.\n\nRelação: relaciona cada arquivo observado à sua superfície.\n\n${table(["Categoria", "Arquivo", "Símbolos"], applicationRows.length ? applicationRows : [["Outras fontes", "—", "Nenhum arquivo de código encontrado"]])}`],
    "database.md": ["Banco de dados", databaseSection],
    "flows.md": ["Fluxos", "## Fluxo principal\n\n```mermaid\nflowchart LR\n  Entrada --> Aplicação --> Saída\n```\n\n```mermaid\nsequenceDiagram\n  participant Cliente\n  participant Aplicação\n  Cliente->>Aplicação: requisição\n```"],
    "testing.md": ["Testes", `## Resumo\n\n- Arquivos de teste: ${testFiles.length}.\n- Runner: ${runner}.\n- Scripts: ${scripts.join("; ") || "não declarados"}.\n\n${table(["Arquivo"], testFiles.map((path) => [relative(project, path)]).concat(testFiles.length ? [] : [["Nenhum teste identificado"]]))}`],
    "frontend.md": ["Frontend e design system", `## Superfícies observadas\n\n- Componentes, páginas ou views: ${frontendFiles.length}.\n- Tailwind: ${tailwind ? "detectado" : "não identificado"}.\n- Tokens CSS: ${tokens.join(", ") || "não identificados"}.\n\n${table(["Arquivo"], frontendFiles.map((path) => [relative(project, path)]).concat(frontendFiles.length ? [] : [["Nenhuma superfície frontend identificada"]]))}`],
    "packages.md": ["Pacotes e bibliotecas", `## Inventário\n\n${table(["Categoria", "Escopo", "Pacote", "Versão", "Finalidade", "Fonte", "GitHub"], packages.map((row) => [row[0] === "npm" ? "Terceiro" : row[0], row[1], row[2], row[3], row[4], row[5], row[5].includes("github.com") ? row[5] : "—"]))}`],
    "integrations.md": ["Integrações", "## Configuração\n\nValores de ambiente e integrações são documentados apenas pelos nomes declarados localmente, sem segredos."],
    "decisions.md": ["Decisões técnicas", "## Política\n\nDecisões explícitas em `PROJECT.md` e `.specsfy/` prevalecem sobre inferências deste documento."],
  };
  for (const name of parsedSql.tables.length ? ["architecture.md", "flows.md"] : ["architecture.md", "database.md", "flows.md"]) {
    docData[name][1] = "Os diagramas são exemplos de formato. Eles não representam relações confirmadas da aplicação.\n\n" + docData[name][1];
  }
  const targets = {...Object.fromEntries(Object.entries(docData).map(([name, [title]]) => [join(project, "docs", name), [title, docData[name][1]]])), [join(project, ".specsfy", "PACKAGES.md")]: ["Pacotes e bibliotecas", `# Pacotes e bibliotecas\n\n${table(["Gerenciador", "Escopo", "Pacote", "Versão", "Finalidade", "Fonte"], packages)}`]};
  const stale = [];
  for (const [path, [title, generated]] of Object.entries(targets)) {
    const current = await text(path);
    const expected = merge(current, title, generated);
    if (current !== expected) stale.push(relative(project, path).replaceAll("\\", "/"));
    if (!check && current !== expected) { await mkdir(dirname(path), { recursive: true }); await writeFile(path, expected); }
  }
  if (check) {
    if (stale.length) {
      console.error(`Documentação desatualizada: ${stale.join(", ")}`);
      process.exitCode = 1;
    } else {
      console.log("Documentação atualizada: nenhuma mudança necessária.");
    }
  } else if (stale.length) {
    console.log(`Documentação gravada (${stale.length}):\n${stale.map((item) => `- ${item}`).join("\n")}`);
  } else {
    console.log("Documentação atualizada: nada mudou.");
  }
}
