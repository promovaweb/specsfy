/**
 * Detecta a stack do projeto pelos marcadores dos manifests, sem supor
 * Laravel. O id declarado em `.specsfy/project.json` (`stack.backend`,
 * `stack.frontend`) vale como está; sem ele, a detecção segue da stack mais
 * específica para a mais genérica. Laravel mantém a precedência.
 */
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { isAbsolute, join, relative, resolve } from "node:path";
import { readLaravelManifests } from "./inspect_interface.mjs";

/** Ids conhecidos de `stack.backend`; outro slug também é aceito. */
export const KNOWN_BACKENDS = [
  "laravel-php", "laravel-go", "laravel-rust", "rails", "nextjs", "tanstack-start", "react-router",
  "cloudflare-workers", "bun", "nestjs", "go", "termfy", "rust", "fastapi", "django", "dotnet", "spring-boot",
];
/** Ids conhecidos de `stack.frontend`; todas as stacks oferecidas usam React. */
export const KNOWN_FRONTENDS = ["inertia-react", "react", "nextjs", "tanstack-start", "react-router"];

/**
 * Caminhos de interface padrão por stack. São pontos de partida: o projeto
 * sobrepõe por `stack.paths` e a skill confere se a pasta existe antes de usar.
 */
export const STACK_PATHS = {
  "laravel-php": { pages: "resources/js/pages", components: "resources/js/components", css: "resources/css/app.css", entry: "resources/js/app.tsx", alias: "resources/js" },
  "laravel-go": { pages: "resources/js/pages", components: "resources/js/components", css: "resources/css/app.css", entry: "resources/js/app.tsx", alias: "resources/js" },
  "laravel-rust": { pages: "resources/js/pages", components: "resources/js/components", css: "resources/css/app.css", entry: "resources/js/app.tsx", alias: "resources/js" },
  rails: { pages: "app/frontend/pages", components: "app/frontend/components", alias: "app/frontend" },
  django: { pages: "frontend/src/pages", components: "frontend/src/components", alias: "frontend/src" },
  nextjs: { pages: "app", components: "components", css: "app/globals.css", alias: "." },
  "tanstack-start": { pages: "src/routes", components: "src/components", alias: "src" },
  "react-router": { pages: "app/routes", components: "app/components", entry: "app/root.tsx", alias: "app" },
  go: { pages: "web/src/pages", components: "web/src/components", css: "web/src/index.css", entry: "web/src/main.tsx", alias: "web/src" },
  termfy: { pages: "web/pages", components: "web/components", css: "web/styles/app.css", entry: "web/main.tsx", alias: "web" },
  rust: { pages: "web/src/pages", components: "web/src/components", css: "web/src/index.css", entry: "web/src/main.tsx", alias: "web/src" },
  fastapi: { pages: "frontend/src/pages", components: "frontend/src/components", css: "frontend/src/index.css", entry: "frontend/src/main.tsx", alias: "frontend/src" },
  react: { pages: "src/pages", components: "src/components", css: "src/index.css", entry: "src/main.tsx", alias: "src" },
};

/**
 * Pastas de um projeto Rails com vite_rails, lidas de `config/vite.json`: o
 * `sourceCodeDir` (de `all`, senão de `development`) guarda páginas,
 * componentes e alias; o `entrypointsDir` (padrão `entrypoints`) guarda a
 * entrada do Inertia e o CSS que o gerador do inertia_rails cria. Sem o
 * arquivo ou sem `sourceCodeDir`, fica o `app/frontend` padrão do vite_rails.
 */
export async function railsVitePaths(root) {
  const config = await json(join(root, "config", "vite.json"));
  const value = (key) => [config.all?.[key], config.development?.[key]].find((item) => typeof item === "string" && item.trim());
  const source = value("sourceCodeDir")?.trim().replace(/^\.\//u, "").replace(/\/+$/u, "");
  if (!source || isAbsolute(source) || relative(root, resolve(root, source)).split(/[\\/]/u).includes("..")) return null;
  const entrypoints = `${source}/${value("entrypointsDir")?.trim().replace(/\/+$/u, "") || "entrypoints"}`;
  const first = (names) => names.map((name) => `${entrypoints}/${name}`).find((path) => existsSync(join(root, path))) ?? `${entrypoints}/${names[0]}`;
  return {
    pages: `${source}/pages`,
    components: `${source}/components`,
    css: first(["application.css", "application.scss"]),
    entry: first(["inertia.tsx", "inertia.jsx", "inertia.ts", "inertia.js"]),
    alias: source,
  };
}

/** Pastas que a varredura de manifests não percorre. */
const IGNORED = new Set([".git", "node_modules", "vendor", "dist", "build", "target", ".venv", "venv", "bin", "obj"]);

async function text(path) {
  return readFile(path, "utf8").catch(() => undefined);
}
async function json(path) {
  try {
    const value = JSON.parse(await readFile(path, "utf8"));
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}
/** Arquivos de primeiro nível com o sufixo pedido. */
async function topFiles(directory, suffix) {
  const entries = await readdir(directory, { withFileTypes: true }).catch(() => []);
  return entries.filter((entry) => entry.isFile() && entry.name.endsWith(suffix)).map((entry) => join(directory, entry.name));
}
/** Arquivos `.csproj` na raiz e um nível abaixo (solução com projetos em pastas). */
async function csprojFiles(directory) {
  const found = await topFiles(directory, ".csproj");
  const entries = await readdir(directory, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    if (entry.isDirectory() && !IGNORED.has(entry.name) && !entry.name.startsWith(".")) found.push(...await topFiles(join(directory, entry.name), ".csproj"));
  }
  return found;
}

/** Lê os sinais de stack de uma pasta. Não executa nada e não lê `.env`. */
export async function stackSignals(directory) {
  const packageJson = await json(join(directory, "package.json"));
  const packages = { ...(packageJson.dependencies ?? {}), ...(packageJson.devDependencies ?? {}) };
  const composer = await json(join(directory, "composer.json"));
  const composerPackages = { ...(composer.require ?? {}), ...(composer["require-dev"] ?? {}) };
  const gemfile = await text(join(directory, "Gemfile")) ?? "";
  const gems = new Set([...gemfile.matchAll(/^[ \t]*gem[ \t(]+["']([\w-]+)["']/gmu)].map((match) => match[1]));
  const python = [
    await text(join(directory, "pyproject.toml")),
    ...(await Promise.all((await topFiles(directory, ".txt")).filter((path) => /requirements[^/\\]*\.txt$/u.test(path)).map(text))),
  ].filter(Boolean).join("\n").toLowerCase();
  const pythonPackage = (name) => new RegExp(`(?:^|["'\\s,\\[])${name}(?:\\[[^\\]]*\\])?(?:\\s*[<>=!~;,"'\\]]|\\s*$)`, "mu").test(python);
  const cargo = await text(join(directory, "Cargo.toml")) ?? "";
  const goModule = await text(join(directory, "go.mod")) ?? "";
  // Driver ou ORM declarado: o projeto usa banco mesmo sem pasta de migrations nem DATABASE_URL.
  const databaseDriver = /(?:github\.com\/(?:lib\/pq|jackc\/pgx|go-sql-driver\/mysql|mattn\/go-sqlite3|jmoiron\/sqlx|uptrace\/bun|tursodatabase\/|promovaweb\/go-sdk\/db)|modernc\.org\/sqlite|gorm\.io\/|entgo\.io\/ent|go\.mongodb\.org\/)/u.test(goModule)
    || ["sqlalchemy", "sqlmodel", "psycopg", "psycopg2", "psycopg2-binary", "asyncpg", "aiosqlite", "pymongo", "tortoise-orm", "peewee"].some(pythonPackage)
    || /^\s*(?:\[(?:dev-)?dependencies\.)?(?:tokio-postgres|postgres|diesel|sea-orm|rusqlite|libsql|mongodb|mysql_async)\b/mu.test(cargo);
  const csproj = (await Promise.all((await csprojFiles(directory)).map(text))).join("\n");
  const jvm = [await text(join(directory, "pom.xml")), await text(join(directory, "build.gradle")), await text(join(directory, "build.gradle.kts"))].filter(Boolean).join("\n");
  const { go, rust } = await readLaravelManifests(directory);
  return {
    packages,
    has: (name) => existsSync(join(directory, name)),
    laravelPhp: existsSync(join(directory, "artisan")) || "laravel/framework" in composerPackages,
    laravelGo: go.laravel,
    laravelRust: rust.laravel,
    go: go.exists,
    termfy: go.exists && (existsSync(join(directory, "termfy.toml")) || goModule.includes("github.com/promovaweb/termfy-starter-kit-go")),
    goSdk: goModule.includes("github.com/promovaweb/go-sdk"),
    rust: rust.exists,
    rails: gems.has("rails"),
    inertiaRails: gems.has("inertia_rails"),
    django: pythonPackage("django"),
    fastapi: pythonPackage("fastapi"),
    dotnet: /Microsoft\.NET\.Sdk\.Web/u.test(csproj),
    databaseDriver,
    efCore: /Microsoft\.EntityFrameworkCore/u.test(csproj),
    springBoot: /spring-boot/u.test(jvm),
    sqlx: /^\s*sqlx\s*=/mu.test(cargo) || /^\s*\[(?:dev-)?dependencies\.sqlx\]/mu.test(cargo),
    workers: ["cloudflare.config.ts", "wrangler.json", "wrangler.jsonc", "wrangler.toml"].some((name) => existsSync(join(directory, name))),
    bun: existsSync(join(directory, "bun.lock")) || existsSync(join(directory, "bun.lockb")) || "@types/bun" in packages || "bun-types" in packages,
  };
}

/** Backends detectados, do mais específico para o mais genérico. */
export async function detectBackends(directory) {
  const signal = await stackSignals(directory);
  const ids = [];
  const push = (id, condition) => { if (condition && !ids.includes(id)) ids.push(id); };
  push("laravel-php", signal.laravelPhp);
  push("laravel-go", signal.laravelGo);
  push("laravel-rust", signal.laravelRust);
  push("rails", signal.rails);
  // Framework que roda em Workers continua sendo o backend; Workers aí é destino de deploy.
  push("nextjs", "next" in signal.packages);
  push("tanstack-start", "@tanstack/react-start" in signal.packages);
  push("react-router", "@react-router/dev" in signal.packages);
  push("nestjs", "@nestjs/core" in signal.packages);
  push("django", signal.django);
  push("fastapi", signal.fastapi);
  push("dotnet", signal.dotnet);
  push("spring-boot", signal.springBoot);
  const framework = ids.length > 0;
  push("cloudflare-workers", !framework && signal.workers);
  push("bun", !framework && !signal.workers && signal.bun);
  push("termfy", !signal.laravelGo && signal.termfy);
  push("go", !signal.laravelGo && !signal.termfy && signal.go);
  push("rust", !signal.laravelRust && signal.rust);
  return ids;
}

/** Frontend detectado pelos pacotes; `null` quando não há React. */
export async function detectFrontend(directory, backend) {
  const { packages, inertiaRails } = await stackSignals(directory);
  if ("@inertiajs/react" in packages || inertiaRails) return "inertia-react";
  if ("next" in packages) return "nextjs";
  if ("@tanstack/react-start" in packages) return "tanstack-start";
  if ("@react-router/dev" in packages) return "react-router";
  if ("react" in packages) return "react";
  return backend && ["nextjs", "tanstack-start", "react-router"].includes(backend) ? backend : null;
}

/** Slug aceito para backend ou frontend livre. */
export const STACK_ID = /^[a-z0-9][a-z0-9.+-]{0,63}$/u;

/**
 * Resolve a stack: o declarado em `.specsfy/project.json` prevalece; sem ele,
 * a detecção. Caminhos e comandos de `stack.paths` e `stack.commands` são
 * validados e nunca saem da raiz. Problemas voltam em `warnings`, citando o campo.
 */
export async function resolveStack(project) {
  const root = resolve(project);
  const file = await json(join(root, ".specsfy", "project.json"));
  const declared = file.stack && typeof file.stack === "object" ? file.stack : {};
  const warnings = [];
  const pick = (field) => {
    const value = declared[field];
    if (value === undefined || value === null) return null;
    if (typeof value === "string" && STACK_ID.test(value)) return value;
    warnings.push(`stack.${field} inválido em .specsfy/project.json: use um slug em minúsculas`);
    return null;
  };
  const detected = await detectBackends(root);
  const declaredBackend = pick("backend");
  const backend = declaredBackend ?? detected[0] ?? null;
  const frontend = pick("frontend") ?? await detectFrontend(root, backend);
  const defaults = STACK_PATHS[backend] ?? (frontend === "react" ? STACK_PATHS.react : STACK_PATHS[frontend]) ?? {};
  const paths = { ...defaults, ...(backend === "rails" ? await railsVitePaths(root) ?? {} : {}) };
  if (declared.paths !== undefined) {
    if (!declared.paths || typeof declared.paths !== "object" || Array.isArray(declared.paths)) warnings.push("stack.paths precisa ser um objeto");
    else for (const [key, value] of Object.entries(declared.paths)) {
      const inside = typeof value === "string" && value.trim() && !isAbsolute(value) && !relative(root, resolve(root, value)).split(/[\\/]/u).includes("..");
      if (inside) paths[key] = value.replaceAll("\\", "/").replace(/^\.\//u, "").replace(/\/+$/u, "") || ".";
      else warnings.push(`stack.paths.${key} precisa ser um caminho relativo dentro da raiz`);
    }
  }
  const commands = {};
  if (declared.commands !== undefined) {
    if (!declared.commands || typeof declared.commands !== "object" || Array.isArray(declared.commands)) warnings.push("stack.commands precisa ser um objeto");
    else for (const [key, value] of Object.entries(declared.commands)) {
      if (typeof value === "string" && value.trim() && !/[\r\n\0]/u.test(value)) commands[key] = value.trim();
      else warnings.push(`stack.commands.${key} precisa ser um comando de uma linha`);
    }
  }
  return {
    backend,
    frontend,
    source: declaredBackend ? "declared" : backend ? "detected" : "none",
    detected,
    paths,
    commands,
    warnings,
  };
}

/** Nome legível de cada backend conhecido, usado no STACK.md e no PROJECT.md. */
export const BACKEND_LABELS = {
  "laravel-php": "Laravel", "laravel-go": "Laravel for Go", "laravel-rust": "Laravel for Rust", rails: "Ruby on Rails",
  nextjs: "Next.js", "tanstack-start": "TanStack Start", "react-router": "React Router", "cloudflare-workers": "Cloudflare Workers",
  bun: "Bun", nestjs: "NestJS", go: "Go", rust: "Rust", fastapi: "FastAPI", django: "Django", dotnet: "ASP.NET Core", "spring-boot": "Spring Boot",
};
/** Runner de teste padrão de cada backend que não depende do package.json. */
const TEST_RUNNERS = { go: "go test", rust: "cargo test", bun: "bun test", django: "manage.py test", fastapi: "pytest", dotnet: "dotnet test", "spring-boot": "Maven ou Gradle test" };

/**
 * Acrescenta ao STACK.md as linhas das stacks que o laço de manifests ainda não
 * cobre (Rails, TanStack, Workers, Bun, Python, .NET, Spring e Go ou Rust sem
 * Laravel). `add(camada, tecnologia, evidência)` ignora repetições.
 */
export async function addStackRows(directory, prefix, add, rows) {
  const signal = await stackSignals(directory);
  const where = (file) => `\`${prefix}${file}\``;
  const evidence = {
    rails: where("Gemfile") + " (`rails`)", nextjs: where("package.json") + " (`next`)",
    "tanstack-start": where("package.json") + " (`@tanstack/react-start`)", "react-router": where("package.json") + " (`@react-router/dev`)",
    nestjs: where("package.json") + " (`@nestjs/core`)", "cloudflare-workers": prefix ? `configuração do Workers em \`${prefix}\`` : "configuração do Workers na raiz",
    bun: where(signal.has("bun.lock") ? "bun.lock" : "package.json"), go: where("go.mod"), rust: where("Cargo.toml"),
    fastapi: where("pyproject.toml ou requirements*.txt") + " (`fastapi`)", django: where("pyproject.toml ou requirements*.txt") + " (`django`)",
    dotnet: "`*.csproj` (`Microsoft.NET.Sdk.Web`)", "spring-boot": "`pom.xml` ou `build.gradle` (`spring-boot`)",
  };
  for (const id of await detectBackends(directory)) {
    if (id.startsWith("laravel-")) continue;
    const label = BACKEND_LABELS[id];
    const kind = ["go", "rust", "bun", "cloudflare-workers"].includes(id) ? "Runtime" : "Framework";
    if (!rows.some((row) => row[1] === label)) add(kind, label, evidence[id]);
    if (TEST_RUNNERS[id]) add("Testes", TEST_RUNNERS[id], evidence[id]);
  }
  if (signal.inertiaRails) add("Front-end", "Inertia", where("Gemfile") + " (`inertia_rails`)");
  if (signal.sqlx) add("Persistência", "sqlx", where("Cargo.toml") + " (`sqlx`)");
  if (signal.efCore) add("Persistência", "Entity Framework Core", "`*.csproj` (`Microsoft.EntityFrameworkCore`)");
}
