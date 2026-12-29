import { describe, expect, it } from 'vitest';
import { createCustomerRecord, validateCustomerInput } from '../src/server/customers';

describe('customers server logic', () => {
  it('validates and creates a customer record', async () => {
    const input = validateCustomerInput({ name: ' Grace Hopper ', email: 'GRACE@EXAMPLE.COM' });
    const created = await createCustomerRecord(input);
    expect(created.name).toBe('Grace Hopper');
    expect(created.email).toBe('grace@example.com');
    expect(created.id).toBeTruthy();
  });

  it('rejects missing name or invalid email', () => {
    expect(() => validateCustomerInput({ name: '', email: 'invalid' })).toThrow();
  });
});
