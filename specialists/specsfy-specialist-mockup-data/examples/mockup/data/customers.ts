import { Faker, en, pt_BR } from '@faker-js/faker';
import { DEFAULT_MOCKUP_SEED, DEFAULT_REF_DATE } from '../shared';

export type DataVariant = 'default' | 'empty' | 'many' | 'error';

export type CustomerStatus = 'active' | 'inactive' | 'pending';

export type CustomerPlan = 'starter' | 'growth' | 'enterprise';

export interface Customer {
  id: string;
  name: string;
  email: string;
  company: string;
  status: CustomerStatus;
  plan: CustomerPlan;
  monthlyValueCents: number;
  createdAt: string;
}

export interface CustomerListFilters {
  search: string;
  status: CustomerStatus | 'all';
}

export interface PaginationMeta {
  page: number;
  perPage: number;
  total: number;
  lastPage: number;
}

export interface CustomerIndexProps {
  customers: Customer[];
  filters: CustomerListFilters;
  meta: PaginationMeta;
  error?: string | null;
}

export interface CustomerShowProps {
  customer: Customer | null;
  error?: string | null;
}

export interface CustomerFormProps {
  mode: 'create' | 'edit';
  customer: Customer | null;
  submitUrl: string;
  error?: string | null;
}

export interface CustomerRouteContext {
  params?: { id?: string };
  query?: {
    search?: string;
    status?: CustomerStatus | 'all';
    page?: number;
  };
  seed?: number;
}

const CUSTOMER_SEED_OFFSET = 100;
const STATUSES: readonly CustomerStatus[] = ['active', 'active', 'pending', 'inactive'];
const PLANS: readonly CustomerPlan[] = ['starter', 'growth', 'enterprise'];
const PLAN_VALUES_CENTS: Record<CustomerPlan, number> = {
  starter: 9900,
  growth: 49900,
  enterprise: 149000,
};

function createCustomerFaker(seed: number): Faker {
  const faker = new Faker({ locale: [pt_BR, en] });
  faker.seed(seed + CUSTOMER_SEED_OFFSET);
  faker.setDefaultRefDate(DEFAULT_REF_DATE);
  return faker;
}

export function buildCustomersDataset(
  seed: number = DEFAULT_MOCKUP_SEED,
  count: number = 12,
): Customer[] {
  const faker = createCustomerFaker(seed);
  const customers: Customer[] = [];

  for (let idx = 1; idx <= count; idx += 1) {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const plan = faker.helpers.arrayElement(PLANS);
    const status = faker.helpers.arrayElement(STATUSES);
    const id = `cus_${String(idx).padStart(2, '0')}`;

    customers.push({
      id,
      name: `${firstName} ${lastName}`,
      email: faker.internet
        .email({ firstName, lastName, provider: 'example.com' })
        .toLowerCase(),
      company: faker.company.name(),
      status,
      plan,
      monthlyValueCents: PLAN_VALUES_CENTS[plan],
      createdAt: faker.date.past({ years: 1 }).toISOString(),
    });
  }

  return customers;
}

export function index(
  variant: DataVariant = 'default',
  context: CustomerRouteContext = {},
): CustomerIndexProps {
  const seed = context.seed ?? DEFAULT_MOCKUP_SEED;
  const search = context.query?.search?.trim() ?? '';
  const status = context.query?.status ?? 'all';
  const page = Math.max(1, context.query?.page ?? 1);
  const perPage = 12;

  if (variant === 'error') {
    return {
      customers: [],
      filters: { search, status },
      meta: { page: 1, perPage, total: 0, lastPage: 1 },
      error: 'Could not load customers right now. Please try again.',
    };
  }

  if (variant === 'empty') {
    return {
      customers: [],
      filters: { search, status },
      meta: { page: 1, perPage, total: 0, lastPage: 1 },
      error: null,
    };
  }

  const totalCount = variant === 'many' ? 64 : 12;
  const dataset = buildCustomersDataset(seed, totalCount);

  const filtered = dataset.filter((customer) => {
    const matchesStatus = status === 'all' || customer.status === status;
    if (!matchesStatus) return false;
    if (!search) return true;
    const needle = search.toLowerCase();
    return (
      customer.name.toLowerCase().includes(needle) ||
      customer.email.toLowerCase().includes(needle) ||
      customer.company.toLowerCase().includes(needle)
    );
  });

  const lastPage = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, lastPage);
  const start = (safePage - 1) * perPage;

  return {
    customers: filtered.slice(start, start + perPage),
    filters: { search, status },
    meta: {
      page: safePage,
      perPage,
      total: filtered.length,
      lastPage,
    },
    error: null,
  };
}

export function show(
  variant: DataVariant = 'default',
  context: CustomerRouteContext = {},
): CustomerShowProps {
  const seed = context.seed ?? DEFAULT_MOCKUP_SEED;

  if (variant === 'error') {
    return {
      customer: null,
      error: 'Could not load customer details.',
    };
  }

  if (variant === 'empty') {
    return {
      customer: null,
      error: null,
    };
  }

  const dataset = buildCustomersDataset(seed, 64);
  const targetId = context.params?.id ?? 'cus_01';
  const customer = dataset.find((item) => item.id === targetId) ?? dataset[0] ?? null;

  return {
    customer,
    error: null,
  };
}

export function create(
  variant: DataVariant = 'default',
): CustomerFormProps {
  return {
    mode: 'create',
    customer: null,
    submitUrl: '/customers',
    error: variant === 'error' ? 'Could not initialize customer form.' : null,
  };
}

export function edit(
  variant: DataVariant = 'default',
  context: CustomerRouteContext = {},
): CustomerFormProps {
  const seed = context.seed ?? DEFAULT_MOCKUP_SEED;
  const targetId = context.params?.id ?? 'cus_01';

  if (variant === 'error') {
    return {
      mode: 'edit',
      customer: null,
      submitUrl: `/customers/${targetId}`,
      error: 'Could not load customer for editing.',
    };
  }

  if (variant === 'empty') {
    return {
      mode: 'edit',
      customer: null,
      submitUrl: `/customers/${targetId}`,
      error: null,
    };
  }

  const dataset = buildCustomersDataset(seed, 64);
  const customer = dataset.find((item) => item.id === targetId) ?? dataset[0] ?? null;

  return {
    mode: 'edit',
    customer,
    submitUrl: `/customers/${customer?.id ?? targetId}`,
    error: null,
  };
}
