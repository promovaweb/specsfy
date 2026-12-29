---
name: specsfy-specialist-vite
description: "Configurar, revisar e otimizar projetos Vite para SPAs React e frontends modernos: vite.config.ts, plugins React e Tailwind, variáveis de ambiente VITE_* e modos, server.proxy em desenvolvimento, build de produção, code-splitting, assets e vite preview. Use quando o projeto usa vite ou vite.config.* para SPA React, proxy de API ou build. Não use para estado e hooks React: use specsfy-specialist-react. Para frameworks SSR sobre Vite, use specsfy-specialist-tanstack-start, specsfy-specialist-react-router ou specsfy-specialist-cloudflare-workers."
---

# Vite

## Quando usar

| Situação | Abra |
| --- | --- |
| SPA React com Vite, `vite.config.ts`, `.env` e `VITE_*`, `server.proxy`, aliases, code-splitting, assets, `vite build` e `vite preview` | [Padrões de Vite](references/standards.md) |

Não use para:

- Hooks, estado, composição e acessibilidade de componentes React. Use
  `specsfy-specialist-react`.
- Rotas de servidor, `createServerFn` ou SSR do TanStack Start. Use
  `specsfy-specialist-tanstack-start`.
- `loader`, `action` e modo framework do React Router. Use
  `specsfy-specialist-react-router`.
- Runtime Workers, bindings D1/KV/R2 e CLI `cf`. Use
  `specsfy-specialist-cloudflare-workers`.
- Integração de páginas Inertia em projetos Laravel. Use
  `specsfy-specialist-inertia`.

Combine com `specsfy-specialist-react` para a camada de componentes da SPA,
com `specsfy-specialist-typescript` para alinhar `tsconfig.json` com
`resolve.alias` e `vite-env.d.ts`, e com `specsfy-specialist-tailwind-css`
quando o build usa `@tailwindcss/vite`.

## No Specsfy

1. **Fonte de entrada por fase**
   - Em `specsfy-02-backlog`, leia o item em `specs/backlog/` e registre ali
     as decisões e sinais do especialista, além das dúvidas abertas.
   - Em `specsfy-03-specify` e `specsfy-04-validate`, use a
     spec aberta e devolva a conclusão à seção trabalhada pela fase.
   - Em `specsfy-05-tasks`, ajude a sugerir e sincronizar especialistas e modos
     entre o cabeçalho, a seção 8 e as tarefas. Só essa fase escreve a seção 14.
   - Em `specsfy-06-implement`, limite-se à tarefa indicada e ao passo carregado.

   Nas fases com spec, leia a spec aberta indicada pela skill chamadora ou
   localizada por `specsfy status`. Consulte a linha `| Especialistas |`,
   a subseção `#### Especialistas` em `### 8. Plano técnico` e a seção
   pertinente à fase.
   Leia também `.specsfy/STACK.md` e `.specsfy/RULES.md` e, quando a tarefa
   tocar telas, `INTERFACE.md`.
2. Siga o modo indicado na spec ou na tarefa, no formato
   `Especialista: specsfy-specialist-vite`. O especialista tem um modo único.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre na seção 8 os
   plugins Vite ativos, o prefixo e o contrato de variáveis `VITE_*`, a regra
   de `server.proxy` para a API em desenvolvimento e a estratégia de build e
   publicação da SPA (`dist/` e fallback para `index.html`).

## Fluxo

1. Leia [references/standards.md](references/standards.md) e inspecione
   `package.json`, lockfile, `vite.config.ts` e `tsconfig.json` para
   identificar a versão do Vite, o bundler interno ativo, os plugins
   instalados e o modo de entrega da SPA.
2. Defina o contrato de variáveis de ambiente: declare `ImportMetaEnv` em
   `src/vite-env.d.ts`, valide variáveis obrigatórias na inicialização e
   mantenha arquivos `.env*.local` fora do Git.
3. Configure `server.proxy` no `vite.config.ts` para encaminhar `/api` ao
   backend local durante o desenvolvimento, evitando CORS permissivo no
   servidor só para contornar portas diferentes.
4. Organize `resolve.alias` (por exemplo `@ -> ./src`) sincronizado com
   `tsconfig.json` e divida rotas pesadas com `React.lazy` + `Suspense` para
   manter o chunk inicial enxuto.
5. Escreva ou atualize os testes no Vitest para a configuração de ambiente,
   camada de cliente HTTP e componentes antes de finalizar a alteração.
6. Valide com `tsc --noEmit`, `vitest run`, `vite build` e inspeção do bundle
   gerado em `dist/` via `vite preview`.

## Padrões

- Expor ao navegador apenas variáveis com prefixo `VITE_`; nunca colocar
  chaves privadas, senhas ou tokens de serviço em variáveis `VITE_*`, porque
  o Vite substitui `import.meta.env.VITE_*` estaticamente no JS público.
- Tipar todas as variáveis esperadas em `src/vite-env.d.ts` (`interface
  ImportMetaEnv`) e manter `.env.example` versionado sem segredos e
  `.env.local` / `.env.*.local` no `.gitignore`.
- Usar `server.proxy` em `vite.config.ts` para chamar a API local na mesma
  origem (`/api`) durante o desenvolvimento, preservando cookies `SameSite=Lax`
  e evitando `Access-Control-Allow-Origin: *`.
- Configurar `base` explicitamente quando a SPA for servida sob subcaminho
  (por exemplo `/app/`), e garantir fallback de rotas para `index.html` no
  servidor de produção.
- Usar `vite preview` para validar o artefato compilado (`dist/`) antes de
  entregar, pois `vite dev` serve módulos ESM sem bundling e mascara erros de
  build ou caminhos de asset.
- Preferir importações dinâmicas (`import()`) por rota para code-splitting
  natural em vez de criar regras manuais frágeis de chunks sem medição.
- Manter `resolve.alias` no `vite.config.ts` espelhado em `compilerOptions.paths`
  no `tsconfig.json` (ou usar plugin de resolução alinhado).

## Antipadrões

- Colocar segredo de API externa em `VITE_SECRET_KEY`: o valor aparece em
  texto plano no bundle servido ao navegador.
- Usar `process.env` no código do navegador em projeto Vite: falha em runtime
  ou exige shims desnecessários; o contrato do Vite é `import.meta.env`.
- Abrir `Access-Control-Allow-Origin: *` no backend para resolver erro de
  porta local entre `:5173` e `:3000`: use `server.proxy`.
- Colocar assets importados pelo código em `public/` e referenciá-los por
  string solta sem hash: perde cache busting e verificação no build; reserve
  `public/` para arquivos com URL fixa (`robots.txt`, `favicon.ico`).
- Confiar só em `vite dev` sem rodar `vite build` e `vite preview`: erros de
  importação circular, CJS/ESM e resolução de assets só aparecem no build.

## Validação

- `npx tsc --noEmit` sem erros, validando `vite-env.d.ts` e aliases.
- `npx vitest run` verde para módulos de ambiente, cliente HTTP e UI.
- `npx vite build` concluído sem warnings críticos de chunk ou resolução,
  inspecionando o tamanho dos chunks impressos na saída.
- `npx vite preview` verificado com recarga direta em rota profunda e assets
  carregados com hash.
- Conferência de que nenhum segredo entrou em `.env`, `.env.example` ou
  variáveis `VITE_*`.
- Não declarar o build ou o proxy corretos sem essas comprovações executadas.

## Skills relacionadas

- `specsfy-specialist-react` para componentes, hooks, estado e acessibilidade
  na SPA React.
- `specsfy-specialist-typescript` para `tsconfig.json`, `paths` e tipagem de
  `ImportMetaEnv`.
- `specsfy-specialist-tailwind-css` para integração de Tailwind CSS com
  `@tailwindcss/vite`.
- `specsfy-specialist-cloudflare-workers` quando o Vite serve a SPA junto com
  um Worker via `@cloudflare/vite-plugin`.
- `specsfy-specialist-tanstack-start` e `specsfy-specialist-react-router`
  quando o projeto evolui de SPA para framework full-stack sobre Vite.
- `specsfy-specialist-storybook` para documentação visual e aprovação de
  componentes usando `@storybook/react-vite`.
- `specsfy-specialist-testing` para Vitest e Playwright sobre a SPA.
- `specsfy-specialist-nestjs` para proxy `/api` no `vite.config.ts` e entrega do build `web/dist/` com NestJS.
- `specsfy-specialist-fastapi` para proxy `/api` no `vite.config.ts` e consumo do OpenAPI gerado pelo FastAPI.
- `specsfy-specialist-django` para integração com `django-vite` em projetos Inertia ou proxy `/api` em SPAs com DRF/Ninja.
- `specsfy-specialist-dotnet` para proxy `/api` no `vite.config.ts`, `SpaProxy` e empacotamento da SPA em ASP.NET Core.
- `specsfy-specialist-spring-boot` para proxy `/api` no `vite.config.ts` e cópia de `web/dist/` no build Maven/Gradle.

Leia [references/standards.md](references/standards.md) para estrutura de
projeto, variáveis de ambiente, `server.proxy`, build, assets e fontes
oficiais. Veja o exemplo em `examples/`.
