#!/usr/bin/env node
/**
 * Resume as fontes relevantes de um projeto sem alterar seus arquivos, em
 * qualquer stack conhecida: manifests de npm, Composer, Go, Cargo, Bundler,
 * pip, .NET, Maven e Gradle; código e testes de cada linguagem. O campo
 * `composer_packages` só aparece quando o projeto tem `composer.json`.
 */
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";

const args = process.argv.slice(2);
const project = resolve(args.includes("--project") ? args[args.indexOf("--project") + 1] : process.cwd());
const ignored = new Set([".git", ".agents", ".claude", ".codex", ".specify", ".venv", "venv", "__pycache__", ".pytest_cache", "graphify-out", "node_modules.locked", "node_modules", "vendor", "dist", "build", ".next", ".astro", "coverage", ".turbo"]);
const textExtensions = new Set([".astro", ".css", ".go", ".html", ".js", ".jsx", ".json", ".md", ".mjs", ".php", ".py", ".rb", ".rs", ".sql", ".svelte", ".toml", ".ts", ".tsx", ".vue", ".yaml", ".yml", ".xml", ".neon", ".dist", ".cjs", ".mod", ".txt", ".gradle", ".kts", ".csproj", ".cs", ".java", ".kt", ".erb"]);
/** Manifests de cada stack, pelo nome do arquivo. */
const manifestNames = new Set(["package.json", "composer.json", "pyproject.toml", "requirements.txt", "go.mod", "cargo.toml", "gemfile", "pom.xml", "build.gradle", "build.gradle.kts"]);
/** Arquivos de teste pelo nome: Go, Ruby, Python, Java, Kotlin e .NET. */
const testFile = /(^|\/)[^/]*(_test\.(go|rb|py|exs?)|_spec\.rb|\.(test|spec)\.[a-z]+)$|(^|\/)test_[^/]*\.py$|(^|\/)[^/]*tests?\.(java|kt|cs)$/i;
/** Pastas de código de aplicação; em Go e Python, qualquer arquivo fora delas também é código. */
const applicationDirs = ["src", "app", "server", "lib", "packages", "internal", "cmd", "pkg", "crates", "handlers"];
const groups = {
  instructions: [], manifests: [], configuration: [], application: [], routes: [],
  persistence: [], integrations: [], tests: [], documentation: [], interface: [],
};

function extension(path) {
  const name = path.split("/").at(-1) ?? "";
  return name.includes(".") ? `.${name.split(".").at(-1)}`.toLowerCase() : "";
}

function add(group, path) {
  if (!groups[group].includes(path)) groups[group].push(path);
}

/** Classifica pelo caminho normalizado com `/` e lê o arquivo pelo caminho real do disco. */
async function classify(path, target = join(project, path)) {
  const lower = path.toLowerCase();
  const parts = lower.split("/");
  const name = parts.at(-1) ?? "";
  if (["agents.md", "claude.md", "readme.md", "contributing.md"].includes(name)) add("instructions", path);
  if (manifestNames.has(name) || name.endsWith(".csproj")) add("manifests", path);
  if (/(^|\/)(\.env\.example|.*config\.|.*\.config\.|tsconfig\.json|vite\.config\.|astro\.config\.|next\.config\.)/.test(lower)) add("configuration", path);
  if (parts.some((part) => ["routes", "pages"].includes(part)) || /(^|\/)app\/http\//.test(lower) || /^(config\/routes\.rb|urls\.py|.*\/urls\.py)$/.test(lower)) add("routes", path);
  // Next.js App Router: só page, layout, route, loading, error, not-found, template e default de app/ e src/app/ são rotas.
  if (nextApp && /^(src\/)?app\/(.*\/)?(page|layout|route|loading|error|not-found|template|default)\.(tsx|ts|jsx|js|mdx)$/.test(lower)) add("routes", path);
  if (["database", "migrations", "prisma", "drizzle", "schema"].some((item) => parts.includes(item)) || name.endsWith(".sql")) add("persistence", path);
  const code = /\.(astro|cjs|cs|go|java|js|jsx|kt|mjs|php|py|rb|rs|svelte|ts|tsx|vue)$/.test(lower);
  if ((code && ["tests", "test", "__tests__", "spec"].some((item) => parts.includes(item))) || testFile.test(lower)) add("tests", path);
  if (lower.startsWith("docs/") || name.endsWith(".md")) add("documentation", path);
  if (["components", "layouts", "views", "resources"].some((item) => parts.includes(item)) || /\.(astro|jsx|tsx|vue|svelte)$/.test(lower)) add("interface", path);
  if (["api", "clients", "services", "integrations", "webhooks"].some((item) => parts.includes(item))) add("integrations", path);
  const anywhere = /\.(go|py)$/.test(lower) && !/(^|\/)(manage|setup|conftest)\.py$/.test(lower);
  if (code && (anywhere || parts.some((part) => applicationDirs.includes(part))) && !groups.tests.includes(path) && !groups.persistence.includes(path)) {
    add("application", path);
    if (/<Route\b|createBrowserRouter\s*\(|Route::/.test(await readFile(target, "utf8"))) add("routes", path);
  }
}

const rootPackage = await (async () => { try { return JSON.parse(await readFile(join(project, "package.json"), "utf8")); } catch { return {}; } })();
/** O projeto usa o Next.js (dependência `next` no package.json da raiz). */
const nextApp = Boolean(rootPackage.dependencies?.next ?? rootPackage.devDependencies?.next);

async function walk(directory) {
  if (!existsSync(directory)) return;
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name) || entry.name.startsWith("venv_")) continue;
    const target = join(directory, entry.name);
    if (entry.isDirectory()) await walk(target);
    else if (textExtensions.has(extension(entry.name)) || entry.name === "Gemfile" || entry.name === "Rakefile") await classify(relative(project, target).replaceAll("\\", "/"), target);
  }
}

async function packageNames(path, fields) {
  try {
    const value = JSON.parse(await readFile(path, "utf8"));
    return fields.flatMap((field) => Object.keys(value[field] ?? {})).sort();
  } catch {
    return [];
  }
}

await walk(project);
for (const paths of Object.values(groups)) paths.sort();
const packageNamesFound = await packageNames(join(project, "package.json"), ["dependencies", "devDependencies"]);
const composer = existsSync(join(project, "composer.json"));
const composerNamesFound = composer ? await packageNames(join(project, "composer.json"), ["require", "require-dev"]) : [];
console.log(JSON.stringify({
  project,
  source_groups: groups,
  package_names: packageNamesFound,
  ...(composer ? { composer_packages: composerNamesFound } : {}),
  totals: Object.fromEntries(Object.entries(groups).map(([name, paths]) => [name, paths.length])),
  reading_order: ["instructions", "manifests", "configuration", "application", "routes", "persistence", "integrations", "interface", "tests", "documentation"],
}, null, 2));
