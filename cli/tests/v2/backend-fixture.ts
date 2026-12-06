/**
 * Mockup fixture of the backend phase tests (spec 0035): a route of spec
 * 0007 with a page that declares its props, a data module without
 * dependencies (so it runs without node_modules) and shared props.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** Writes `mockup/routes.json`, the data module, `mockup/shared.ts` and the page. */
export function writeMockup(root: string): void {
  mkdirSync(join(root, "mockup", "data"), { recursive: true });
  mkdirSync(join(root, "resources", "js", "pages", "Customers"), { recursive: true });
  writeFileSync(join(root, "mockup", "routes.json"), JSON.stringify({
    schema: "specsfy.mockup/1",
    seed: 7,
    routes: [{
      path: "/customers",
      page: "Customers/Index",
      data: "customers.index",
      variants: ["default", "empty", "error"],
      spec: "0007",
      actions: [{ method: "post", path: "/customers", redirect: "/customers", errors: { name: "Informe o nome.", email: "E-mail inválido." } }],
    }],
  }, null, 2));
  writeFileSync(join(root, "mockup", "data", "customers.ts"), `export function index(variant: string = 'default', context: { seed?: number } = {}) {
  if (variant === 'error') return { customers: [], total: 0, error: 'Falhou.' };
  if (variant === 'empty') return { customers: [], total: 0, error: null };
  return { customers: [{ id: 'c1', name: 'Ana', active: true, seed: context.seed ?? 0 }], total: 1, error: null };
}
`);
  writeFileSync(join(root, "mockup", "shared.ts"), `export function createSharedProps() {
  return { auth: { user: { id: 'u1', name: 'Rita' } }, flash: {}, navigation: [{ label: 'Clientes', href: '/customers' }] };
}
`);
  writeFileSync(join(root, "resources", "js", "pages", "Customers", "Index.tsx"), `interface CustomersIndexProps {
  customers: Array<{ id: string; name: string; active: boolean }>;
  total: number;
  error?: string | null;
}

export default function Index({ customers }: CustomersIndexProps) {
  return <div>{customers.length}</div>;
}
`);
}
