import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { readPublicEnv } from '@/lib/env';

const env = readPublicEnv({
  VITE_APP_NAME: import.meta.env.VITE_APP_NAME || 'Specsfy Demo',
  VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
});

function App() {
  return (
    <main>
      <h1>{env.appName}</h1>
      <p>API: {env.apiBaseUrl}</p>
    </main>
  );
}

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
