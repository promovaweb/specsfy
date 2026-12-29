/**
 * Proteção do banco de testes para as stacks fora do Laravel. Cada stack tem
 * uma regra equivalente à do `.env.testing` do Laravel: o teste só roda contra
 * um banco que se prova de teste e diferente do de desenvolvimento. Na dúvida,
 * a conferência devolve pendência. Nenhum valor de conexão vai para a saída.
 */
import { existsSync } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { parseEnv } from "node:util";
import { resolveStack, stackSignals } from "./stacks.mjs";

/** Comandos de teste das stacks atendidas por este módulo. */
export const OTHER_TEST_COMMAND = /\b(?:(?:bin\/)?rails\s+test|rake\s+test|rspec|pytest|manage\.py\s+test|go\s+test|cargo\s+(?:test|nextest)|bun\s+test|vitest|jest|playwright\s+test|(?:npm|pnpm|yarn|bun)(?:\s+run)?\s+test(?::[\w-]+)?|dotnet\s+test|(?:\.\/)?mvnw?\s+(?:\S+\s+)*(?:test|verify)|(?:\.\/)?gradlew?\s+(?:\S+\s+)*test|specsfy\s+test)\b/iu;
/** Comandos de migration das stacks atendidas por este módulo. */
export const OTHER_MIGRATION_COMMAND = /\b(?:(?:bin\/)?(?:rails|rake)\s+db:migrate\b(?!:status)|manage\.py\s+migrate\b|alembic\b[^;&|]*\supgrade\b|prisma\s+migrate\s+(?:deploy|dev)\b|drizzle-kit\s+migrate\b|sqlx\s+migrate\s+run\b|dotnet\s+ef\s+database\s+update\b|flyway\b[^;&|]*\bmigrate\b|(?:wrangler|cf)\b[^;&|]*\bd1\s+migrations\s+apply\b|goose\b[^;&|]*\sup\b|dbmate\s+(?:up|migrate)\b)/iu;

/**
 * Subcomandos de D1 que só leem ou só criam arquivo local. Todo o resto
 * (migrations apply, query, raw, execute, delete, edit, create, undelete,
 * time-travel, insights settings e o que a ajuda trouxer depois) escreve.
 */
const D1_READ_ONLY = [["list"], ["get"], ["info"], ["export"], ["migrations", "list"], ["migrations", "create"], ["insights", "databases"], ["insights", "queries"], ["insights", "recommendations"]];
/** Subcomandos que agem na conta, sem banco local: recusados mesmo com --local. */
const D1_ACCOUNT_ONLY = new Set(["create", "delete", "edit", "undelete", "time-travel", "insights"]);
/** Opções cujo valor é texto livre: um `--local` logo depois é o valor, não a opção. */
const D1_VALUE_OPTIONS = new Set(["--sql", "--command", "--file", "--params", "--batch", "--body", "--message", "--bookmark", "--timestamp"]);

/** Valor entre aspas de uma opção de texto livre: `--local` ou `;` dentro do SQL não contam como opção nem como fim do comando. */
const D1_QUOTED_VALUE = /(--(?:sql|command|file|params|batch|body|message|bookmark|timestamp)(?:\s+|=))(?:\\"(?:(?!\\")[\s\S])*\\"|"(?:\\.|[^"\\])*"|'[^']*')/giu;

/** Separa uma linha de shell em trechos (`&&`, `||`, `;`, `|`, quebra de linha) e palavras, sem aspas. */
function shellSegments(command) {
  return String(command).replace(D1_QUOTED_VALUE, "$1valor").split(/&&|\|\||[;|\n]/u).map((part) => part.replace(/["'`]/gu, " ").split(/\s+/u).filter(Boolean)).filter((words) => words.length);
}

/**
 * Motivos de recusa de um comando de D1 (`cf` ou `wrangler`) que escreve sem
 * `--local` explícito. No `cf`, `--local` é `false` por padrão e o comando vai
 * para o banco publicado; no Wrangler o padrão muda por comando e por versão,
 * então o gate exige a mesma opção explícita. Vale para toda forma de chamada:
 * `npx`, `pnpm dlx`, `bunx`, caminho do binário, variável, `sh -c` e comandos
 * encadeados. `--local=false`, `--no-local`, `--local false`, `--remote` e
 * `--preview` contam como banco publicado. Na dúvida, recusa.
 */
export function d1CommandProblems(command) {
  const problems = [];
  for (const words of shellSegments(command)) {
    const at = words.indexOf("d1");
    if (at < 0) continue;
    const sub = words.slice(at + 1).filter((word) => !word.startsWith("-"));
    if (!sub.length) continue;
    const readOnly = D1_READ_ONLY.some((path) => path.every((part, index) => sub[index] === part));
    let local = false;
    let published = false;
    words.forEach((word, index) => {
      const flag = word.toLowerCase();
      if (flag === "--local") {
        if (D1_VALUE_OPTIONS.has(words[index - 1]?.toLowerCase())) return;
        if (/^(?:false|0|no)$/iu.test(words[index + 1] ?? "")) published = true;
        else local = true;
      } else if (/^--local=/u.test(flag)) {
        if (/^--local=(?:true|1|yes)$/u.test(flag)) local = true;
        else published = true;
      } else if (flag === "--no-local" || flag === "--remote" || /^--remote=/u.test(flag) || flag === "--preview" || /^--preview=(?!false)/u.test(flag)) {
        published = true;
      }
    });
    if (readOnly) continue;
    if (D1_ACCOUNT_ONLY.has(sub[0])) {
      problems.push(`comando de D1 "${sub.slice(0, 2).join(" ")}" age no banco publicado da conta e não tem versão local; o gate só aceita o banco local`);
    } else if (published) {
      problems.push(`migration ou comando de D1 "${sub.slice(0, 2).join(" ")}" com --remote, --preview ou --local desligado altera o banco publicado; o gate só aceita o banco local`);
    } else if (!local) {
      problems.push(`comando de D1 "${sub.slice(0, 2).join(" ")}" sem --local explícito: no cf, --local é false por padrão e o comando vai para o banco publicado; repita com --local`);
    }
  }
  return [...new Set(problems)];
}

/**
 * Corpo dos scripts do `package.json` chamados pelo comando (`npm run x`,
 * `pnpm x`, `bun run x`, `yarn x`, `node --run x`), seguindo scripts que
 * chamam outros scripts até cinco níveis.
 */
export async function packageScriptBodies(project, command) {
  const parsed = await readFile(join(project, "package.json"), "utf8").then(JSON.parse).catch(() => null);
  const scripts = parsed?.scripts && typeof parsed.scripts === "object" ? parsed.scripts : {};
  const skip = new Set(["exec", "dlx", "x", "install", "add", "i", "ci", "create", "init", "remove", "update", "run"]);
  const bodies = [];
  const seen = new Set();
  const visit = (text, depth) => {
    if (depth > 5) return;
    for (const match of String(text).matchAll(/\b(?:(?:npm|pnpm|yarn|bun)(?:\s+run(?:-script)?)?|node\s+--run)\s+([\w:.-]+)/giu)) {
      const name = match[1];
      if (skip.has(name) || seen.has(name) || typeof scripts[name] !== "string") continue;
      seen.add(name);
      bodies.push(scripts[name]);
      visit(scripts[name], depth + 1);
    }
  };
  visit(command, 0);
  return bodies;
}

const IGNORED_DIRECTORIES = new Set([".git", "node_modules", "vendor", "dist", "build", "target", ".venv", "venv", "bin", "obj", ".next", ".wrangler", "coverage"]);
const ENV_TEST_FILES = [".env.test.local", ".env.test", ".env.testing"];
const NODE_DATABASE_PACKAGES = ["prisma", "@prisma/client", "drizzle-orm", "drizzle-kit", "knex", "typeorm", "sequelize", "pg", "postgres", "mysql2", "better-sqlite3", "@libsql/client", "mongoose", "kysely"];

/**
 * Diz se um nome de banco se prova de teste: a palavra precisa estar separada
 * (`loja_test`, `test-loja`, `loja_testing`, `LojaTest`). Nomes como `latest`
 * e `contest_prod` só contêm as mesmas letras e não servem de prova.
 */
export function isTestName(name) {
  return /(?:^|[^\p{L}])test(?:s|e|es|ing)?(?![\p{L}])/iu.test(name) || /\p{Ll}Test(?:s|e|es|ing)?(?!\p{Ll})/u.test(name);
}

/** Interpreta uma URL ou string de conexão e diz se ela se prova de teste. */
export function databaseIdentity(raw) {
  const value = String(raw ?? "").trim();
  if (!value) return undefined;
  if (/(?:^|[:/;=]):memory:(?:$|[?;&])|[?&;]\s*mode\s*=\s*memory\b|^jdbc:h2:mem:|^jdbc:tc:/iu.test(value)) return { id: "memory", test: true };
  let name = "";
  let host = "";
  const pairs = /[;=]/u.test(value) && !/^[a-z][\w+.-]*:\/\//iu.test(value.replace(/^jdbc:/iu, ""));
  if (pairs) {
    // String de conexão no formato chave=valor (.NET, ADO, ODBC).
    const fields = Object.fromEntries(value.split(";").map((part) => part.split("=")).filter((part) => part.length >= 2)
      .map(([key, ...rest]) => [key.trim().toLowerCase(), rest.join("=").trim()]));
    name = fields.database ?? fields["initial catalog"] ?? fields["data source"] ?? fields.dbname ?? "";
    host = fields.server ?? fields.host ?? fields["data source"] ?? "";
  } else {
    try {
      const url = new URL(value.replace(/^jdbc:/iu, ""));
      host = url.hostname;
      name = url.searchParams.get("database") ?? url.searchParams.get("dbname") ?? decodeURIComponent(url.pathname).replace(/^\/+/u, "");
      if (!name && /^(?:sqlite|file):/iu.test(value)) name = value.replace(/^(?:sqlite3?|file):(?:\/\/)?/iu, "");
    } catch {
      name = value.replace(/^(?:sqlite3?|file):(?:\/\/)?/iu, "");
    }
  }
  name = name.replace(/\?.*$/u, "");
  const base = name.split(/[\\/]/u).at(-1) ?? "";
  return { id: `${host.toLowerCase()}|${name.toLowerCase()}`, test: isTestName(base) };
}

async function text(path) {
  return readFile(path, "utf8").catch(() => undefined);
}
async function envFile(path) {
  const source = await text(path);
  if (source === undefined) return undefined;
  try {
    return parseEnv(source);
  } catch {
    return {};
  }
}
/** Arquivos regulares de uma árvore, sem seguir links e sem pastas de dependência. */
async function files(root, accept, limit = 4000) {
  const found = [];
  const pending = [root];
  while (pending.length && found.length < limit) {
    const directory = pending.pop();
    for (const entry of await readdir(directory, { withFileTypes: true }).catch(() => [])) {
      if (entry.name.startsWith(".") && entry.isDirectory()) continue;
      const path = join(directory, entry.name);
      if (entry.isDirectory()) {
        if (!IGNORED_DIRECTORIES.has(entry.name)) pending.push(path);
      } else if (entry.isFile() && accept(path) && (await stat(path)).size <= 2_000_000) found.push(path);
    }
  }
  return found.sort();
}
const location = (project, path) => relative(project, path).split(sep).join("/");

/**
 * Confere uma raiz fora do Laravel. Devolve `true` quando a stack foi tratada
 * aqui; o chamador acrescenta as mensagens a `errors` (pendência) e `ignored`
 * (recusa do comando).
 */
export async function inspectOtherStack({ project, command, errors, ignored }) {
  const stack = await resolveStack(project);
  const signal = await stackSignals(project);
  const backend = stack.backend;
  const nodeDatabase = NODE_DATABASE_PACKAGES.some((name) => name in signal.packages);
  if (backend?.startsWith("laravel-") || (!backend && !nodeDatabase)) return false;
  for (const warning of stack.warnings) errors.push(warning);

  const declaredTest = stack.commands.test;
  const testing = !command || OTHER_TEST_COMMAND.test(command) || (declaredTest && command.trim() === declaredTest);
  const migrating = Boolean(command) && OTHER_MIGRATION_COMMAND.test(command);
  if (!testing && !migrating) return true;

  if (migrating) {
    if (/\b(?:wrangler|cf)\b[^;&|]*\bd1\b/iu.test(command)) {
      // A recusa de D1 sem --local explícito vale para qualquer stack e fica em d1CommandProblems.
      return true;
    }
    if (/\b(?:rails|rake)\s+db:migrate\b/iu.test(command) && !/\bRAILS_ENV=test\b/u.test(command)) {
      errors.push("no Rails, a migration conferida pelo gate roda com RAILS_ENV=test");
      return true;
    }
    if (/\bprisma\s+migrate\s+dev\b/iu.test(command)) {
      errors.push("prisma migrate dev pede para recriar o banco quando encontra divergência; use prisma migrate deploy contra o banco de teste");
      return true;
    }
  }

  const rules = {
    rails: inspectRails, django: inspectDjango, dotnet: inspectDotnet, "spring-boot": inspectSpring,
  };
  if (rules[backend]) await rules[backend](project, errors);
  else if (backend === "cloudflare-workers" && ("@cloudflare/vitest-plugin" in signal.packages || "@cloudflare/vitest-pool-workers" in signal.packages)) {
    // O pool de testes do Workers usa armazenamento local isolado por teste, salvo binding marcado como remoto.
    await inspectWorkers(project, errors);
  } else if ((backend === "rust" || signal.sqlx) && signal.sqlx) await inspectSqlx(project, errors);
  else await inspectEnvironment(project, errors, signal, nodeDatabase);
  return true;
}

/** Sinais de que o projeto usa banco, sem ler valores. */
async function hasDatabase(project, signal, nodeDatabase, development) {
  if (nodeDatabase || signal.sqlx || signal.efCore || signal.databaseDriver) return true;
  if (development?.DATABASE_URL?.trim() || process.env.DATABASE_URL?.trim()) return true;
  for (const test of ENV_TEST_FILES) if ((await envFile(join(project, test)))?.DATABASE_URL?.trim()) return true;
  return ["migrations", "db/migrations", "db/migrate", "prisma", "alembic", "drizzle", "alembic.ini", "drizzle.config.ts", "drizzle.config.js"].some((path) => existsSync(join(project, path)));
}

/**
 * Regra geral (Prisma, Drizzle, Go, Bun, Node, FastAPI e outras): o banco que
 * o teste usa vem do terminal, do arquivo de ambiente de teste ou do `.env`,
 * nessa ordem. Ele precisa se provar de teste e diferir do de desenvolvimento.
 */
async function inspectEnvironment(project, errors, signal, nodeDatabase) {
  const development = await envFile(join(project, ".env")) ?? {};
  if (!await hasDatabase(project, signal, nodeDatabase, development)) return;
  let testFile;
  let testUrl;
  for (const name of ENV_TEST_FILES) {
    const values = await envFile(join(project, name));
    if (values?.DATABASE_URL?.trim()) { testFile = name; testUrl = values.DATABASE_URL; break; }
  }
  const terminal = process.env.DATABASE_URL?.trim();
  const developmentIdentity = databaseIdentity(development.DATABASE_URL);
  const check = (url, source) => {
    const identity = databaseIdentity(url);
    if (!identity?.test) errors.push(`${source} não aponta para um banco que se prova de teste (nome com a palavra "test" separada, como loja_test, ou SQLite em memória)`);
    else if (developmentIdentity && identity.id === developmentIdentity.id) errors.push(`${source} aponta para o banco de desenvolvimento do .env`);
  };
  if (terminal) check(terminal, "DATABASE_URL do terminal");
  if (testUrl) check(testUrl, testFile);
  if (!terminal && !testUrl) errors.push("declare DATABASE_URL de teste em .env.test (nome do banco com a palavra \"test\" separada, como loja_test, ou SQLite em memória) antes de rodar testes com banco");
}

/** Rails: bloco `test` próprio em config/database.yml e DATABASE_URL de teste. */
async function inspectRails(project, errors) {
  const source = await text(join(project, "config", "database.yml"));
  const terminal = process.env.DATABASE_URL?.trim();
  const dotenv = (await envFile(join(project, ".env")))?.DATABASE_URL?.trim();
  // O Rails mescla DATABASE_URL na configuração do ambiente atual, inclusive no de teste.
  for (const [value, origin] of [[terminal, "DATABASE_URL do terminal"], [dotenv, "DATABASE_URL do .env"]]) {
    if (value && !databaseIdentity(value)?.test) errors.push(`${origin} substitui o banco de teste do Rails e não se prova de teste`);
  }
  if (source === undefined) {
    if (!terminal) errors.push("Rails sem config/database.yml: declare o bloco test com um banco próprio");
    return;
  }
  const block = (name) => {
    const match = new RegExp(`^${name}:[^\\n]*\\n((?:[ \\t]+[^\\n]*\\n?|\\s*\\n)*)`, "mu").exec(source.replace(/#[^\n]*/gu, ""));
    return match?.[1];
  };
  const database = (body) => /^[ \t]+(?:database|url):[ \t]*(.+?)[ \t]*$/mu.exec(body ?? "")?.[1]?.replace(/^["']|["']$/gu, "");
  const test = block("test");
  if (!test) { errors.push("config/database.yml não tem o bloco test"); return; }
  const testDatabase = database(test);
  const developmentDatabase = database(block("development"));
  if (!testDatabase) errors.push("o bloco test de config/database.yml precisa declarar database");
  else if (/<%/u.test(testDatabase) && !isTestName(testDatabase)) errors.push("o banco do bloco test vem de uma expressão ERB que não se prova de teste");
  else if (!/<%/u.test(testDatabase) && !databaseIdentity(testDatabase)?.test) errors.push("o banco do bloco test de config/database.yml não se prova de teste");
  else if (developmentDatabase && testDatabase === developmentDatabase) errors.push("o bloco test de config/database.yml aponta para o banco de desenvolvimento");
}

/** Workers: `remote: true` num binding faz o teste local alcançar o recurso publicado. */
async function inspectWorkers(project, errors) {
  for (const name of ["cloudflare.config.ts", "wrangler.json", "wrangler.jsonc", "wrangler.toml"]) {
    const source = (await text(join(project, name)) ?? "").replace(/^\s*(?:\/\/|#)[^\n]*/gmu, "");
    if (/["']?\bremote\b["']?\s*[:=]\s*true\b/u.test(source)) errors.push(`${name} tem binding com remote: true; o teste alcançaria o recurso publicado`);
  }
}

/** Django cria `test_<NAME>`; só um TEST NAME declarado pode apontar para outro banco. */
async function inspectDjango(project, errors) {
  for (const path of await files(project, (path) => /settings(?:[\\/][^\\/]+)?\.py$|settings\.py$/u.test(path))) {
    const source = (await text(path) ?? "").replace(/#[^\n]*/gu, "");
    for (const [, name] of source.matchAll(/["']TEST["']\s*:\s*\{[^}]*["']NAME["']\s*:\s*([^,}\n]+)/gu)) {
      const value = name.trim().replace(/^["']|["']$/gu, "");
      if (!isTestName(value) && !/:memory:/u.test(value)) errors.push(`${location(project, path)} declara TEST NAME que não se prova de teste`);
    }
  }
}

/** EF Core: banco em memória, Testcontainers ou appsettings de teste com outro banco. */
async function inspectDotnet(project, errors) {
  const code = await files(project, (path) => path.endsWith(".cs"));
  const tests = [];
  for (const path of code) {
    const source = await text(path) ?? "";
    if (/\[(?:Fact|Theory|Test|TestMethod)\b/u.test(source) || /Tests?[\\/]/u.test(path)) tests.push([path, source]);
  }
  const isolated = tests.some(([, source]) => /UseInMemoryDatabase\s*\(|Mode\s*=\s*Memory|Data Source\s*=\s*:memory:|Testcontainers/u.test(source));
  for (const [path, source] of tests) {
    if (/\bEnsureDeleted(?:Async)?\s*\(/u.test(source) && !isolated) errors.push(`${location(project, path)} chama EnsureDeleted sem banco em memória ou Testcontainers`);
  }
  if (isolated || !(await stackSignals(project)).efCore) return;
  const settings = await files(project, (path) => /appsettings\.(?:Testing|Test)\.json$/u.test(path));
  const development = await files(project, (path) => /appsettings\.Development\.json$/u.test(path));
  const connections = async (path) => Object.values(JSON.parse(await text(path) ?? "{}")?.ConnectionStrings ?? {}).map(databaseIdentity).filter(Boolean);
  if (!settings.length) { errors.push("EF Core sem banco isolado: use banco em memória, Testcontainers ou appsettings.Testing.json com um banco de teste"); return; }
  const devIds = new Set((await Promise.all(development.map(connections))).flat().map((item) => item.id));
  for (const path of settings) {
    for (const identity of await connections(path).catch(() => [undefined])) {
      if (!identity?.test) errors.push(`${location(project, path)} tem conexão que não se prova de teste`);
      else if (devIds.has(identity.id)) errors.push(`${location(project, path)} aponta para o banco de desenvolvimento`);
    }
  }
}

/** Spring Boot: datasource de teste em memória, Testcontainers ou banco com "test"; Flyway sem clean. */
async function inspectSpring(project, errors) {
  const main = await files(project, (path) => /src[\\/]main[\\/]resources[\\/]application[^\\/]*\.(?:properties|ya?ml)$/u.test(path));
  for (const path of main) {
    if (/clean-disabled\s*[:=]\s*false|cleanDisabled\s*[:=]\s*false/u.test(await text(path) ?? "")) errors.push(`${location(project, path)} libera o flyway clean`);
  }
  const testCode = await files(project, (path) => /src[\\/]test[\\/]/u.test(path) && /\.(?:java|kt)$/u.test(path));
  for (const path of testCode) {
    const source = await text(path) ?? "";
    if (/@Testcontainers|@ServiceConnection|@AutoConfigureTestDatabase(?!\s*\(\s*replace\s*=\s*[\w.]*NONE)|@DataJpaTest/u.test(source)) return;
  }
  const resources = await files(project, (path) => /src[\\/]test[\\/]resources[\\/]application[^\\/]*\.(?:properties|ya?ml)$/u.test(path));
  const urls = [];
  for (const path of resources) {
    for (const [, url] of (await text(path) ?? "").matchAll(/(?:spring\.datasource\.url\s*[=:]|^\s+url\s*:)\s*["']?([^\s"']+)/gmu)) urls.push([path, url]);
  }
  if (!urls.length) { errors.push("Spring Boot sem banco de teste declarado: use Testcontainers, @AutoConfigureTestDatabase ou spring.datasource.url de teste em src/test/resources"); return; }
  for (const [path, url] of urls) if (!databaseIdentity(url)?.test) errors.push(`${location(project, path)} tem spring.datasource.url que não se prova de teste`);
}

/** sqlx: `#[sqlx::test]` cria um banco por teste; conexão direta ao DATABASE_URL é recusada. */
async function inspectSqlx(project, errors) {
  for (const path of await files(project, (path) => path.endsWith(".rs"))) {
    const source = await text(path) ?? "";
    const testCode = /#\[(?:tokio::|sqlx::|actix_web::|async_std::)?test\b/u.test(source) || /[\\/]tests[\\/]/u.test(path);
    if (testCode && /(?:Pg|MySql|Sqlite|Any)Pool(?:Options)?::(?:connect|new)|connect\s*\(\s*&?\s*(?:std::)?env::var\s*\(\s*"DATABASE_URL"/u.test(source) && !/#\[sqlx::test\b/u.test(source)) {
      errors.push(`${location(project, path)} conecta ao DATABASE_URL nos testes; use #[sqlx::test], que cria um banco por teste`);
    }
  }
}
