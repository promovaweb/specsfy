import { hostname } from 'node:os';
import path from 'node:path';
import type { StorybookConfig } from '@storybook/react-vite';

// `specsfy serve` starts Storybook with --host <serve.host> and passes the
// accepted names in SPECSFY_ALLOWED_HOSTS; a wildcard host accepts every
// name, so a tailnet address does not get 403.
const host = process.env.HOST?.trim() ?? '';
const allowedHosts: true | string[] = host === '0.0.0.0' || host === '::'
  ? true
  : [...new Set([hostname(), ...(process.env.SPECSFY_ALLOWED_HOSTS ?? '').split(',').map((item) => item.trim()).filter(Boolean)])];

const config: StorybookConfig = {
  stories: [
    '../resources/js/components/**/*.stories.@(ts|tsx)',
  ],
  addons: [
    '@storybook/addon-a11y',
    '@storybook/addon-docs',
  ],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  async viteFinal(viteConfig) {
    return {
      ...viteConfig,
      server: { ...viteConfig.server, allowedHosts },
      resolve: {
        ...viteConfig.resolve,
        alias: {
          ...viteConfig.resolve?.alias,
          '@': path.resolve(process.cwd(), 'resources/js'),
        },
      },
    };
  },
};

export default config;
