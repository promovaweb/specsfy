/**
 * Fake data of the route `/` (`welcome.index` in mockup/routes.json),
 * created by `specsfy mockup init`. One function per route; it receives the
 * variant chosen in the bar and the route context.
 */
import { createFaker, DEFAULT_MOCKUP_SEED } from '../shared';

/** Variants declared for the route. */
export type DataVariant = 'default' | 'empty' | 'error';

/** Context of the request: route parameters, query string and seed. */
export interface RouteContext {
  params?: Record<string, string>;
  query?: Record<string, string>;
  seed?: number;
}

/** Props of the welcome page. */
export function index(variant: DataVariant = 'default', context: RouteContext = {}) {
  const faker = createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 100);

  if (variant === 'error') {
return { title: 'Welcome', items: [], error: 'Could not load the items right now.' };
}

  if (variant === 'empty') {
return { title: 'Welcome', items: [], error: null };
}

  const items = Array.from({ length: 8 }, (_, index) => ({ id: `item_${String(index + 1).padStart(2, '0')}`, name: faker.company.name() }));

  return { title: 'Welcome', items, error: null };
}
