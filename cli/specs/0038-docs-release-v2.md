# 0038 Documentação, ebook e release da v2

Status: draft

## Goal

A v2 sai documentada para quem usa e para quem contribui, com pré-releases
na branch `v2` e a versão estável sincronizada com ebook, site e Hub.

## Behavior

- `docs/user/` ganha o percurso da v2: fases do projeto, etapa de MVP,
  mockup e sugestões, Storybook, painel web, folha de ponto, agentes e
  comparação. Cada skill nova tem a sua página.
- `docs/develop/` registra os contratos dos arquivos JSON, a API do
  `serve`, a arquitetura do servidor do mockup e o módulo `web/`.
- `cli/docs/` cobre cada command, tool, resource, setting, screen e exit
  code novos (`docs:check`), e o `opencli.json` é regenerado.
- O guia de migração diz, em uma página, que projeto da v1 não precisa
  fazer nada e como adotar o fluxo `mockup-first` num projeto existente.
- As pré-releases saem da branch `v2` como `v2.0.0-dev.N`, marcadas como
  pré-release no GitHub, sem anúncio no Discord e sem atualizar o site.
- A versão `2.0.0` sai pela skill `specsfy-release-cli` e por
  `scripts/release.mjs 2.0.0 --publish`, com CLI, skills, especialistas,
  ebook, docs, páginas de `/docs/specsfy/` no site e o Hub na mesma entrega.

## Design

- `VERSION` na branch `v2` usa `2.0.0-dev.N`; `make verify-version` e o
  `check-version-alignment.mjs` aceitam o sufixo de pré-release.
- O workflow `CLI Release` publica tag com sufixo como pré-release.
- O build do binário passa a depender do build de `web/` (`embed-web`), e o
  `validate` de `cli/` confere que o painel embutido está atualizado
  (`web:check`).
- `CLISPEC.md`: propósito, públicos, superfície e índice com as specs 0026 a
  0038; sai de `Out of scope` o que a v2 passou a fazer.

## Surface

- Scripts `embed:web`, `web:check`; ajuste no `validate`.
- Páginas novas em `docs/user/`, `docs/develop/` e `cli/docs/`.

## Tasks

- [x] Versão de pré-release aceita pelos validadores e pelo workflow.
- [x] `CLISPEC.md` e `cli/docs/` com a superfície da v2.
- [x] `docs/user/` e `docs/develop/` com o percurso e os contratos.
- [x] Guia de migração.
- [ ] Ebook regenerado e release estável sincronizada.

## Tests

- [x] `npm test`, `npm run validate:skills`, `make verify-version`.
- [x] `bun run validate` em `cli/` e os testes de `web/`.
- [ ] Ensaio completo num projeto novo: MVP, specs, mockup, sugestão,
  aprovação, back-end e comparação.

## Notes

- 2026-12-06: mesmo padrão de pré-release do SetupVibe 2 na branch `v2`.
- 2026-12-06: decisão do Luiz para o beta: enquanto a v2 estiver em
  pré-release, o binário dela se instala com o nome `specsfy2`, ao lado do
  `specsfy` da v1, que não é sobrescrito. O nome volta a ser `specsfy` na
  versão estável. Os arquivos de MCP de projeto em teste do beta chamam
  `specsfy2 mcp`.
