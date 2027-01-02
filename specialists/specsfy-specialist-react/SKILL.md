---
name: specsfy-specialist-react
description: "Projetar, implementar e revisar interfaces React com React 19, React Compiler, Actions (useActionState, useFormStatus, useOptimistic), composição, estado, efeitos, concorrência, acessibilidade, performance e testes, sem supor um único servidor ou adaptador. Use quando a tarefa envolve componentes React, hooks, context, formulários ou integração da camada visual com SPA Vite, Inertia, Next.js, TanStack Start, React Router ou Cloudflare Workers. Para fronteiras server/client e roteamento de framework, combine com o especialista do servidor; para galeria visual pronta, use specsfy-specialist-ui-components."
---

# React

## Quando usar

- Acionar quando o pedido envolve componente, hook, context, formulário com
  Actions, lista, efeito, concorrência ou estado em React, em qualquer stack
  (SPA com Vite, Inertia, Next.js, TanStack Start, React Router ou
  Cloudflare Workers).
- Acionar também para revisar por que um componente rerenderiza demais, por
  que um efeito roda em loop, como habilitar React Compiler ou onde um estado
  deve viver.
- Não acionar para escolha de Server vs Client Component, cache de servidor
  ou roteamento de framework: combine com `specsfy-specialist-nextjs`,
  `specsfy-specialist-tanstack-start`, `specsfy-specialist-react-router`,
  `specsfy-specialist-inertia`, `specsfy-specialist-vite` ou
  `specsfy-specialist-cloudflare-workers`.
- Não acionar para escolher ou adaptar uma biblioteca de componentes visuais
  prontos: use `specsfy-specialist-ui-components` para o catálogo e
  `specsfy-specialist-interface` para a composição visual.
- Combinar com `specsfy-specialist-typescript` quando o componente expõe
  props públicas ou modela estado com union discriminada e com
  `specsfy-specialist-interface` para auditoria aprofundada de teclado e
  leitor de tela.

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
   Leia também `.specsfy/STACK.md` e
   `.specsfy/RULES.md` e, quando a tarefa renderizar tela, `INTERFACE.md`.
2. Siga o modo indicado na spec ou na tarefa, no formato
   `Especialista: specsfy-specialist-react`. Sem indicação, confirme pelo
   "Quando usar" acima se o React está instalado antes de assumir a stack.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Confirme telas e estados em `INTERFACE.md` e, quando a fase trabalhar o
   plano técnico da spec, registre o componente, o ownership de estado, como
   a tela se liga ao servidor da stack e o teste correspondente na seção 8 e
   na estratégia TDD.

## Fluxo

1. Para uma tela ou formulário, ler `INTERFACE.md` e a seção de interface da
   spec antes do código. Confirmar telas, fluxo de informação, campos,
   validações, padrão de abertura e estados. Se o material não existir,
   retornar ao `specsfy-specialist-interface`; não trocar uma interface pedida
   por endpoint ou componente vazio.
2. Confirmar no `package.json`, lockfile e `.specsfy/STACK.md` a versão do
   React instalada, se o React Compiler está ativo, qual servidor ou
   framework entrega a interface (SPA Vite, Inertia, Next.js, TanStack Start,
   React Router ou Cloudflare Workers) e a estratégia de testes. Só propor
   APIs presentes na versão instalada (como `<Activity>`, `useEffectEvent`,
   `<ViewTransition>`, Fragment refs ou Actions). Quando a tela usar
   shadcn/ui, identificar antes a base de primitives instalada seguindo
   `specsfy-specialist-ui-components`; nunca deduzir Radix ou Base UI pela
   aparência do componente. Se o projeto não declarar React, encaminhe ao
   especialista da stack observada.
3. Modelar os estados visíveis (nominal, loading, empty, error, stale,
   optimistic), os eventos que os produzem e quem é o dono de cada dado,
   respeitando como o servidor da stack entrega props, loaders ou API JSON.
4. Projetar a árvore de componentes com responsabilidades e props pequenas;
   preferir composição (`children`, slots) a um componente com dezenas de
   flags booleanas.
5. Manter cada estado no dono mais próximo capaz de resolvê-lo; derivar
   valores durante o render em vez de sincronizar com `useEffect`.
6. Usar Actions (`<form action={...}>`, `useActionState`, `useFormStatus`,
   `useOptimistic`) para fluxos assíncronos e envio de formulários quando
   compatível com o adaptador da stack, evitando booleanos manuais
   duplicados de `isSubmitting` e `error`.
7. Usar effects apenas para sincronizar com sistema externo (DOM,
   subscription, rede sem framework, storage), nunca para computar algo de
   props/state já disponíveis. Quando o effect precisa ler o valor mais
   recente sem reconectar a subscription, usar `useEffectEvent` quando
   suportado pela versão instalada.
8. Implementar semântica HTML e navegação por teclado antes do acabamento
   visual; cobrir com teste de comportamento observável e medir performance
   apenas quando houver sintoma real (ou confirmar que o React Compiler já
   otimiza o componente).
9. Registrar em `INTERFACE.md` cada bloco criado, alterado ou reaproveitado:
   responsabilidade, arquivo, props, eventos, estados, acessibilidade e telas
   consumidoras.

## Padrões

- Tratar a camada de apresentação React como independente do servidor:
  componentes reutilizáveis recebem dados e callbacks por props, enquanto a
  página ou rota faz a ponte com o servidor real (fetch/TanStack Query em SPA
  Vite, `usePage`/`useForm` em Inertia, Server Components/Actions em Next.js,
  `loader`/`createServerFn` em TanStack Start ou `loader`/`action` em React
  Router).
- Preferir composição (`children`, slots) a um componente genérico com muitas
  props de configuração; dividir quando a árvore de escolha interna cresce.
- Usar a galeria e a base de primitives confirmadas no projeto (por exemplo,
  shadcn/ui com Radix ou Base UI via `specsfy-specialist-ui-components`), sem
  presumir Laravel nem Inertia.
- Nunca copiar uma prop para `state` só para guardar o valor inicial; leia a
  prop diretamente, derive durante o render ou resete via `key`.
- Não usar `useEffect` para computar valor derivável de props/state
  existentes; calcule no render.
- Usar `useActionState`, `useFormStatus` e `useOptimistic` em React 19 para
  formulários e mutações assíncronas, mantendo estados `pending`, erro por
  campo e atualização otimista explícitos.
- Tornar loading, empty, error, stale e success estados explícitos da UI, não
  branches implícitos de um único booleano `loading`.
- Usar `key` estável e vinda dos dados (id) em listas; nunca o índice do
  array quando a ordem pode mudar ou itens podem ser removidos.
- Isolar cada `Context.Provider` pela frequência de mudança e
  responsabilidade; evitar god-context.
- Com React Compiler habilitado no build, não adicionar `memo`, `useMemo` ou
  `useCallback` especulativos: o compilador memoiza automaticamente e a
  memoização manual só entra com medição registrada ou restrição explícita.
- Usar `<Activity mode="hidden">` (quando suportado pela versão instalada)
  para preservar estado e DOM de abas e formulários reabertos, garantindo
  cleanup de efeitos de mídia e `<iframe>`.
- Testar pelo comportamento observável pelo usuário (texto, papel, estado),
  nunca por detalhes internos de hooks.

## Antipadrões

- Presumir que todo projeto React usa Inertia ou Laravel e acoplar
  componentes reutilizáveis a `usePage()` ou `router.post()` fora da camada
  de página.
- Efeito que sincroniza estado local com uma prop
  (`useEffect(() => setX(prop), [prop])`): sintoma de estado duplicado.
- Cadeia de effects que dispara outro effect via mudança de state
  ("effect chain"): colapsa em handler de evento, Action ou cálculo direto no
  render.
- `useEffect` sem array de dependências completo, silenciado com
  `eslint-disable`, ou `useEffectEvent` usado para esconder dependência que
  deveria reexecutar o effect.
- Context único guardando todo o estado global da aplicação ("god context").
- Adicionar `memo`/`useMemo`/`useCallback` por hábito em projetos com React
  Compiler ativo e sem medição de profiler.
- Adicionar `"use client"` em cascata no Next.js para contornar erro de hook
  em vez de isolar a interatividade no componente folha.

## Validação

- Percorrer a superfície alterada inteira por teclado e testar com leitor de
  tela quando houver papel, foco ou anúncio novo.
- Escrever testes para cada estado modelado (nominal, loading, empty, error,
  stale, optimistic) e para a recuperação de erro.
- Checar o console por warnings do React (chaves, hooks fora de ordem,
  atualização após unmount) e por avisos de hydration quando houver SSR.
- Quando houver React Compiler ativo, confirmar no build que não há violações
  das Rules of React impedindo a otimização dos componentes críticos.
- Rodar profiling ou análise de bundle somente diante de suposição concreta
  de performance, anexando medição antes/depois.
- Não declarar um componente acessível ou performático sem a comprovação
  acima; linguagem absoluta sem prova é proibida.

## Skills relacionadas

- `specsfy-specialist-ui-components` mantém o catálogo de composições React e
  Tailwind, identifica a base de primitives instalada e governa os componentes
  visuais; esta skill governa o comportamento React dentro deles.
- `specsfy-specialist-interface` escolhe e compõe a biblioteca visual pronta e
  aprofunda a auditoria de acessibilidade além do teclado básico validado aqui.
- `specsfy-specialist-tailwind-css` estiliza o componente sem assumir
  ownership de estado, effect ou concorrência.
- `specsfy-specialist-vite` configura bundler, ambientes e proxy para SPAs
  React.
- `specsfy-specialist-nextjs` para fronteira server/client, cache e roteamento
  no Next.js App Router.
- `specsfy-specialist-tanstack-start` para rotas, loaders e Server Functions
  no TanStack Start.
- `specsfy-specialist-react-router` para loaders, actions e modo framework do
  React Router.
- `specsfy-specialist-cloudflare-workers` para SPAs e apps React servidas
  junto com Workers via `@cloudflare/vite-plugin`.
- `specsfy-specialist-inertia` define as páginas Inertia em stacks que adotam
  esse protocolo (como Laravel, Rails ou Django); esta skill cuida do
  comportamento React dentro delas.
- `specsfy-specialist-laravel-go` e `specsfy-specialist-laravel-rust` definem
  as props e as rotas das páginas Inertia em Laravel for Go e Laravel for Rust.
- `specsfy-specialist-typescript` para tipar props, estado e union
  discriminada de forma exaustiva.
- `specsfy-specialist-testing` testa o comportamento visível com Testing
  Library, sem substituir a definição de estado e composição daqui.
- `specsfy-specialist-storybook` documenta cada componente em stories por
  variação e estado, com a aprovação registrada pelo Specsfy.
- `specsfy-specialist-mockup-data` gera com Faker e semente fixa as props
  falsas que os componentes recebem no mockup.
- `specsfy-specialist-rails` quando as páginas React forem servidas por Rails 8 com `inertia_rails` + `vite_rails` em `app/frontend/` ou por API Rails.
- `specsfy-specialist-go` para o servidor Go que expõe a API JSON e embute a SPA React de `web/dist/` com `embed.FS`.
- `specsfy-specialist-termfy` para a interface React em `web/pages/` e `web/components/` embutida no modo web (`serve`) de binários Termfy Go.
- `specsfy-specialist-rust` para o servidor `axum` que expõe a API JSON e serve a SPA React de `web/dist/` em produção.
- `specsfy-specialist-bun` para servir React via HTML imports do `Bun.serve` ou build estático Vite no runtime Bun.
- `specsfy-specialist-hono` para o cliente RPC tipado `hc<AppType>` consumido pela SPA React em `web/`.
- `specsfy-specialist-nestjs` para o backend NestJS que expõe a API REST e o contrato OpenAPI consumido pela SPA React.
- `specsfy-specialist-fastapi` para a API FastAPI que gera o schema OpenAPI consumido pela SPA React em `web/`.
- `specsfy-specialist-django` quando páginas React são servidas por Django via `inertia-django` + `django-vite` ou API DRF/Ninja.
- `specsfy-specialist-dotnet` para a API ASP.NET Core e entrega da SPA React com Vite em `wwwroot/`.
- `specsfy-specialist-spring-boot` para a API Spring Boot e entrega da SPA React compilada em `src/main/resources/static/`.

Leia [references/standards.md](references/standards.md) para modelagem de
estado, React 19, React Compiler, Actions, integração com cada modelo de
servidor, effects, context, testes e fontes oficiais.
