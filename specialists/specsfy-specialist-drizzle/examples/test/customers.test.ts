import { describe, expect, it } from 'vitest';
import { getTableConfig } from 'drizzle-orm/pg-core';
import { customers } from '../src/db/schema';

describe('customers Drizzle schema', () => {
  it('declares tenant-scoped unique index on email', () => {
    const config = getTableConfig(customers);
    expect(config.name).toBe('customers');
    expect(config.columns.map((c) => c.name)).toEqual([
      'id',
      'tenant_id',
      'name',
      'email',
      'created_at',
    ]);
    expect(config.indexes.some((idx) => idx.config.name === 'customers_tenant_email_idx' && idx.config.unique)).toBe(true);
  });
});
