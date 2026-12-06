/**
 * Fake data of `GET /customers` (`customers.index` in `mockup/routes.json`).
 * Seeded Faker and a fixed reference date: the screen does not change on
 * reload. The returned shape is the contract the server takes over.
 */
import { createFaker, DEFAULT_MOCKUP_SEED } from '../shared';

export type DataVariant = 'default' | 'empty' | 'error' | 'loading';

export interface RouteContext {
  params?: Record<string, string>;
  query?: Record<string, string>;
  seed?: number;
}

type CustomerStatus = 'active' | 'inactive';

export function buildCustomers(seed: number = DEFAULT_MOCKUP_SEED, count = 12) {
  const faker = createFaker(seed, 200);
  return Array.from({ length: count }, (_, index) => {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    return {
      id: index + 1,
      name: `${firstName} ${lastName}`,
      email: faker.internet.email({ firstName, lastName, provider: 'example.com' }).toLowerCase(),
      company: faker.company.name(),
      status: faker.helpers.arrayElement<CustomerStatus>(['active', 'active', 'inactive']),
      createdAt: faker.date.past({ years: 2 }).toISOString(),
    };
  });
}

export function index(variant: DataVariant = 'default', context: RouteContext = {}) {
  const search = (context.query?.search ?? '').trim();
  const raw = context.query?.status;
  const status: CustomerStatus | 'all' = raw === 'active' || raw === 'inactive' ? raw : 'all';
  const filters = { search, status };
  if (variant === 'error') return { customers: [], filters, error: 'Could not load customers right now.' };
  if (variant === 'empty') return { customers: [], filters, error: null };
  if (variant === 'loading') return { filters, error: null };
  const needle = search.toLowerCase();
  const customers = buildCustomers(context.seed)
    .filter((customer) => status === 'all' || customer.status === status)
    .filter((customer) => !needle || `${customer.name} ${customer.email} ${customer.company}`.toLowerCase().includes(needle))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { customers, filters, error: null };
}
