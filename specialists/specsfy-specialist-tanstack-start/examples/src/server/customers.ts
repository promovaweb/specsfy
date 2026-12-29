import { createServerFn } from '@tanstack/react-start';

export interface Customer {
  id: string;
  name: string;
  email: string;
}

export interface CreateCustomerInput {
  name: string;
  email: string;
}

export function validateCustomerInput(input: unknown): CreateCustomerInput {
  const data = (input ?? {}) as Partial<CreateCustomerInput>;
  const name = data.name?.trim() ?? '';
  const email = data.email?.trim().toLowerCase() ?? '';
  if (!name || !email.includes('@')) {
    throw new Error('Nome e email válido são obrigatórios.');
  }
  return { name, email };
}

const store: Customer[] = [];

export async function createCustomerRecord(input: CreateCustomerInput): Promise<Customer> {
  const record: Customer = { id: crypto.randomUUID(), ...input };
  store.unshift(record);
  return record;
}

export const listCustomers = createServerFn({ method: 'GET' }).handler(async () => {
  return [...store];
});

export const createCustomer = createServerFn({ method: 'POST' })
  .validator(validateCustomerInput)
  .handler(async ({ data }) => {
    return createCustomerRecord(data);
  });
