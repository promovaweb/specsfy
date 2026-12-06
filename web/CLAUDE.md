# Módulo `web/`: painel do Specsfy

Este módulo guarda o painel web do Specsfy (spec 0031), servido pelo
`specsfy serve` e, no desenvolvimento, por um servidor mock no próprio Vite.
Ele segue as regras do `AGENTS.md` da raiz do monorepo; aqui ficam só as
regras próprias do módulo.

## Stack e comandos

- Bun é o gerenciador de pacotes. Rode tudo dentro de `web/`.
- Vite, React 19, TypeScript estrito, Tailwind 4, componentes no padrão
  shadcn (Radix), `motion`, Recharts, `react-router`, `react-markdown` com
  `remark-gfm`, CodeMirror e TanStack Query.

| Comando | O que faz |
| --- | --- |
| `bun install` | instala as dependências |
| `bun run dev:mock` | painel com o servidor mock (API, eventos e páginas falsas) |
| `bun run dev` | painel apontando para `SPECSFY_API` (padrão `http://localhost:4310`) |
| `bunx tsc --noEmit` | confere os tipos |
| `bun run test` | testes de componentes e do mock (Vitest e Testing Library) |
| `bun run build` | gera `web/dist` |
| `bun run captures` | capturas Playwright em `web/.captures/` com o `dev:mock` no ar |
| `bun run check:overflow` | aponta tela com rolagem horizontal em 390 e 820 px, com o `dev:mock` no ar |

`SPECSFY_MOCK_TICK_MS` controla o intervalo dos eventos do mock (padrão
6000; `0` desliga).

## Estrutura

- `src/api/contract.ts`: tipos de todas as rotas e eventos da API (spec 0030
  e acréscimos das specs 0039, 0040 e 0041). TypeScript puro, sem React nem
  DOM, com comentários em inglês: é a fonte do servidor do CLI.
- `src/api/client.ts`: cliente tipado com base `/api/v1` e as chaves das
  queries. `src/api/events.tsx`: EventSource que invalida as queries pelo
  mapa `EVENT_INVALIDATES` do contrato.
- `src/api/mock/`: servidor mock (dados, rotas, eventos, páginas falsas do
  mockup, da aplicação e do Storybook) e o plugin do Vite. Os testes usam o
  mesmo servidor por `installMockFetch`.
- `src/components/`: base de interface (`ui/`), shell, estados, status,
  Markdown com comentários e linhas de tarefa.
- `src/screens/`: uma tela por rota.

## Regras

- Toda rota ou evento novo entra primeiro em `contract.ts`, depois no mock e
  no cliente, com teste do mock.
- Nenhuma chamada externa: nada de fonte, script ou imagem de CDN. Fontes
  ficam em `public/fonts/`.
- Interface em Português do Brasil; código, nomes e comentários em inglês.
- Cores só pelos tokens de `src/styles/index.css`, nos temas claro e escuro.
- Todo movimento tem versão parada em `prefers-reduced-motion`.
- Toda tela tem estado de carregamento, vazio e erro.
- Status de tarefa sempre com símbolo, cor e palavra, e a flag ao lado.
- O trecho Pela frente da linha do tempo nunca mostra data inventada.
- `node_modules/`, `dist/` e `.captures/` ficam fora do Git pelas regras do
  `.gitignore` da raiz.
