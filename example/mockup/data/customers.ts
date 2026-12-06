/**
 * Fake data of the Customers routes, one function per route of
 * `mockup/routes.json`: `customers.index`, `customers.show`,
 * `customers.create` and `customers.edit`. Faker with the seed of `routes.json` and a fixed
 * reference date, so the screens do not change on reload. The shape is the
 * contract the server takes over in the `backend` phase
 * (`resources/js/types/customers.ts`, `specsfy backend contract`).
 */
import { createFaker, DEFAULT_MOCKUP_SEED } from '../shared';

/** Variants declared for the routes. `loading` omits the main prop. */
export type DataVariant = 'default' | 'empty' | 'error' | 'loading';

/** Context of the request: route parameters, query string and seed. */
export interface RouteContext {
  params?: Record<string, string>;
  query?: Record<string, string>;
  seed?: number;
}

export type CustomerStatus = 'active' | 'inactive';

export interface Customer {
  id: number;
  name: string;
  email: string;
  company: string;
  status: CustomerStatus;
  createdAt: string;
}

const CUSTOMERS_OFFSET = 200;

/** The same 18 customers for every route, so list and detail agree. */
export function buildCustomers(seed: number = DEFAULT_MOCKUP_SEED, count = 18): Customer[] {
  const faker = createFaker(seed, CUSTOMERS_OFFSET);

  return Array.from({ length: count }, (_, index) => {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();

    return {
      id: index + 1,
      name: `${firstName} ${lastName}`,
      email: faker.internet.email({ firstName, lastName, provider: 'example.com' }).toLowerCase(),
      company: faker.company.name(),
      status: faker.helpers.arrayElement<CustomerStatus>(['active', 'active', 'active', 'inactive']),
      createdAt: faker.date.past({ years: 2 }).toISOString(),
    };
  });
}

function filtersOf(context: RouteContext) {
  const search = (context.query?.search ?? '').trim().slice(0, 100);
  const raw = context.query?.status;
  const status: CustomerStatus | 'all' = raw === 'active' || raw === 'inactive' ? raw : 'all';

  return { search, status };
}

/** `GET /customers`: list with the search and status filters. */
export function index(variant: DataVariant = 'default', context: RouteContext = {}) {
  const filters = filtersOf(context);

  if (variant === 'error') {
return { customers: [], filters, error: 'Could not load customers right now.' };
}

  if (variant === 'empty') {
return { customers: [], filters, error: null };
}

  if (variant === 'loading') {
return { filters, error: null };
}

  const needle = filters.search.toLowerCase();
  const customers = buildCustomers(context.seed)
    .filter((customer) => filters.status === 'all' || customer.status === filters.status)
    .filter((customer) => !needle || [customer.name, customer.email, customer.company].some((value) => value.toLowerCase().includes(needle)))
    .sort((a, b) => a.name.localeCompare(b.name));

  return { customers, filters, error: null };
}

/** `GET /customers/:id`: one customer of the same dataset. */
export function show(variant: DataVariant = 'default', context: RouteContext = {}) {
  if (variant === 'error') {
return { customer: null, error: 'Could not load this customer.' };
}

  if (variant === 'empty') {
return { customer: null, error: null };
}

  if (variant === 'loading') {
return { error: null };
}

  const customers = buildCustomers(context.seed);
  const id = Number(context.params?.id ?? 1);

  return { customer: customers.find((customer) => customer.id === id) ?? customers[0]!, error: null };
}

/** `GET /customers/create`: the empty form. */
export function create(variant: DataVariant = 'default') {
  if (variant === 'error') {
return { customer: null, error: 'Could not open the form right now.' };
}

  if (variant === 'loading') {
return { error: null };
}

  return { customer: null, error: null };
}

/** `GET /customers/:id/edit`: the form filled with one customer. */
export function edit(variant: DataVariant = 'default', context: RouteContext = {}) {
  if (variant === 'error') {
return { customer: null, error: 'Could not open the form right now.' };
}

  if (variant === 'empty') {
return { customer: null, error: null };
}

  if (variant === 'loading') {
return { error: null };
}

  const customers = buildCustomers(context.seed);
  const id = Number(context.params?.id ?? 1);

  return { customer: customers.find((customer) => customer.id === id) ?? customers[0]!, error: null };
}
