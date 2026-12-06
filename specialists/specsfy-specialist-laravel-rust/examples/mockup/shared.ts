/**
 * Props shared by every mockup page and the seeded Faker factory. In the
 * server phase the same keys come from the Inertia shared data of the stack.
 */
import { Faker, en } from '@faker-js/faker';

export const DEFAULT_MOCKUP_SEED = 20261206;
export const DEFAULT_REF_DATE = '2026-12-06T12:00:00.000Z';

export interface SharedProps {
  [key: string]: unknown;
  name: string;
  flash: { success?: string; error?: string };
}

export function createFaker(seed: number = DEFAULT_MOCKUP_SEED, offset = 0): Faker {
  const faker = new Faker({ locale: [en] });
  faker.seed(seed + offset);
  faker.setDefaultRefDate(DEFAULT_REF_DATE);
  return faker;
}

export function createSharedProps(overrides: Partial<SharedProps> = {}): SharedProps {
  return { name: 'Customers', flash: {}, ...overrides };
}
