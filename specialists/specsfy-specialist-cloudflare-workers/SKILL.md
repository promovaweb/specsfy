---
name: specsfy-specialist-cloudflare-workers
description: "Implementar, revisar e testar aplicações full-stack e APIs em Cloudflare Workers com React, @cloudflare/vite-plugin, bindings (D1, KV, R2, Queues, Durable Objects, Workflows), assets, SPA, limites de CPU e memória, segredos, ambientes, observabilidade e Vitest com @cloudflare/vitest-plugin. Use o CLI cf em projetos novos ou com cloudflare.config.ts e wrangler em projetos com wrangler.*. Não use para DNS, cache de zona, WAF, Access ou Tunnel: use specsfy-specialist-cloudflare. Nunca execute deploy sem pedido explícito da pessoa."
---

# Cloudflare Workers

## Quando usar

| Situação | Abra |
| --- | --- |
| Aplicação full-stack em Workers, `@cloudflare/vite-plugin`, bindings (D1, KV, R2, Queues, Durable Objects, Workflows), assets, SPA, limites de runtime, segredos e observabilidade | [Padrões de Cloudflare Workers](references/standards.md) |
| Comandos de terminal com `cf` (`cloudflare.config.ts`) ou `wrangler` (`wrangler.*`), autenticação, versões, segredos, D1 migrations e tail | [CLI cf e compatibilidade com wrangler](references/cf-cli.md) |
| Escolha ou configuração de framework sobre Workers (Next.js com vinext ou OpenNext, TanStack Start, React Router, Hono, Rust, Python ou Containers para Go e Rails) | [Frameworks em Cloudflare Workers](references/frameworks.md) |
| Entrega de React com Vite, contrato de tipos entre Worker e tela, autenticação, sessão, CORS no dev, mockup e Storybook | [React em Cloudflare Workers](references/react.md) |
| Suíte de testes com `@cloudflare/vitest-plugin` (ou `@cloudflare/vitest-pool-workers` em legados), relatório JUnit XML, banco D1 isolado e ciclo RED/GREEN | [Testes em Cloudflare Workers](references/testing.md) |

Não use para:

- Registro DNS, proxy laranja, SSL/TLS, cache de zona, bucket R2 fora da aplicação, WAF, rate limiting, Access ou Tunnel. Use `specsfy-specialist-cloudflare`.
- Lógica de componentes, hooks e estado React independentes do runtime. Use `specsfy-specialist-react`.
- Configuração pura de bundler Vite fora do runtime Workers. Use `specsfy-specialist-vite`.
- Modelagem de schema SQL e migrations com Drizzle. Use `specsfy-specialist-drizzle` e conecte o cliente ao binding D1 aqui.
- Regras internas de roteamento e servidor do Next.js, TanStack Start ou React Router. Use `specsfy-specialist-nextjs`, `specsfy-specialist-tanstack-start` ou `specsfy-specialist-react-router`, e volte aqui para o runtime, bindings e deploy em Workers.

Combine com `specsfy-specialist-typescript` para gerar e validar `Env` tipado, com `specsfy-specialist-application-security` para autorização e segredos de aplicação, e com `specsfy-specialist-observability` para SLOs e alertas sobre logs estruturados.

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
   tocar banco ou telas, `.specsfy/DATABASE.md` e `INTERFACE.md`.
2. Siga o modo indicado na spec ou na tarefa, no formato
   `Especialista: specsfy-specialist-cloudflare-workers`. O especialista tem um
   modo único.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre na seção 8 o
   CLI adotado (`cf` com `cloudflare.config.ts` ou `wrangler` com
   `wrangler.*`), a data de compatibilidade (`compatibilityDate` ou
   `compatibility_date`), os bindings por ambiente (D1, KV, R2, Queues,
   Durable Objects, Workflows), a estratégia de assets/SPA e os limites de
   CPU e memória observados.

## Fluxo

1. Leia [references/standards.md](references/standards.md) e inspecione o
   manifesto do projeto (`package.json`, lockfile, `cloudflare.config.ts` ou
   `wrangler.jsonc`/`wrangler.toml`) para confirmar CLI, versões instaladas,
   data e flags de compatibilidade (`compatibilityDate`/`compatibilityFlags`
   no `cloudflare.config.ts`; `compatibility_date`/`compatibility_flags` no
   `wrangler.*`) e bindings declarados.
2. Escolha a ferramenta de terminal conforme [references/cf-cli.md](references/cf-cli.md):
   use `cf` em projetos novos ou com `cloudflare.config.ts`; mantenha
   `wrangler` em projetos existentes com `wrangler.*` até haver migração
   aprovada com `cf migrate`.
3. Defina o modelo de aplicação consultando [references/frameworks.md](references/frameworks.md)
   e [references/react.md](references/react.md): para full-stack React padrão,
   combine `@cloudflare/vite-plugin` com Worker API e assets estáticos (SPA
   ou SSR do framework escolhido).
4. Modele os bindings necessários pelo padrão de acesso: D1 para SQL
   relacional com migrations versionadas, KV para leitura rápida eventual, R2
   para objetos grandes, Queues para trabalho assíncrono, Durable Objects para
   estado fortemente consistente por chave e Workflows para orquestração longa
   com passos duráveis.
5. Escreva primeiro o teste em vermelho com `@cloudflare/vitest-plugin` (ou
   `@cloudflare/vitest-pool-workers` em projetos legados) seguindo
   [references/testing.md](references/testing.md), exercitando bindings locais
   em Miniflare e falhas de autorização ou entrada inválida.
6. Implemente o handler do Worker, as migrations D1 (quando aplicável) e o
   contrato tipado consumido pela interface React, respeitando os limites de
   CPU e 128 MB de memória por isolate.
7. Valide localmente com `cf build`, `cf deploy --dry-run` (ou equivalente
   `wrangler`) e a suíte Vitest com relatório JUnit XML. **Nunca execute
   `cf deploy` ou `wrangler deploy` sem pedido explícito da pessoa.**

## Padrões

- Usar `cf` em projetos novos e em projetos com `cloudflare.config.ts`;
  manter `wrangler` em projetos que ainda usam `wrangler.jsonc` ou
  `wrangler.toml`, migrando explicitamente com `cf migrate` quando aprovado.
- Fixar `compatibilityDate` (em `cloudflare.config.ts`) ou
  `compatibility_date` (em `wrangler.*`) explicitamente e só avançar a data
  depois de rodar a suíte completa de testes.
- Declarar todos os bindings tipados na configuração (`env` com `bindings.*`
  em `cloudflare.config.ts`, gerando tipos com `cf workers types`; ou blocos
  de bindings em `wrangler.*`, gerando tipos com `wrangler types`) e separar
  recursos por ambiente (local, staging e produção).
- Separar variáveis não sensíveis (`bindings.text()`/`bindings.json()` em
  `cloudflare.config.ts` ou `vars` em `wrangler.*`) de segredos
  (`bindings.secret()` + `cf workers secrets update`, `.dev.vars` fora do
  Git ou `--secrets-file` fora do repositório). Segredo nunca entra em
  arquivo versionado nem em variável `VITE_*`.
- Configurar `assets` explicitamente em aplicações com React: usar
  `notFoundHandling: "single-page-application"` e `runWorkerFirst: ["/api/*"]`
  em `cloudflare.config.ts` (ou `not_found_handling` e `run_worker_first` em
  `wrangler.*`) para que rotas de API passem antes dos arquivos estáticos.
- Aplicar migrations D1 de forma versionada: em `cf`,
  `cf d1 migrations apply <database-id> --local` exige o **ID do banco D1**
  (UUID), não o nome nem o binding; em `wrangler`,
  `wrangler d1 migrations apply <nome-ou-binding> --local`. No `cf`,
  `--local` vem desligado e o comando sem ele vai para o banco publicado:
  escreva sempre `--local`. Manter
  compatibilidade retroativa durante rollouts de código.
- Mover trabalho pesado de CPU, chamadas em lote ou fluxos multi-etapa para
  Queues, Workflows ou Durable Objects em vez de estourar o limite de CPU da
  requisição HTTP.
- Processar uploads e respostas grandes via Web Streams (`ReadableStream`),
  nunca carregando o corpo inteiro em memória dentro do isolate de 128 MB.
- Ativar `observability: { enabled: true }` para logs estruturados e usar
  `cf observability tail` com filtros apenas para inspeção pontual em tempo
  real.
- Tratar publicação em Cloudflare como ação destrutiva que exige autorização
  explícita da pessoa: agentes validam com `cf build` e
  `cf deploy --dry-run` e nunca executam `cf deploy` por iniciativa própria.
  (regra da casa)

## Antipadrões

- Rodar `cf deploy` ou `wrangler deploy` automaticamente ao fim de uma tarefa:
  publica código e pode afetar tráfego real sem aprovação da pessoa.
- Misturar chaves snake_case do `wrangler.jsonc` (`compatibility_date`,
  `d1_databases`, `not_found_handling`, `run_worker_first`) dentro de
  `cloudflare.config.ts`, ou passar nome/binding em vez do ID do banco em
  `cf d1 migrations list|apply`.
- Guardar chaves de API ou tokens de sessão em `bindings.text()`, `vars` ou
  em `VITE_*`: o valor vaza no painel, no Git ou no bundle JavaScript enviado
  ao navegador.
- Usar KV como banco transacional ou fila de escrita concorrente: a
  consistência eventual pode servir valores antigos após escrita e perder
  atualizações simultâneas.
- Fazer escrita concorrente intensa em um único banco D1 sem avaliar fila ou
  particionamento: D1 serializa escritas por banco e cria gargalo de latência.
- Omitir `runWorkerFirst` (`run_worker_first` no `wrangler.*`) em SPA com API
  no mesmo Worker quando há conflito de caminho ou fallback: requisições
  `/api/*` podem receber `index.html` com status 200 em vez de JSON 404/401.
- Carregar arquivos grandes do R2 com `await object.arrayBuffer()` antes de
  responder: esgota rapidamente os 128 MB do isolate e gera erro 1101.
- Testar Worker apenas com mocks manuais de `fetch` em Node puro: esconde
  incompatibilidades de runtime Workers, flags de compatibilidade, bindings
  D1 e headers reais.

## Validação

- `vitest run` usando `@cloudflare/vitest-plugin` (ou
  `@cloudflare/vitest-pool-workers` em legados) com saída zero e relatório
  legível por máquina (`--reporter=junit`), cobrindo caminho feliz, entrada
  inválida, erro de autorização e leitura/escrita em binding local.
- `cf build` e `cf deploy --dry-run` (ou `wrangler deploy --dry-run` em
  projetos `wrangler.*`) com saída zero, provando que o bundle e os bindings
  compilam sem publicar nada na conta.
- Em projetos com D1, `cf d1 migrations apply <database-id> --local` (usando
  o ID real do banco) ou `wrangler d1 migrations apply <db> --local` aplicado
  com sucesso antes da suíte de testes e verificado contra o schema atual.
- Conferência de typecheck (`cf workers types && tsc --noEmit` ou
  `wrangler types && tsc --noEmit`) sem erros no Worker e na camada React.
- Conferência de que nenhum segredo entrou em `cloudflare.config.ts`,
  `wrangler.*` ou código versionado.
- Não declarar a aplicação pronta para produção, dentro dos limites de CPU ou
  com bindings válidos sem essas comprovações executadas.

## Skills relacionadas

- `specsfy-specialist-cloudflare` para DNS, proxy laranja, SSL/TLS, cache de
  zona, R2 fora da aplicação, WAF, rate limiting, Access e Tunnel.
- `specsfy-specialist-vite` para configuração de build, ambientes e proxy do
  Vite em SPAs React.
- `specsfy-specialist-react` para componentes, hooks, estado e acessibilidade
  da interface React servida pelo Worker.
- `specsfy-specialist-drizzle` para schema TypeScript, queries tipadas e
  migrations sobre Cloudflare D1.
- `specsfy-specialist-nextjs` para aplicações Next.js publicadas em Workers
  via `vinext` ou OpenNext.
- `specsfy-specialist-tanstack-start` para aplicações TanStack Start com
  deploy em Cloudflare Workers.
- `specsfy-specialist-react-router` para aplicações React Router em modo
  framework com deploy em Cloudflare Workers.
- `specsfy-specialist-typescript` para tipagem estrita de `Env`, contratos de
  API e bindings.
- `specsfy-specialist-application-security` para autenticação, autorização
  por objeto e proteção de segredos na aplicação.
- `specsfy-specialist-observability` para SLOs, logs estruturados e alertas
  sobre eventos do Worker.
- `specsfy-specialist-testing` para estratégia geral de testes e jornadas E2E
  no navegador com Playwright.

Leia [references/standards.md](references/standards.md) para arquitetura,
bindings, limites e fontes oficiais, [references/cf-cli.md](references/cf-cli.md)
para comandos `cf` e `wrangler`,
[references/frameworks.md](references/frameworks.md) para frameworks suportados
em Workers, [references/react.md](references/react.md) para integração com
React, mockup e Storybook e [references/testing.md](references/testing.md) para
testes com Vitest e Miniflare. Veja o exemplo completo em `examples/`.
