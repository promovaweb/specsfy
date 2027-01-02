---
name: specsfy-specialist-typescript
description: Modelar e revisar TypeScript seguro com strictness, narrowing, generics, modules, declarations, validação runtime e APIs públicas. Use para tsconfig, tipos, erros de compilação, bibliotecas ou contratos TS/JS; use também para eliminar any/assertions injustificados numa área alterada; não use para lógica de framework (React, Next.js) nem confunda tipo estático com validação de dado externo — tipo não substitui parse em runtime.
---

# TypeScript

## Quando usar

- Acionar quando a tarefa envolve `tsconfig`, erro de compilação, modelagem
  de tipo, generics, módulos ou declarations de biblioteca.
- Acionar também para revisar uma API pública TS/JS antes de publicá-la, ou
  para decidir como validar um dado que entra de fora (rede, arquivo, env).
- Não acionar para a lógica de negócio ou de framework em si (React, hooks,
  rotas): combine com a skill do framework e use esta para o contrato de
  tipos que ele expõe.
- Combinar com a skill `specsfy-specialist-architecture` quando o tipo modela um
  contrato de API consumido por outro serviço.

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
   `.specsfy/RULES.md` e, quando a mudança publicar ou alterar pacote,
   `.specsfy/PACKAGES.md`.
2. Siga o modo indicado na spec ou na tarefa, no formato
   `Especialista: specsfy-specialist-typescript`. Sem indicação, confirme
   pelo "Quando usar" acima qual contrato de tipos está em jogo.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico ou os contratos da spec, registre
   o contrato público de tipos na seção 8 ou em
   `### 10. Interfaces e contratos` e cite o typecheck como verificação; ao
   publicar pacote, alinhe `.specsfy/PACKAGES.md`.

## Fluxo

1. Ler `tsconfig` (strict flags efetivas), `package.json#type`, bundler e
   runtime alvo, além da versão do TypeScript instalada antes de recomendar uma
   sintaxe ou opção específica. Registre a geração: TypeScript 6.0 e 7.0
   mudaram defaults e removeram flags (detalhe em
   [references/standards.md](references/standards.md)); o 7.0 é o compilador
   nativo, sem API pública, e ferramentas que embutem o compilador podem exigir
   o 6.0 em paralelo.
2. Identificar as fronteiras não confiáveis do código alterado (entrada de
   rede, arquivo, variável de ambiente, resposta de terceiro) e os tipos que
   formam a API pública do módulo.
3. Modelar os estados válidos com unions discriminadas e narrowing,
   eliminando por construção combinações de campos que nunca deveriam
   coexistir.
4. Deixar a inferência trabalhar internamente; anotar explicitamente apenas
   onde o contrato precisa ficar estável (assinatura pública, retorno de
   função exportada).
5. Eliminar `any`, `as` e `!` injustificados na área alterada: cada um deve
   ter uma razão documentada ou dar lugar a narrowing real.
6. Validar todo dado externo em runtime com um schema antes de tratá-lo como
   o tipo esperado; tipo estático não impede um payload malformado em
   produção.
7. Rodar typecheck sem emissão, testes, lint e build em todos os targets
   reais (Node, browser, edge) antes de considerar a mudança pronta.

## Padrões

- Confirmar as opções strict efetivas: em TypeScript 5.x elas precisam ser
  ativadas (`strict`, `strictNullChecks`, `noUncheckedIndexedAccess` quando
  viável); a partir do 6.0, `strict` já é `true` por default. Corrigir os
  erros revelados pelas flags, nunca silenciá-los com cast cosmético.
- Respeitar o `moduleResolution` da geração instalada. O TypeScript 6.0
  depreciou `node`, `node10`, `classic` e `baseUrl`. O 7.0 rejeita essas
  opções. Use `bundler` ou `nodenext` para `moduleResolution` e configure
  `paths` em relação ao `tsconfig.json` ao remover `baseUrl`.
- Lembrar que, a partir do 6.0, `module` default é `esnext`, `types` default é
  `[]`, `rootDir` default é `./` e `noUncheckedSideEffectImports` é `true`:
  projeto que depende de `@types` global precisa listar os pacotes.
- Preferir uma union discriminada (`{ status: "ok"; data: T } | { status: "error"; error: E }`)
  a combinações de booleanos/campos opcionais que permitem estado inválido
  (`{ loading: true; data: T; error: E }` simultâneos).
- Usar `unknown`, não `any`, para dado ainda não validado numa fronteira.
  Só tratá-lo como o tipo esperado depois de narrowing ou parse explícito.
- Manter generics mínimos: um parâmetro de tipo só se justifica quando expressa
  uma relação real entre dois ou mais valores (entrada e saída, chave e
  valor); generic sem essa relação é complexidade sem benefício.
- Preferir union de literais ou objeto `as const` a `enum` quando
  interoperabilidade com JS puro ou serialização simples importa: `enum`
  gera código em runtime e tem regras de comparação próprias.
- Separar imports `import type` de imports de valor. Respeitar a
  configuração ESM/CJS do projeto (`moduleResolution`, `type` no
  `package.json`) em vez de assumir a interoperabilidade de outro projeto.
- Testar o tipo público quando uma regressão de inferência seria
  observável para quem consome a biblioteca (ex.: com `tsd` ou um teste de
  compilação dedicado), não apenas o comportamento em runtime.

## Antipadrões

- `as SomeType` para silenciar um erro do compilador sem checar se o valor
  realmente tem essa forma: é uma promessa não verificada que quebra em
  runtime na primeira divergência.
- `!` (non-null assertion) em uma cadeia de acesso a propriedade só para
  "passar no build": esconde exatamente o caso `null`/`undefined` que o
  `strictNullChecks` foi ativado para pegar.
- Tipar a resposta de uma API externa direto do retorno de `fetch` sem
  validação: o tipo é uma afirmação do desenvolvedor, não uma garantia; um
  contrato mudou no backend e o app só descobre com um crash em produção.
- Generic decorativo (`function identity<T>(x: T): T`) usado como se desse
  segurança adicional sem expressar nenhuma relação real entre parâmetros.
- Duplicar um tipo já exportado por outro módulo com um nome ligeiramente
  diferente ("tipo gêmeo") em vez de importar e reexportar: os dois
  divergem silenciosamente na próxima mudança.

## Validação

- Rodar typecheck sem emissão (`tsc --noEmit` ou equivalente) e o build de
  todos os targets configurados (Node, browser, edge) antes de considerar a
  mudança pronta.
- Escrever teste runtime para cada validação de dado externo e para
  serialização/deserialização de tipos que atravessam uma fronteira (rede,
  storage).
- Quando o projeto publica uma biblioteca, checar as declarations geradas
  (`.d.ts`) e testar compatibilidade com pelo menos um consumidor real ou
  simulado.
- Buscar na área alterada por `@ts-ignore`, `@ts-expect-error` sem comentário
  explicativo, `as any`, cast duplo (`as unknown as T`) e tipos duplicados:
  cada ocorrência é uma dívida a justificar ou remover.
- Não declarar o código "type-safe" apenas porque compila; sem validação
  runtime nas fronteiras e sem os testes acima, a garantia é só estática.

## Skills relacionadas

- `specsfy-specialist-react` para a lógica de componente que consome os
  tipos modelados aqui (props, estado, union de eventos).
- `specsfy-specialist-nextjs` consome estes tipos para params de rota, Server
  Actions/endpoints e content collections; esta skill não decide roteamento ou
  fronteira server/client.
- `specsfy-specialist-tailwind-css` e `specsfy-specialist-ui-components` usam
  tipos desta skill para variantes (`cva`) e schemas de formulário fortemente
  tipados.
- `specsfy-specialist-architecture` quando o tipo espelha um contrato de
  API consumido por outro serviço: a fonte de verdade do contrato vive lá.
- `specsfy-specialist-code-review` para revisão ampla além de tipos, quando
  a mudança também afeta lógica de negócio ou arquitetura.
- `specsfy-specialist-mcp` usa estes tipos em `inputSchema` e
  `structuredContent`; o contrato do protocolo fica lá, o tipo do domínio
  continua aqui.
- `specsfy-specialist-cloudflare` quando o código tipado rodar em Worker ou
  Pages: tipo e configuração ficam aqui, runtime e binding lá.
- `specsfy-specialist-testing` usa o mesmo contrato de tipo ao escrever o
  teste que comprova o comportamento.
- `specsfy-specialist-inertia` usa estes tipos nas props das páginas e nas
  props compartilhadas.
- `specsfy-specialist-mockup-data` gera dados falsos que respeitam os mesmos
  tipos de `resources/js/types/`.
- `specsfy-specialist-go` para manter os contratos JSON da API Go alinhados aos tipos TypeScript da SPA em `web/`.
- `specsfy-specialist-termfy` para alinhar os contratos `/api/v1` e OpenAPI 3.1 do modo web Termfy aos tipos TypeScript em `web/`.
- `specsfy-specialist-rust` para alinhar DTOs `serde` da API Rust aos tipos TypeScript da SPA em `web/`.
- `specsfy-specialist-bun` para runtime Bun, `bunfig.toml`, `Bun.serve`, `bun:sqlite`, `Bun.sql` e `bun build --compile`.
- `specsfy-specialist-hono` para inferência de tipos de rotas encadeadas e cliente RPC `hc<AppType>`.
- `specsfy-specialist-cloudflare-workers` para tipagem de `Env`, bindings e handlers de Cloudflare Workers.
- `specsfy-specialist-tanstack-start` para rotas tipadas, `validateSearch` e `createServerFn` em TanStack Start.
- `specsfy-specialist-react-router` para tipos gerados (`+types`), `Route.LoaderArgs` e `Route.ActionArgs` em React Router.
- `specsfy-specialist-vite` para alinhar `tsconfig.json`, aliases e `ImportMetaEnv` em SPAs React.
- `specsfy-specialist-drizzle` para tipos inferidos de schema (`$inferSelect`, `$inferInsert`) e queries tipadas.
- `specsfy-specialist-nestjs` para decorators, DTOs, `tsconfig.json` com `emitDecoratorMetadata` e contratos OpenAPI no NestJS.
- `specsfy-specialist-fastapi` para gerar e consumir tipos TypeScript a partir do `/openapi.json` do FastAPI.
- `specsfy-specialist-dotnet` para alinhar tipos TypeScript da SPA ao OpenAPI gerado pelo ASP.NET Core.
- `specsfy-specialist-spring-boot` para gerar e consumir tipos TypeScript a partir do OpenAPI (`springdoc-openapi`).

Leia [references/standards.md](references/standards.md) para modelagem de
estado com tipos, configuração strict, módulos, bibliotecas e validação
runtime, com fontes oficiais.
