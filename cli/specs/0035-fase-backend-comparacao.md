# 0035 Fase back-end e comparação com o mockup

Status: draft

## Goal

Com o mockup aprovado, começa a construção do servidor: as páginas passam a
ser servidas pela aplicação Laravel (PHP, Go ou Rust) com dados reais. A
pessoa vê o mockup e a aplicação lado a lado e confere se batem.

## Behavior

- `specsfy project phase backend` exige o mockup aprovado (spec 0033). A
  partir daí as specs liberam as tarefas de servidor: migrations, models,
  controllers, rotas, validação, filas, políticas e testes.
- A skill `specsfy-05-tasks` gera as tarefas de servidor a partir do
  contrato que o mockup já fixou: para cada rota de `mockup/routes.json`, as
  props que a página recebe viram o contrato da resposta do controller, e
  cada ação de formulário vira uma rota de escrita com validação.
- `specsfy backend contract <spec>` mostra esse contrato: rota, página,
  formato das props (deduzido dos dados falsos e dos tipos da página) e
  ações. O contrato alimenta os testes de servidor.
- `specsfy serve` passa a acompanhar a aplicação: usa a URL de
  `servers.app.url`, ou sobe o comando de `servers.app.command` (padrão por
  stack: `php artisan serve`, o comando do Laravel for Go ou do Laravel for
  Rust lido do especialista).
- A tela Mockup do painel ganha o modo Comparar: dois frames na mesma
  resolução e na mesma rota, mockup à esquerda e aplicação à direita, com
  rolagem sincronizada. A barra de sugestão funciona nos dois; a sugestão
  feita na aplicação grava `source: "app"`.
- `specsfy compare [--route <rota>]` confere sem navegador o que dá para
  conferir por dado: a página Inertia devolvida pela aplicação é a mesma do
  mockup e as props têm as mesmas chaves e tipos. Diferença de chave ou de
  tipo é listada por rota.
- O gate de entrega (`gate evidence --delivery`) passa a exigir, no fluxo
  `mockup-first`, a comparação sem diferença nas rotas da spec.
- O mockup continua servindo depois da entrega: é a referência visual e o
  lugar das próximas mudanças de interface.

## Design

- `src/domain/v2/contract.ts`: dedução do formato das props a partir do
  módulo de dados (executado com a semente) e comparação estrutural com a
  resposta da aplicação (`X-Inertia: true`).
- A comparação precisa de sessão na aplicação para rotas protegidas:
  `servers.app.login` aceita uma rota de login de desenvolvimento ou um
  cookie em `.specsfy/run/` (não versionado). Sem isso, rota protegida
  aparece como `skipped` com o motivo.
- O especialista de cada stack declara, em `references/specsfy-v2.md`, o
  comando do servidor, a pasta das páginas Inertia, o adaptador do Inertia e
  o comando de teste. O binário lê esses dados do catálogo
  (`specialists/catalog.json`, campo novo `v2`).
- O uso de cada framework fica no mínimo: rotas, controllers, validação,
  acesso a dados e o adaptador do Inertia. O restante é escolha do projeto.

## Surface

- Commands `backend contract`, `compare`.
- Tools MCP `backend_contract`, `compare_routes`.
- Campo `v2` no catálogo de especialistas.

## Tasks

- [ ] Liberação das tarefas de servidor pela fase.
- [ ] Contrato deduzido do mockup e uso na geração de tarefas.
- [ ] Servidor da aplicação no `serve`.
- [ ] `compare` por dado e modo Comparar no painel.
- [ ] Exigência no gate de entrega.

## Tests

- [ ] Contrato deduzido de um módulo de dados de exemplo.
- [ ] `compare` contra um servidor de teste que devolve props iguais, com
  chave faltando e com tipo trocado.
- [ ] Fase `backend` recusada sem a aprovação do mockup.

## Notes

- 2026-12-06: o Luiz pediu o back-end só depois do mockup aprovado e a
  comparação entre o mockup e a aplicação rodando pelo Laravel.
