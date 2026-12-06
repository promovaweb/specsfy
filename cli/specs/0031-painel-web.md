# 0031 Painel web em React

Status: draft

## Goal

Um painel web rico para acompanhar 100% do projeto: specs e tarefas ao vivo,
backlog, Markdown renderizado e editável, folha de ponto com gráficos,
agentes, mockup, Storybook e servidores. A TUI segue como versão simples do
mesmo conteúdo.

## Behavior

Telas, na ordem do menu:

| Tela | Conteúdo |
| --- | --- |
| Visão geral | fase do projeto com o que falta para a próxima, progresso por estado, tarefa em desenvolvimento agora com relógio correndo, tempo de hoje e da semana, sugestões abertas, servidores |
| Specs | quadro por estado e lista; filtro por estado, milestone e status de tarefa |
| Spec | Markdown renderizado, tarefas com status, flag, agente e tempo, checklist de cada tarefa, gates, revisões em linha do tempo, entradas de tempo |
| Backlog | backlog e inbox com prévia e captura |
| Milestones | milestones com progresso |
| Arquivos | árvore dos Markdown e JSON editáveis, visualização renderizada e editor com prévia ao lado |
| Folha de ponto | totais, gráfico de barras por dia empilhado por agente, mapa de calor da semana, tabela por tarefa, lacunas com a sugestão e os botões aceitar e ajustar |
| Agentes | papéis com agente, modelo e esforço, editáveis, e as exceções por spec e tarefa |
| Mockup | frame do mockup com seletor de resolução, lista de sugestões e comparação com a aplicação (specs 0033 e 0035) |
| Storybook | frame do Storybook e a lista de componentes com story e aprovação (spec 0034) |
| Servidores | cada servidor com porta, estado, endereço, iniciar e parar |

- Tudo que muda no disco aparece sem recarregar: status de tarefa, flag,
  relógio da entrada aberta, arquivo editado por um agente.
- O editor de Markdown avisa quando o arquivo mudou no disco durante a
  edição e mostra as duas versões.
- Status de tarefa com símbolo, cor e palavra: aberta, em desenvolvimento,
  fechada, com erro. A flag aparece como texto ao lado da tarefa.
- Tema claro e escuro, pelo sistema e por botão. Movimento em entrada de
  tela, troca de status e gráficos, com versão parada em
  `prefers-reduced-motion`.
- Estado vazio de cada tela diz o próximo passo e o comando ou a skill que
  o resolve.
- Leitura confortável do celular ao desktop largo.

## Design

- Módulo novo `web/` na raiz do monorepo, fora de `cli/`: Vite, React,
  TypeScript, Tailwind, shadcn como base, ReUI e Kokonut UI onde couberem,
  `motion` para animação, gráficos com Recharts.
- Dados por um cliente tipado em `web/src/api/`, com os tipos de
  `cli/src/server/contract.ts` copiados por script (`web/scripts/sync-contract.ts`)
  e conferidos em teste. Eventos por `EventSource` em um provedor único que
  invalida as consultas afetadas.
- `web/src/api/mock/` traz um servidor de dados de exemplo para desenvolver
  o painel sem o binário (`bun run dev:mock`).
- Markdown renderizado com `react-markdown` e `remark-gfm`; editor com
  CodeMirror.
- O build (`web/dist`) é embutido no binário pela spec 0030. O painel não
  faz chamada a nenhum serviço externo e não carrega fonte ou script de
  CDN.
- Rotas no cliente com `react-router`; o servidor devolve `index.html` em
  rota desconhecida fora de `/api`.

## Surface

- Módulo `web/` com `package.json`, `AGENTS.md` e `CLAUDE.md` próprios.
- Entrada `web/` na tabela de módulos do `AGENTS.md` da raiz.
- Scripts da raiz: `web:dev`, `web:build`, `web:test`.

## Tasks

- [x] Estrutura do módulo, tema, layout com menu e cliente da API com
  eventos.
- [x] Visão geral, Specs e Spec.
- [x] Backlog, Milestones e Arquivos com editor.
- [x] Folha de ponto com gráficos e lacunas.
- [x] Agentes e Servidores.
- [x] Mockup e Storybook (frames, sugestões, comparação, aprovações).

## Tests

- [x] Testes de componente das telas com os dados de exemplo.
- [x] Teste de que os tipos do contrato copiados batem com a fonte.
- [x] Captura das telas em 390, 820, 1366 e 1920 de largura, claro e escuro.

## Notes

- 2026-12-06: o Luiz pediu interface muito bonita, em tempo real, com o que
  a TUI mostra e mais.
