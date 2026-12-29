export interface PublicEnv {
  appName: string;
  apiBaseUrl: string;
}

export function readPublicEnv(raw: Record<string, string | undefined>): PublicEnv {
  const appName = raw.VITE_APP_NAME?.trim();
  const apiBaseUrl = (raw.VITE_API_BASE_URL?.trim() || '/api').replace(/\/+$/, '');

  if (!appName) {
    throw new Error('VITE_APP_NAME is required');
  }

  return { appName, apiBaseUrl };
}
