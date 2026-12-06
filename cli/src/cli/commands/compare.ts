/**
 * Backend phase commands (spec 0035): `backend contract [spec]` and
 * `compare [--route <path>] [--spec <spec>] [--url <base>]`.
 *
 * Native definitions shared with the MCP tools `backend_contract` and
 * `compare_routes` (`src/mcp/tools/backend.ts`). The contract is deduced
 * from the mockup (`src/domain/v2/backend.ts`); the comparison asks the
 * running application for the Inertia page of each route and records the
 * result in `.specsfy/compare.json` (`src/domain/v2/compare.ts`).
 */
import { manifest } from "../../app/manifest.ts";
import { ExitCode } from "../../app/exit-codes.ts";
import { backendContract, contractText } from "../../domain/v2/backend.ts";
import { compareRoutes, compareText } from "../../domain/v2/compare.ts";
import { toCommand, type NativeProjectCommandDef } from "../../engine/script-command.ts";

const bin = manifest.bin;

export const backendContractDef: NativeProjectCommandDef = {
  name: "contract",
  tool: "backend_contract",
  description: "Show the server contract the mockup fixed: route, page, props shape (from the fake data and the page types) and write actions.",
  longDescription:
    "Runs the data function of each route of mockup/routes.json with the seed, for every variant, from the project folder (so @faker-js/faker must be installed), " +
    "and reads the props declared by the page. Props are a flat map of paths (items[].id) to JSON types. Each form action becomes a write route that validates the fields of its errors. " +
    "Without a spec, every route is shown. Runs project code: the data modules.",
  effect: "execute",
  exitCodes: [ExitCode.NOT_FOUND],
  params: [{ name: "spec", kind: "spec", description: "Spec number, folder name, slug or path. Omit for every route." }],
  examples: [`${bin} backend contract 0004`, `${bin} backend contract --json`],
  async execute(project, values) {
    const data = await backendContract(project, values.spec ? String(values.spec) : null);
    return { data: { ...data }, text: () => contractText(data) };
  },
};

export const compareDef: NativeProjectCommandDef = {
  name: "compare",
  tool: "compare_routes",
  description: "Compare the mockup with the running application by data: same Inertia page and props with the same keys and types, per route.",
  longDescription:
    "Asks the application (servers.app.url, the port of servers.app, or --url) for each route as an Inertia visit and compares the component and the props with the contract of backend contract. " +
    "Shared props and errors are not compared. Protected routes need servers.app.login (a development login route) or a Cookie header in .specsfy/run/app-cookie; otherwise they are skipped. " +
    "Each result is recorded in .specsfy/compare.json, which the delivery gate reads in the mockup-first flow. Exit code 10 when a route differs or fails.",
  effect: "execute",
  exitCodes: [ExitCode.GATE_FAILED, ExitCode.NOT_FOUND, ExitCode.SERVER_UNAVAILABLE],
  params: [
    { name: "route", kind: "option", placeholder: "path", description: "Only this route of mockup/routes.json (path or concrete URL path)." },
    { name: "spec", kind: "option", placeholder: "spec", description: "Only the routes of this spec." },
    { name: "url", kind: "option", placeholder: "base", description: "Base address of the application, such as http://127.0.0.1:8000. Defaults to servers.app." },
  ],
  examples: [`${bin} compare`, `${bin} compare --route /customers --json`, `${bin} compare --spec 0004 --url http://127.0.0.1:8000`],
  async execute(project, values) {
    const data = await compareRoutes(project, {
      route: values.route ? String(values.route) : null,
      spec: values.spec ? String(values.spec) : null,
      url: values.url ? String(values.url) : null,
    });
    return { data: { ...data }, code: data.ok ? ExitCode.SUCCESS : ExitCode.GATE_FAILED, text: () => compareText(data) };
  },
};

/** `backend` subcommands. */
export const backendCommands = [toCommand(backendContractDef)];
/** Top-level `compare`. */
export const compareCommand = toCommand(compareDef);
/** Definitions exposed as MCP tools (spec 0035 surface). */
export const backendToolDefs: readonly NativeProjectCommandDef[] = [backendContractDef, compareDef];
