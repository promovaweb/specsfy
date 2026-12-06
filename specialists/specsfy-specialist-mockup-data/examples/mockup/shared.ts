import { Faker, en, pt_BR } from '@faker-js/faker';

export interface SharedUser {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'member';
}

export interface SharedTeam {
  id: string;
  name: string;
  slug: string;
}

export interface SharedFlash {
  success?: string;
  error?: string;
}

export interface NavigationItem {
  label: string;
  href: string;
}

export interface SharedProps {
  [key: string]: unknown;
  auth: {
    user: SharedUser | null;
  };
  team: SharedTeam;
  flash: SharedFlash;
  navigation: NavigationItem[];
}

export const DEFAULT_MOCKUP_SEED = 20261206;
export const DEFAULT_REF_DATE = '2026-12-06T12:00:00.000Z';

export function createSharedProps(
  overrides: Partial<SharedProps> = {},
  seed: number = DEFAULT_MOCKUP_SEED,
): SharedProps {
  const faker = new Faker({ locale: [pt_BR, en] });
  faker.seed(seed + 10);
  faker.setDefaultRefDate(DEFAULT_REF_DATE);

  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  const userName = `${firstName} ${lastName}`;

  const base: SharedProps = {
    auth: {
      user: {
        id: 'usr_01',
        name: userName,
        email: faker.internet
          .email({ firstName, lastName, provider: 'example.com' })
          .toLowerCase(),
        role: 'owner',
      },
    },
    team: {
      id: 'team_01',
      name: 'Northwind Operations',
      slug: 'northwind-ops',
    },
    flash: {},
    navigation: [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Customers', href: '/customers' },
      { label: 'Settings', href: '/settings' },
    ],
  };

  return {
    ...base,
    ...overrides,
    auth: overrides.auth ?? base.auth,
    team: overrides.team ?? base.team,
    flash: overrides.flash ?? base.flash,
    navigation: overrides.navigation ?? base.navigation,
  };
}
