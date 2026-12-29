#!/usr/bin/env node
import { existsSync } from "node:fs";
import { readFile, mkdir, writeFile, readdir } from "node:fs/promises";
import { join, relative, resolve } from "node:path";

const START = "<!-- specsfy:database:start -->"; const END = "<!-- specsfy:database:end -->";
const project = resolve(process.argv.includes("--project") ? process.argv[process.argv.indexOf("--project") + 1] : process.cwd());
async function walk(directory) { const files = []; if (!existsSync(directory)) return files; for (const entry of await readdir(directory, { withFileTypes: true })) { if ([".git", "node_modules", "vendor"].includes(entry.name)) continue; const path = join(directory, entry.name); if (entry.isDirectory()) files.push(...await walk(path)); else files.push(path); } return files; }
const structures = [];
const add = (name, kind, source, fields = [], relations = []) => { const found = structures.find((item) => item.name === name && item.source === source); if (found) { found.fields.push(...fields); found.relations.push(...relations); } else structures.push({ name, kind, source, fields, relations }); };
for (const path of await walk(join(project, "database", "migrations"))) if (path.endsWith(".php")) { const text = await readFile(path, "utf8"); for (const match of text.matchAll(/Schema::(?:create|table)\(\s*['"]([^'"]+)/g)) { const fields = [...text.matchAll(/\$table->([A-Za-z_]\w*)\(\s*['"]([^'"]+)/g)].map((item) => `${item[2]}:${item[1]}`); if (text.includes("$table->id()")) fields.unshift("id:id"); add(match[1], "Tabela", relative(project, path).replaceAll("\\", "/"), fields, fields.filter((item) => /:(foreignId|foreignUuid)$/.test(item)).map((item) => item.split(":")[0])); } }
// Laravel for Go: schema.Create/schema.Table(ctx, "tabela", func(table *schema.Blueprint) { table.Tipo("coluna") ... }).
for (const path of await walk(join(project, "database", "migrations"))) if (path.endsWith(".go")) {
  const text = await readFile(path, "utf8");
  const calls = [...text.matchAll(/schema\.(?:Create|Table)\(\s*\w+\s*,\s*"([^"]+)"/g)];
  calls.forEach((match, index) => {
    const body = text.slice(match.index, calls[index + 1]?.index ?? text.length);
    const fields = [...body.matchAll(/\btable\.([A-Z]\w*)\(\s*"([^"]+)"/g)].filter((item) => !["Index", "Unique", "Primary", "DropColumn", "RenameColumn", "Foreign"].includes(item[1])).map((item) => `${item[2]}:${item[1]}`);
    if (/\btable\.ID\(\s*\)/.test(body)) fields.unshift("id:ID");
    if (/\btable\.Timestamps\(\s*\)/.test(body)) fields.push("created_at:Timestamp", "updated_at:Timestamp");
    add(match[1], "Tabela", relative(project, path).replaceAll("\\", "/"), fields, fields.filter((item) => /:(?:ForeignID|ForeignUUID|ForeignUlid)$/.test(item)).map((item) => item.split(":")[0]));
  });
}
/** Divide um texto SQL em comandos, sem comentários e respeitando parênteses e aspas. */
function sqlStatements(text) {
  const source = text.replace(/--[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
  const statements = []; let depth = 0; let quote = null; let current = "";
  for (const char of source) {
    if (quote) { if (char === quote) quote = null; } else if (char === "'" || char === "\"") quote = char; else if (char === "(") depth += 1; else if (char === ")") depth -= 1; else if (char === ";" && depth === 0) { if (current.trim()) statements.push(current.trim()); current = ""; continue; }
    current += char;
  }
  if (current.trim()) statements.push(current.trim());
  return statements;
}
/** Itens separados por vírgula no primeiro nível de parênteses. */
function sqlItems(body) { const items = []; let depth = 0; let current = ""; for (const char of body) { if (char === "(") depth += 1; if (char === ")") depth -= 1; if (char === "," && depth === 0) { items.push(current.trim()); current = ""; } else current += char; } if (current.trim()) items.push(current.trim()); return items; }
const unquote = (name) => name.replace(/^[`"[]|[`"\]]$/g, "");
const sqlTables = new Map();
/** Aplica um arquivo SQL ao modelo, na ordem das migrations: CREATE, ALTER (ADD, DROP, RENAME) e DROP TABLE. */
function applySql(text, source) {
  for (const statement of sqlStatements(text)) {
    let match;
    if ((match = /^CREATE\s+(?:TEMP(?:ORARY)?\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([\x60"[]?[\w.]+[\x60"\]]?)\s*\(([\s\S]*)\)[^)]*$/i.exec(statement))) {
      const table = { fields: new Map(), relations: new Set(), source };
      for (const item of sqlItems(match[2])) {
        const body = item.replace(/^CONSTRAINT\s+\S+\s+/i, "");
        const foreign = /^FOREIGN\s+KEY\s*\(\s*[\x60"[]?(\w+)[\x60"\]]?\s*\)\s*REFERENCES\s+([\x60"[]?[\w.]+[\x60"\]]?)\s*\(\s*[\x60"[]?(\w+)/i.exec(body);
        if (foreign) { table.relations.add(`${foreign[1]} → ${unquote(foreign[2])}.${foreign[3]}`); continue; }
        if (/^(?:PRIMARY|UNIQUE|CHECK|KEY|INDEX)\b/i.test(body)) continue;
        const column = /^[\x60"[]?(\w+)[\x60"\]]?\s+(\w+(?:\s*\([^)]*\))?)/.exec(body);
        if (!column) continue;
        table.fields.set(column[1], column[2].replace(/\s+/g, ""));
        const reference = /\bREFERENCES\s+([\x60"[]?[\w.]+[\x60"\]]?)\s*(?:\(\s*[\x60"[]?(\w+))?/i.exec(body);
        if (reference) table.relations.add(`${column[1]} → ${unquote(reference[1])}.${reference[2] ?? "id"}`);
      }
      sqlTables.set(unquote(match[1]), table);
    } else if ((match = /^ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?(?:ONLY\s+)?([\x60"[]?[\w.]+[\x60"\]]?)\s+([\s\S]+)$/i.exec(statement))) {
      const name = unquote(match[1]); const action = match[2].trim(); const table = sqlTables.get(name);
      const rename = /^RENAME\s+TO\s+([\x60"[]?[\w.]+[\x60"\]]?)$/i.exec(action);
      if (rename) {
        const to = unquote(rename[1]);
        if (table) { sqlTables.delete(name); table.source = source; sqlTables.set(to, table); }
        for (const other of sqlTables.values()) other.relations = new Set([...other.relations].map((relation) => relation.replace(new RegExp(`→ ${name}\\.`), `→ ${to}.`)));
        continue;
      }
      if (!table) continue;
      table.source = source;
      for (const part of sqlItems(action)) {
        let item;
        if ((item = /^ADD\s+(?:COLUMN\s+)?(?:IF\s+NOT\s+EXISTS\s+)?[\x60"[]?(\w+)[\x60"\]]?\s+(\w+(?:\s*\([^)]*\))?)/i.exec(part)) && !/^ADD\s+(?:CONSTRAINT|PRIMARY|UNIQUE|INDEX|KEY|FOREIGN|CHECK)\b/i.test(part)) {
          table.fields.set(item[1], item[2].replace(/\s+/g, ""));
          const reference = /\bREFERENCES\s+([\x60"[]?[\w.]+[\x60"\]]?)\s*(?:\(\s*[\x60"[]?(\w+))?/i.exec(part);
          if (reference) table.relations.add(`${item[1]} → ${unquote(reference[1])}.${reference[2] ?? "id"}`);
        } else if ((item = /^ADD\s+(?:CONSTRAINT\s+\S+\s+)?FOREIGN\s+KEY\s*\(\s*[\x60"[]?(\w+)[\x60"\]]?\s*\)\s*REFERENCES\s+([\x60"[]?[\w.]+[\x60"\]]?)\s*\(\s*[\x60"[]?(\w+)/i.exec(part))) {
          table.relations.add(`${item[1]} → ${unquote(item[2])}.${item[3]}`);
        } else if ((item = /^DROP\s+(?:COLUMN\s+)?(?:IF\s+EXISTS\s+)?[\x60"[]?(\w+)/i.exec(part)) && !/^DROP\s+(?:CONSTRAINT|INDEX|PRIMARY|FOREIGN)\b/i.test(part)) {
          table.fields.delete(item[1]);
          table.relations = new Set([...table.relations].filter((relation) => !relation.startsWith(`${item[1]} →`)));
        } else if ((item = /^RENAME\s+(?:COLUMN\s+)?[\x60"[]?(\w+)[\x60"\]]?\s+TO\s+[\x60"[]?(\w+)/i.exec(part))) {
          if (table.fields.has(item[1])) { table.fields.set(item[2], table.fields.get(item[1])); table.fields.delete(item[1]); }
        } else if ((item = /^(?:ALTER|MODIFY)\s+(?:COLUMN\s+)?[\x60"[]?(\w+)[\x60"\]]?\s+(?:(?:SET\s+DATA\s+)?TYPE\s+)?(\w+(?:\s*\([^)]*\))?)/i.exec(part))) {
          if (table.fields.has(item[1]) && !/^(?:SET|DROP)$/i.test(item[2])) table.fields.set(item[1], item[2].replace(/\s+/g, ""));
        }
      }
    } else if ((match = /^DROP\s+TABLE\s+(?:IF\s+EXISTS\s+)?([\x60"[]?[\w.]+[\x60"\]]?)/i.exec(statement))) {
      sqlTables.delete(unquote(match[1]));
    }
  }
}
const sqlFiles = []; const prismaFiles = [];
for (const path of await walk(project)) { if (path.endsWith(".sql")) sqlFiles.push(path); else if (path.endsWith(".prisma")) prismaFiles.push(path); }
// As migrations SQL entram na ordem dos nomes (0001_, 0002_ ou data), para RENAME e DROP valerem sobre o que veio antes.
for (const path of sqlFiles.sort((a, b) => relative(project, a).localeCompare(relative(project, b)))) {
  if (/(?:^|[\\/])(?:node_modules|\.specsfy|\.agents|\.claude|\.codex)[\\/]/.test(relative(project, path))) continue;
  applySql(await readFile(path, "utf8"), relative(project, path).replaceAll("\\", "/"));
}
for (const [name, table] of sqlTables) add(name, "Tabela SQL", table.source, [...table.fields].map(([field, type]) => `${field}:${type}`), [...table.relations]);
for (const path of prismaFiles) { const text = await readFile(path, "utf8"); const source = relative(project, path).replaceAll("\\", "/"); for (const match of text.matchAll(/model\s+(\w+)\s*\{([\s\S]*?)\}/g)) add(match[1], "Model Prisma", source, match[2].split(/\r?\n/).flatMap((line) => { const item = line.match(/^\s*(\w+)\s+([\w[\]?]+)/); return item ? [`${item[1]}:${item[2]}`] : []; }), match[2].split(/\r?\n/).flatMap((line) => { const item = line.match(/^\s*(\w+)\s+\w+\??\s+@relation\(\s*fields:\s*\[(\w+)\][^)]*references:\s*\[(\w+)\]/); return item ? [`${item[2]} → ${line.match(/^\s*\w+\s+(\w+)/)[1]}.${item[3]}`] : []; })); }
const target = join(project, ".specsfy", "DATABASE.md"); const existing = existsSync(target) ? await readFile(target, "utf8") : ""; const safe = (value) => String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
const sources = [];
const environment = join(project, ".env.example");
if (existsSync(environment)) {
  const connection = (await readFile(environment, "utf8")).match(/^DB_CONNECTION\s*=\s*([A-Za-z0-9_-]+)/m)?.[1]?.toLowerCase();
  const labels = { pgsql: "PostgreSQL", postgres: "PostgreSQL", postgresql: "PostgreSQL", mysql: "MySQL", mariadb: "MariaDB", sqlite: "SQLite", sqlsrv: "SQL Server" };
  const text = await readFile(environment, "utf8");
  // Laravel for Go e Laravel for Rust declaram o banco pelo esquema de DATABASE_URL.
  const scheme = text.match(/^DATABASE_URL\s*=\s*["']?([A-Za-z0-9+_-]+):/m)?.[1]?.toLowerCase();
  if (connection) sources.push(`| Principal | ${labels[connection] ?? connection} | \`.env.example\` (\`DB_CONNECTION\`) |`);
  else if (scheme) sources.push(`| Principal | ${labels[scheme] ?? scheme} | \`.env.example\` (\`DATABASE_URL\`) |`);
}
sources.push(...[...new Set(structures.map((item) => item.source))].map((source) => `| Estrutura | Schema/migration | \`${source}\` |`));
const sourceRows = sources.join("\n") || "| A confirmar | Nenhuma estrutura reconhecida | A confirmar |";
const tableRows = structures.length ? structures.map((item) => `| ${safe(item.name)} | ${safe(item.kind)} | ${safe([...new Set(item.fields)].join(", ") || "A confirmar")} | ${safe([...new Set(item.relations)].join(", ") || "Não detectadas")} | \`${safe(item.source)}\` |`).join("\n") : "| A confirmar | A confirmar | A confirmar | A confirmar | A confirmar |";
const block = `${START}\n| Fonte | Tecnologia/forma | Evidência |\n| --- | --- | --- |\n${sourceRows}\n\n## Estruturas detectadas\n\n| Estrutura | Tipo | Campos | Relações | Fonte |\n| --- | --- | --- | --- | --- |\n${tableRows}\n${END}`;
const updated = existing.includes(START) && existing.includes(END) ? `${existing.split(START)[0]}${block}${existing.split(END).slice(1).join(END)}`.trimEnd() + "\n" : `${(existing.trim() || "# Banco de dados")}\n\n## Inventário detectado\n\n${block}\n`;
if (updated !== existing) { await mkdir(join(project, ".specsfy"), { recursive: true }); await writeFile(target, updated); console.log(target); }
