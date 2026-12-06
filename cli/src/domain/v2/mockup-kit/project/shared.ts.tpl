/**
 * Props shared by every page of the mockup (user, flash, menu), created by
 * `specsfy mockup init`. Deterministic: a seeded Faker instance and a fixed
 * reference date, so the screen does not change on reload.
 */
import { Faker, en } from '@faker-js/faker';

export const DEFAULT_MOCKUP_SEED = 20261206;
export const DEFAULT_REF_DATE = '2026-12-06T12:00:00.000Z';

/** Props every page receives. */
export interface SharedProps {
  [key: string]: unknown;
  auth: { user: { id: string; name: string; email: string } | null };
  flash: { success?: string; error?: string };
  navigation: Array<{ label: string; href: string }>;
}

/** Seeded Faker instance; `offset` separates the sequence of each module. */
export function createFaker(seed: number = DEFAULT_MOCKUP_SEED, offset = 0): Faker {
  const faker = new Faker({ locale: [en] });
  faker.seed(seed + offset);
  faker.setDefaultRefDate(DEFAULT_REF_DATE);
  return faker;
}

/** Shared props of the mockup. */
export function createSharedProps(overrides: Partial<SharedProps> = {}, seed: number = DEFAULT_MOCKUP_SEED): SharedProps {
  const faker = createFaker(seed, 10);
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  return {
    auth: { user: { id: 'usr_01', name: `${firstName} ${lastName}`, email: faker.internet.email({ firstName, lastName, provider: 'example.com' }).toLowerCase() } },
    flash: {},
    navigation: [{ label: 'Home', href: '/' }],
    ...overrides,
  };
}
