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

const FEATURED_CUSTOMERS: Array<Omit<Customer, 'id' | 'createdAt'>> = [
  {
    name: 'Dra. Paula Nogueira',
    email: 'paula@clinicasorriso.com.br',
    company: 'Clínica Sorriso',
    status: 'active',
  },
  {
    name: 'Dr. Ricardo Vasconcelos',
    email: 'ricardo@clinicavida.com.br',
    company: 'Clínica Vida',
    status: 'active',
  },
  {
    name: 'Camila Ferreira',
    email: 'camila.ferreira@clinicasorriso.com.br',
    company: 'Clínica Sorriso',
    status: 'active',
  },
  {
    name: 'Juliana Rocha',
    email: 'juliana@salaobelaforma.com.br',
    company: 'Salão Bela Forma',
    status: 'active',
  },
  {
    name: 'Eduardo Azevedo',
    email: 'eduardo@clinicavida.com.br',
    company: 'Clínica Vida',
    status: 'active',
  },
  {
    name: 'Patrícia Campos',
    email: 'patricia@estudiobemestar.com.br',
    company: 'Estúdio Bem-Estar',
    status: 'inactive',
  },
];

const CLINIC_UNITS = [
  'Clínica Sorriso',
  'Clínica Vida',
  'Salão Bela Forma',
  'Estúdio Bem-Estar',
  'Clínica Sorriso · Unidade Jardins',
  'Clínica Vida · Unidade Centro',
];

/** The same 18 customers for every route, so list and detail agree. */
export function buildCustomers(seed: number = DEFAULT_MOCKUP_SEED, count = 18): Customer[] {
  const faker = createFaker(seed, CUSTOMERS_OFFSET);

  return Array.from({ length: count }, (_, index) => {
    const featured = FEATURED_CUSTOMERS[index];

    if (featured) {
      return {
        id: index + 1,
        ...featured,
        createdAt: faker.date.past({ years: 1 }).toISOString(),
      };
    }

    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const company = CLINIC_UNITS[index % CLINIC_UNITS.length]!;

    return {
      id: index + 1,
      name: `${firstName} ${lastName}`,
      email: faker.internet.email({ firstName, lastName, provider: 'agendaclara.com.br' }).toLowerCase(),
      company,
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
    return { customers: [], filters, error: 'Não foi possível carregar os clientes agora.' };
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
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  return { customers, filters, error: null };
}

/** `GET /customers/:id`: one customer of the same dataset. */
export function show(variant: DataVariant = 'default', context: RouteContext = {}) {
  if (variant === 'error') {
    return { customer: null, error: 'Não foi possível carregar este cliente.' };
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
    return { customer: null, error: 'Não foi possível abrir o formulário agora.' };
  }

  if (variant === 'loading') {
    return { error: null };
  }

  return { customer: null, error: null };
}

/** `GET /customers/:id/edit`: the form filled with one customer. */
export function edit(variant: DataVariant = 'default', context: RouteContext = {}) {
  if (variant === 'error') {
    return { customer: null, error: 'Não foi possível abrir o formulário de edição.' };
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
