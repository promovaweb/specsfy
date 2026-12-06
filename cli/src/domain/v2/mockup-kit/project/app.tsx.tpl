/**
 * Inertia entry of the application, created by `specsfy mockup init`
 * because the project had none. The same file serves the mockup and, later,
 * the Laravel back-end.
 */
import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import type { ComponentType } from 'react';
import { createRoot } from 'react-dom/client';

const pages = import.meta.glob<{ default: ComponentType }>('./pages/**/*.tsx');

function kebab(name: string): string {
  return name.split('/').map((part) => part.replace(/([a-z0-9])([A-Z])/gu, '$1-$2').toLowerCase()).join('/');
}

void createInertiaApp({
  title: (title) => title || 'App',
  resolve: async (name) => {
    for (const candidate of [name, name.toLowerCase(), kebab(name)]) {
      const load = pages[`./pages/${candidate}.tsx`];
      if (load) return (await load()).default;
    }
    throw new Error(`Page not found in resources/js/pages/: ${name}`);
  },
  setup({ el, App, props }) {
    createRoot(el).render(<App {...props} />);
  },
});
