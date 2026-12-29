# Django com React

## Modo 1: Inertia (`inertia-django` + `django-vite`)

Recomendado para aplicações web Django com React no fluxo `mockup-first`,
porque elimina a duplicação de API REST e mantém autenticação por sessão e
CSRF nativos do Django.

- `inertia-django` adiciona `inertia.middleware.InertiaMiddleware` e permite
  retornar `inertia.render(request, "customers/index", props={...})` direto
  das views Django.
- `django-vite` carrega o servidor HMR do Vite em desenvolvimento e lê o
  `manifest.json` compilado em produção (com `collectstatic` + WhiteNoise ou
  CDN).
- Onde ficam páginas e componentes (Specsfy e Storybook):

```text
frontend/
  src/
    pages/              # Páginas Inertia React (campo v2.pages)
    components/         # Componentes e stories do Storybook
    main.tsx            # createInertiaApp resolvendo ./pages/**/*.tsx
  vite.config.ts
```

- Erros de validação em formulários Inertia seguem o redirect `303` (ou
  `302` convertido pelo middleware Inertia) com `errors` por campo e mensagens
  `flash` compartilhadas via `inertia.share`.

## Modo 2: API Django (DRF ou Django Ninja) + SPA React (Vite)

Recomendado quando o mesmo backend atende aplicativo mobile, integrações
externas ou equipes separadas de frontend.

- Em **Django Ninja**, o OpenAPI sai pronto em `/api/openapi.json`; em
  **DRF**, use `drf-spectacular` (`manage.py spectacular --file openapi.json`).
- Gere os tipos TypeScript em `web/src/lib/api/schema.d.ts` com
  `openapi-typescript` e consuma com `openapi-fetch`.
- Em desenvolvimento, configure `server.proxy` no `vite.config.ts` apontando
  `/api` para `http://127.0.0.1:8000` para manter mesma origem e cookies de
  sessão funcionando sem CORS aberto.

## Sessão, CSRF e CORS

- **Mesmo domínio (Inertia ou SPA atrás de proxy)**: use sessão nativa do
  Django (`HttpOnly`, `Secure`, `SameSite=Lax`) e envie o token CSRF no
  header `X-CSRFToken` (lido do cookie `csrftoken` pelo axios/Inertia ou
  helper `fetch`).
- **Domínios separados**: instale `django-cors-headers`, configure
  `CORS_ALLOWED_ORIGINS` com lista fechada, `CORS_ALLOW_CREDENTIALS = True` e
  `CSRF_TRUSTED_ORIGINS` com os domínios exatos. Nunca habilite
  `CORS_ALLOW_ALL_ORIGINS = True` junto com credenciais.

## Fontes oficiais

- inertia-django: https://github.com/inertiajs/inertia-django
- django-vite: https://github.com/MrBin99/django-vite
- Django CSRF: https://docs.djangoproject.com/en/stable/howto/csrf/
- drf-spectacular: https://drf-spectacular.readthedocs.io/en/latest/
- Django Ninja OpenAPI: https://django-ninja.dev/guides/api-docs/
- Vite Server Proxy: https://vite.dev/config/server-options.html#server-proxy
