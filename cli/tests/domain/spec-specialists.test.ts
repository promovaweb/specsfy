/** Contracts for overlapping aliases in project stack declarations. */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "bun:test";
import { Catalog } from "../../src/domain/catalog.ts";
import { projectStackSpecialists } from "../../src/domain/spec-specialists.ts";
import { temporaryDirectory } from "./helpers.ts";

const catalog = Catalog.fromPayload({
  schema_version: 1,
  skills: [
    { name: "specsfy-specialist-laravel", description: "PHP", category: "backend", stack: true, aliases: ["Laravel"], detect: { files: ["artisan"] } },
    { name: "specsfy-specialist-laravel-go", description: "Go", category: "backend", stack: true, aliases: ["Laravel for Go", "Laravel para Go", "Laravel Go"] },
    { name: "specsfy-specialist-laravel-rust", description: "Rust", category: "backend", stack: true, aliases: ["Laravel for Rust", "Laravel para Rust", "Laravel Rust"] },
  ],
});

test("prefers the specific alias per stack line and retains independent PHP evidence", async () => {
  const project = await temporaryDirectory();
  const directory = join(project, ".specsfy");
  await mkdir(directory);
  const stackFile = join(directory, "STACK.md");
  const stack = "| Camada | Tecnologia | Evidência |\n| --- | --- | --- |\n" +
    "| Framework | Laravel for Go | go.mod |\n| Framework | Laravel para Rust | Cargo.toml |\n";
  await writeFile(stackFile, stack);
  const specific = new Set(["specsfy-specialist-laravel-go", "specsfy-specialist-laravel-rust"]);
  const all = new Set([...specific, "specsfy-specialist-laravel"]);
  expect((await projectStackSpecialists(project, catalog)).stack).toEqual(specific);

  await writeFile(stackFile, stack + "| Framework | Laravel | composer.json |\n");
  expect((await projectStackSpecialists(project, catalog)).stack).toEqual(all);

  await writeFile(stackFile, stack);
  await writeFile(join(project, "artisan"), "");
  expect((await projectStackSpecialists(project, catalog)).stack).toEqual(all);
});
