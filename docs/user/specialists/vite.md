# Vite

O especialista Vite orienta a configuração, o desenvolvimento e o build de SPAs
React e frontends modernos com Vite: plugins React e Tailwind, variáveis de
ambiente `VITE_*`, `server.proxy` para APIs locais, aliases, code-splitting,
assets e validação com `vite preview`.

## Quando usar

- O projeto usa `vite` ou `vite.config.ts` para uma SPA React.
- A tarefa envolve variáveis de ambiente `VITE_*`, modos (`.env.*`),
  `server.proxy` para chamar um backend local, `resolve.alias`, `base` path,
  code-splitting ou otimização de build.

Hooks e estado React ficam com [React](react.md). Frameworks full-stack sobre
Vite ficam com [TanStack Start](tanstack-start.md),
[React Router](react-router.md) ou [Cloudflare Workers](cloudflare-workers.md).

## Como ele trabalha

1. Confirma versão instalada do Vite, plugins ativos e `tsconfig.json`.
2. Define `ImportMetaEnv` em `src/vite-env.d.ts` e valida variáveis públicas
   na inicialização.
3. Configura `server.proxy` para o backend local na mesma origem (`/api`).
4. Organiza `resolve.alias` alinhado ao TypeScript e divide rotas pesadas com
   importação dinâmica.
5. Valida com `tsc --noEmit`, `vitest run`, `vite build` e `vite preview`.

## Padrões aplicados

- Apenas variáveis com prefixo `VITE_` entram no código do cliente; segredos
  nunca entram em `VITE_*`.
- `server.proxy` substitui CORS permissivo em desenvolvimento local.
- Assets importados pelo código ficam em `src/` para ganhar hash de cache;
  `public/` guarda apenas arquivos de URL fixa.
- `vite preview` valida o artefato compilado antes da entrega.

## Erros que ele evita

- Expor chaves privadas em `VITE_*`.
- Usar `process.env` no código do navegador em vez de `import.meta.env`.
- Abrir `Access-Control-Allow-Origin: *` no backend para contornar porta
  local.
- Entregar alteração testada apenas em `vite dev` sem rodar `vite build`.

## Como conferir o resultado

- `npx tsc --noEmit` e `npx vitest run` passam sem erros.
- `npx vite build` gera `dist/` sem warnings críticos.
- `npx vite preview` carrega rotas e assets corretamente.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-vite --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [React](react.md) cuida de componentes, hooks e estado.
- [Cloudflare Workers](cloudflare-workers.md) integra Vite com Workers via
  `@cloudflare/vite-plugin`.
- [TanStack Start](tanstack-start.md) e [React Router](react-router.md)
  orquestram aplicações full-stack sobre Vite.
- [TypeScript](typescript.md) alinha `tsconfig.json` e `ImportMetaEnv`.

## Referência técnica

As instruções completas ficam em
[SKILL.md](../../../specialists/specsfy-specialist-vite/SKILL.md), com
[standards.md](../../../specialists/specsfy-specialist-vite/references/standards.md)
e o exemplo em `examples/`.
