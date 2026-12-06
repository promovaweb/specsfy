/**
 * Lote R of spec 0035: `compare` with the declared TypeScript types in
 * depth, the props of the Inertia adapter (`head` of Laravel for Go) and
 * `errors` always out of the comparison. The fixture is the patient record
 * of the Specsfy example project (Clínica Bem Viver): `history[].notes` is
 * declared `string | null` in `resources/js/types/clinic.ts`, the mockup data
 * only shows `null` and the real server also answers a `string`.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { compareRoutes, compareShapes, compareText } from "../../src/domain/v2/compare.ts";
import { backendContract } from "../../src/domain/v2/backend.ts";
import { declaredPropsShape } from "../../src/domain/v2/ts-shape.ts";
import { isolate, makeProject } from "./helpers.ts";

/** Types of the example project, as in `resources/js/types/clinic.ts`. */
const CLINIC_TYPES = `/** Contrato das props da agenda da Clínica Bem Viver. */
export type PatientStatus = 'active' | 'inactive';

export type AppointmentStatus = 'scheduled' | 'confirmed' | 'attended' | 'no_show' | 'cancelled';

export interface Patient {
    id: number;
    name: string;
    birthDate: string;
    age: number;
    phone: string;
    email: string;
    insurance: string;
    status: PatientStatus;
    lastVisitAt: string | null;
    nextAppointmentAt: string | null;
}

export interface PatientDetail extends Patient {
    notes: string;
    createdAt: string;
}

export interface ProfessionalSummary {
    id: number;
    name: string;
    specialty: string;
    color: string;
}

export interface Appointment {
    id: number;
    startsAt: string;
    durationMinutes: number;
    status: AppointmentStatus;
    professional: ProfessionalSummary;
    notes: string | null;
    cancelReason: string | null;
}

export interface ScheduleSlot {
    startsAt: string;
    appointment: (Appointment & { patient: { id: number; name: string; phone: string } }) | null;
}

export interface SharedProps {
    auth: { user: { id: string; name: string; email: string } | null };
    flash: { success?: string; error?: string };
    errors?: Record<string, string>;
    head?: unknown[];
}
`;

/** Page of the example project, as in `resources/js/pages/patients/show.tsx`. */
const SHOW_PAGE = `import { Head } from '@inertiajs/react';
import type { Appointment, PatientDetail, SharedProps } from '@/types/clinic';

/** Props de \`GET /patients/{patient}\` (SPEC-0002). */
export interface PatientShowProps {
    patient?: PatientDetail;
    upcoming: Appointment[];
    history: Appointment[];
    error: string | null;
}

export default function PatientShow(props: PatientShowProps & SharedProps) {
    return <Head title={props.patient?.name ?? 'Ficha'} />;
}
`;

/** Page without declared props: the comparison keeps the plain structural rule. */
const UNTYPED_PAGE = `export default function PatientShow(props: any) {
  return null;
}
`;

const professional = { id: 1, name: "Dra. Helena Prado", specialty: "Clínica geral", color: "teal" };
const appointment = (notes: unknown) => ({ id: 7, startsAt: "2026-11-30T13:00:00Z", durationMinutes: 30, status: "attended", professional, notes, cancelReason: null });
const patient = { id: 1, name: "Ana Souza", birthDate: "1990-04-12", age: 36, phone: "(11) 98765-4321", email: "ana@exemplo.com", insurance: "Particular", status: "active", lastVisitAt: "2026-11-30T13:00:00Z", nextAppointmentAt: null, notes: "", createdAt: "2026-01-10T12:00:00Z" };

/** Writes the mockup of the patient record (and of the patient form, with `errors` in the invalid variant). */
function writeClinic(root: string, page: string): void {
  mkdirSync(join(root, "mockup", "data"), { recursive: true });
  mkdirSync(join(root, "resources", "js", "pages", "patients"), { recursive: true });
  mkdirSync(join(root, "resources", "js", "types"), { recursive: true });
  writeFileSync(join(root, "mockup", "routes.json"), JSON.stringify({
    schema: "specsfy.mockup/1",
    seed: 20261206,
    routes: [
      { path: "/patients/:patient", page: "patients/show", data: "patients.show", variants: ["default", "error"], spec: "0007", example: { params: { patient: "1" } } },
      { path: "/patients/create", page: "patients/create", data: "patients.create", variants: ["default", "invalid"], spec: "0007" },
    ],
  }, null, 2));
  writeFileSync(join(root, "mockup", "data", "patients.ts"), `const professional = ${JSON.stringify(professional)};
export function show(variant: string = 'default') {
  if (variant === 'error') return { upcoming: [], history: [], error: 'Paciente não encontrado.' };
  return {
    patient: ${JSON.stringify(patient)},
    upcoming: [],
    history: [{ id: 7, startsAt: '2026-11-30T13:00:00Z', durationMinutes: 30, status: 'attended', professional, notes: null, cancelReason: null }],
    error: null,
  };
}
export function create(variant: string = 'default') {
  if (variant === 'invalid') return { insurances: ['Particular'], error: null, errors: { name: 'Informe o nome completo do paciente.' } };
  return { insurances: ['Particular'], error: null };
}
`);
  writeFileSync(join(root, "mockup", "shared.ts"), `export function createSharedProps() {
  return { auth: { user: null }, flash: {} };
}
`);
  writeFileSync(join(root, "resources", "js", "types", "clinic.ts"), CLINIC_TYPES);
  writeFileSync(join(root, "resources", "js", "pages", "patients", "show.tsx"), page);
  writeFileSync(join(root, "resources", "js", "pages", "patients", "create.tsx"), `export interface PatientCreateProps {\n  insurances: string[];\n  error: string | null;\n}\nexport default function PatientCreate() { return null; }\n`);
}

let notes: unknown = "Retorno em 30 dias.";
let server: ReturnType<typeof Bun.serve>;

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch(request) {
      const path = new URL(request.url).pathname;
      const shared = { auth: { user: null }, flash: {}, errors: {}, head: [{ tag: "title", content: "Clínica" }] };
      const page = path === "/patients/create"
        ? { component: "patients/create", props: { ...shared, insurances: ["Particular"], error: null }, url: path, version: "1" }
        : { component: "patients/show", props: { ...shared, patient, upcoming: [], history: [appointment(notes)], error: null }, url: path, version: "1" };
      return Response.json(page, { headers: { "X-Inertia": "true" } });
    },
  });
});
afterAll(() => server.stop(true));

describe("compare with declared types, adapter props and errors (lote R)", () => {
  let project: ReturnType<typeof makeProject>;
  let restore: () => void;
  let base: string;
  beforeEach(() => {
    project = makeProject();
    restore = isolate(project.home);
    base = `http://127.0.0.1:${server.port}`;
    notes = "Retorno em 30 dias.";
    writeFileSync(join(project.root, ".specsfy", "project.json"), JSON.stringify({ schema: "specsfy.project/1", flow: "mockup-first", phase: "backend", stack: { backend: "laravel-go" } }));
  });
  afterEach(() => {
    restore();
    project.cleanup();
  });

  test("the declared types are read in depth through the imported file", async () => {
    writeClinic(project.root, SHOW_PAGE);
    const contract = await backendContract(project.root, "0007");
    const show = contract.routes.find((route) => route.path === "/patients/:patient")!;
    expect(show.props["history[].notes"]).toEqual(["null"]);
    expect(show.declared["history[].notes"]).toEqual(["null", "string"]);
    expect(show.declared["history[].professional.color"]).toEqual(["string"]);
    expect(show.declared["patient"]).toEqual(["null", "object"]);
    expect(show.declared["patient.lastVisitAt"]).toEqual(["null", "string"]);
    expect(show.declared["patient.createdAt"]).toEqual(["string"]);
    expect(declaredPropsShape(`type SlotsProps = { slots: ScheduleSlot[] };\n${CLINIC_TYPES}`)["slots[].appointment.patient.phone"]).toEqual(["string"]);
  });

  test("a field declared string | null accepts a string the example data never showed", async () => {
    writeClinic(project.root, SHOW_PAGE);
    const result = await compareRoutes(project.root, { url: base, route: "/patients/:patient" });
    expect(result.routes[0]).toMatchObject({ status: "match", differences: [] });
  });

  test("without declared types the comparison keeps the types of the example data", async () => {
    writeClinic(project.root, UNTYPED_PAGE);
    const result = await compareRoutes(project.root, { url: base, route: "/patients/:patient" });
    expect(result.routes[0]!.status).toBe("different");
    expect(result.routes[0]!.differences).toEqual([{ key: "history[].notes", kind: "type", expected: ["null"], actual: ["string"] }]);
  });

  test("a type outside the declared union is still a difference", async () => {
    writeClinic(project.root, SHOW_PAGE);
    notes = 42;
    const result = await compareRoutes(project.root, { url: base, route: "/patients/:patient" });
    expect(result.routes[0]!.differences).toEqual([{ key: "history[].notes", kind: "type", expected: ["null"], actual: ["number"] }]);
  });

  test("head of Laravel for Go and errors stay out and are listed as ignored", async () => {
    writeClinic(project.root, SHOW_PAGE);
    const result = await compareRoutes(project.root, { url: base });
    const create = result.routes.find((route) => route.path === "/patients/create")!;
    expect(create.status).toBe("match");
    expect(create.ignored).toEqual([{ key: "auth", reason: "shared" }, { key: "flash", reason: "shared" }, { key: "head", reason: "adapter" }, { key: "errors", reason: "errors" }]);
    expect(compareText(result)).toContain("ignored auth (shared), flash (shared), head (adapter), errors (validation)");
  });

  test("head is an extra prop for a stack without adapter props", async () => {
    writeClinic(project.root, SHOW_PAGE);
    writeFileSync(join(project.root, ".specsfy", "project.json"), JSON.stringify({ schema: "specsfy.project/1", flow: "mockup-first", phase: "backend", stack: { backend: "laravel-php" } }));
    const route = (await compareRoutes(project.root, { url: base, route: "/patients/create" })).routes[0]!;
    expect(route.differences.length).toBeGreaterThan(0);
    expect(route.differences.every((item) => item.kind === "extra" && item.key.startsWith("head"))).toBe(true);
    expect(route.differences[0]).toMatchObject({ key: "head", kind: "extra" });
  });

  test("compareShapes: declared optional keys may be absent and open paths take any key", () => {
    expect(compareShapes({ patient: ["object"], "patient.id": ["number"] }, {}, [], { patient: ["null", "object"] })).toEqual([]);
    expect(compareShapes({ meta: ["object"] }, { meta: ["object"], "meta.any": ["string"] }, [], { meta: ["object"], "meta.*": ["string"] })).toEqual([]);
    expect(compareShapes({ a: ["string"] }, { a: ["string"], b: ["number"] }, [], { b: ["number"] })).toEqual([]);
  });
});
