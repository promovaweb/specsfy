import { and, desc, eq } from 'drizzle-orm';
import type { PgDatabase } from 'drizzle-orm/pg-core';
import { customers, type Customer, type NewCustomer } from './schema';

export async function listTenantCustomers(
  db: PgDatabase<never>,
  tenantId: string,
): Promise<Pick<Customer, 'id' | 'name' | 'email'>[]> {
  return db
    .select({
      id: customers.id,
      name: customers.name,
      email: customers.email,
    })
    .from(customers)
    .where(eq(customers.tenantId, tenantId))
    .orderBy(desc(customers.id));
}

export async function findTenantCustomerByEmail(
  db: PgDatabase<never>,
  tenantId: string,
  email: string,
): Promise<Customer | undefined> {
  const [row] = await db
    .select()
    .from(customers)
    .where(and(eq(customers.tenantId, tenantId), eq(customers.email, email.toLowerCase())))
    .limit(1);
  return row;
}

export async function insertCustomer(db: PgDatabase<never>, input: NewCustomer): Promise<Customer> {
  const [row] = await db
    .insert(customers)
    .values({ ...input, email: input.email.toLowerCase() })
    .returning();
  return row;
}
