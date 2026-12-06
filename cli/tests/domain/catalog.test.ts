/** Regressions of the specialist catalog. */
import { cp, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, test } from "bun:test";
import { Catalog } from "../../src/domain/catalog.ts";
import { temporaryDirectory } from "./helpers.ts";

const catalog = Catalog.fromPayload({
  schema_version: 1,
  skills: [
    {
      name: "specsfy-specialist-ui-design",
      description: "UI",
      category: "design",
      detect: { files: [".storybook"], dependencies: [] },
    },
    {
      name: "specsfy-specialist-react",
      description: "React",
      category: "frontend",
      requires: ["specsfy-specialist-ui-design"],
      detect: { dependencies: ["react"] },
    },
  ],
});

const manifestCatalog = Catalog.fromPayload({
  schema_version: 1,
  skills: [
    { name: "specsfy-specialist-laravel-go", description: "Go", category: "backend", detect: { dependencies: ["go.laravel.com"] } },
    { name: "specsfy-specialist-laravel-rust", description: "Rust", category: "backend", detect: { dependencies: ["laravel-rust"] } },
  ],
});

test("detects both framework fixtures in a monorepo", async () => {
  const project = await temporaryDirectory();
  for (const framework of ["laravel-go", "laravel-rust"]) {
    await cp(join(import.meta.dir, "../fixtures", framework), join(project, "apps", framework), { recursive: true });
  }
  expect((await manifestCatalog.detect(project)).map(({ name }) => name).sort()).toEqual([
    "specsfy-specialist-laravel-go", "specsfy-specialist-laravel-rust",
  ]);
});

test.each([
  "module app\nrequire go.laravel.com v0.1.0 // indirect\n",
  "module app\nrequire (\n\tgo.laravel.com v0.1.0\n)\n",
])("detects Laravel for Go from go.mod (%#)", async (manifest) => {
  const project = await temporaryDirectory();
  await writeFile(join(project, "go.mod"), manifest);
  expect((await manifestCatalog.detect(project)).map(({ name }) => name)).toEqual(["specsfy-specialist-laravel-go"]);
});

test.each([
  '[dependencies]\nlaravel-rust = "0.1"\n',
  '[dev-dependencies]\nlaravel-rust = { version = "0.1" }\n',
  '[build-dependencies]\nlaravel-rust = "0.1"\n',
  '[workspace.dependencies]\nlaravel-rust = { version = "0.1" }\n',
])("detects Laravel for Rust from Cargo.toml (%#)", async (manifest) => {
  const project = await temporaryDirectory();
  await writeFile(join(project, "Cargo.toml"), manifest);
  expect((await manifestCatalog.detect(project)).map(({ name }) => name)).toEqual(["specsfy-specialist-laravel-rust"]);
});

test("ignores Go comments and module declarations, malformed TOML, and Cargo package names", async () => {
  const project = await temporaryDirectory();
  await mkdir(join(project, "invalid"));
  await writeFile(join(project, "go.mod"), "module go.laravel.com\n// require go.laravel.com v0.1.0\n");
  await writeFile(join(project, "Cargo.toml"), '[package]\nname = "laravel-rust"\n');
  await writeFile(join(project, "invalid", "Cargo.toml"), "[dependencies]\nlaravel-rust = {\n");
  expect(await manifestCatalog.detect(project)).toEqual([]);
});

describe("catálogo", () => {
  test("resolve requisitos antes do especialista solicitado", () => {
    expect(
      catalog.resolve(["specsfy-specialist-react"]).map((entry) => entry.name),
    ).toEqual([
      "specsfy-specialist-ui-design",
      "specsfy-specialist-react",
    ]);
  });

  test("detecta arquivos e dependências declaradas", async () => {
    const project = await temporaryDirectory();
    await mkdir(join(project, ".storybook"));
    await writeFile(
      join(project, "package.json"),
      JSON.stringify({ dependencies: { react: "^19" } }),
    );
    expect((await catalog.detect(project)).map((entry) => entry.name)).toEqual([
      "specsfy-specialist-react",
      "specsfy-specialist-ui-design",
    ]);
  });

  test("#25: descobre marcadores e dependências de subprojetos do Hub", async () => {
    const project = await temporaryDirectory();
    await mkdir(join(project, "manager/.storybook"), { recursive: true });
    await writeFile(join(project, "manager/package.json"), JSON.stringify({ dependencies: { react: "^19" } }));
    await mkdir(join(project, "node_modules/descartado"), { recursive: true });
    await writeFile(join(project, "node_modules/descartado/package.json"), "{}");
    expect((await catalog.detect(project)).map((entry) => entry.name)).toEqual([
      "specsfy-specialist-react", "specsfy-specialist-ui-design",
    ]);
  });

  test("recusa namespace externo e ciclo", () => {
    expect(() => catalog.require("external")).toThrow("prefix");
    const cyclic = Catalog.fromPayload({
      schema_version: 1,
      skills: [
        {
          name: "specsfy-specialist-a",
          description: "A",
          category: "test",
          requires: ["specsfy-specialist-b"],
        },
        {
          name: "specsfy-specialist-b",
          description: "B",
          category: "test",
          requires: ["specsfy-specialist-a"],
        },
      ],
    });
    expect(() => cyclic.resolve(["specsfy-specialist-a"])).toThrow("circular");
  });
});

describe("catalog source", () => {
  test("rejects invalid detection and stack metadata during parsing", () => {
    for (const fields of [
      { detect: null }, { detect: [] }, { detect: "react" },
      { detect: { dependencies: "react" } }, { detect: { files: [1] } },
      { detect: { images: "n8nio/n8n" } }, { detect: { images: [""] } },
      { stack: "true" }, { aliases: ["Next.js", null] },
    ]) {
      expect(() => Catalog.fromPayload({
        schema_version: 1,
        skills: [{ name: "specsfy-specialist-x", description: "X", category: "t", ...fields }],
      })).toThrow("invalid");
    }
  });

  test("derives the contents API URL only for GitHub repositories", async () => {
    const { catalogApiUrl, DEFAULT_CATALOG_URL } = await import("../../src/domain/catalog.ts");
    expect(catalogApiUrl("https://github.com/acme/fork.git")).toBe(
      "https://api.github.com/repos/acme/fork/contents/specialists/catalog.json?ref=main",
    );
    expect(catalogApiUrl("https://gitlab.com/acme/fork")).toBeUndefined();
    expect(DEFAULT_CATALOG_URL).toContain("repos/promovaweb/specsfy/");
  });

  test("reads SPECSFY_SPECIALISTS_CATALOG without network", async () => {
    const root = await temporaryDirectory();
    const path = join(root, "catalog.json");
    await writeFile(path, JSON.stringify({ schema_version: 1, skills: [{ name: "specsfy-specialist-x", description: "X", category: "t" }] }));
    const previous = process.env.SPECSFY_SPECIALISTS_CATALOG;
    process.env.SPECSFY_SPECIALISTS_CATALOG = path;
    try {
      expect((await Catalog.fetch("https://example.invalid/repo")).entries.map((e) => e.name)).toEqual(["specsfy-specialist-x"]);
    } finally {
      if (previous === undefined) delete process.env.SPECSFY_SPECIALISTS_CATALOG;
      else process.env.SPECSFY_SPECIALISTS_CATALOG = previous;
    }
  });
});

describe("catalog v2 of the stack specialists (spec 0035)", () => {
  test("the embedded catalog carries v2 for laravel, laravel-go and laravel-rust", () => {
    const embedded = Catalog.embedded();
    const v2 = Object.fromEntries(embedded.entries.filter((entry) => entry.v2).map((entry) => [entry.name, entry.v2]));
    expect(Object.keys(v2).sort()).toEqual(["specsfy-specialist-laravel", "specsfy-specialist-laravel-go", "specsfy-specialist-laravel-rust"]);
    expect(v2["specsfy-specialist-laravel"]).toEqual({ backend: "laravel-php", server: "php artisan serve --host={host} --port={port}", pages: "resources/js/pages", adapter: "inertiajs/inertia-laravel", adapterProps: [], test: "php artisan test" });
    expect(v2["specsfy-specialist-laravel-go"]).toMatchObject({ backend: "laravel-go", server: "go run .", test: "go test ./...", adapterProps: ["head"] });
    expect(v2["specsfy-specialist-laravel-rust"]).toMatchObject({ backend: "laravel-rust", server: "cargo run", test: "cargo test", adapterProps: ["head"] });
    expect(embedded.entries.find((entry) => entry.name === "specsfy-specialist-react")!.v2).toBeNull();
  });

  test("rejects a v2 without backend or with a non-string field", () => {
    for (const v2 of [{}, { backend: "" }, { backend: "laravel-go", server: 1 }, "laravel-go"]) {
      expect(() => Catalog.fromPayload({ schema_version: 1, skills: [{ name: "specsfy-specialist-laravel-go", description: "Go", category: "backend", v2 }] }))
        .toThrow("invalid v2 in specialist catalog: specsfy-specialist-laravel-go");
    }
  });
});
