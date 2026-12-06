/**
 * Helpers of the v2 suites: a disposable project with one spec, an isolated
 * data directory (settings) and a fixed agent identity.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { HOME_VARIABLE } from "../../src/config/paths.ts";

/** Spec with a business rule paragraph, three tasks and no review section. */
export const SPEC = `# 0007 Pedidos

| Status | Implementing |
| Definition Gate | Passed |
| Plan Gate | Passed |
| Delivery Gate | Pending |

## 5. Regras de negócio

No plano básico, o cliente pode cancelar até 24 horas antes, sem custo.

Outro parágrafo sobre faturamento.

## 14. Tarefas

#### Fase de interface

- [ ] T001 [UI] Criar a página de pedidos — Depends: none
  - [ ] **PREP**: preparar

#### Implementação

- [ ] T002 [CODE] Criar migration de pedidos em database/migrations — Depends: T001
- [x] T003 [TEST] Cobrir o filtro — Depends: none
`;

/** A temporary project with `specs/in-progress/0007-orders/spec.md`. */
export function makeProject(content: string = SPEC): { root: string; spec: string; home: string; cleanup: () => void } {
  const base = mkdtempSync(join(tmpdir(), "specsfy-v2-"));
  const root = join(base, "project");
  const directory = join(root, "specs", "in-progress", "0007-orders");
  mkdirSync(directory, { recursive: true });
  mkdirSync(join(root, ".specsfy"), { recursive: true });
  const spec = join(directory, "spec.md");
  writeFileSync(spec, content);
  const home = join(base, "home");
  mkdirSync(home, { recursive: true });
  return { root, spec, home, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}

/** Points settings to an empty data directory and fixes the agent identity. */
export function isolate(home: string, agent = "claude-code"): () => void {
  const previous = { home: process.env[HOME_VARIABLE], agent: process.env.SPECSFY_AGENT, model: process.env.SPECSFY_MODEL };
  process.env[HOME_VARIABLE] = home;
  process.env.SPECSFY_AGENT = agent;
  delete process.env.SPECSFY_MODEL;
  return () => {
    for (const [key, value] of [[HOME_VARIABLE, previous.home], ["SPECSFY_AGENT", previous.agent], ["SPECSFY_MODEL", previous.model]] as const) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  };
}

/** Writes the settings file of the isolated data directory. */
export function writeSettings(home: string, settings: Record<string, unknown>): void {
  writeFileSync(join(home, "settings.json"), JSON.stringify(settings));
}

/** Reads a JSON file. */
export function json(path: string): any {
  return JSON.parse(readFileSync(path, "utf8"));
}

/** Reads a text file. */
export function text(path: string): string {
  return readFileSync(path, "utf8");
}
