# Release do framework Specsfy

## Classificação

| Campo | Valor |
| --- | --- |
| Natureza | normativo |
| Escopo | publicação de versões do framework (skills, especialistas, agentes Hermes, guia e ebook) |
| Autoridade | ordem e identidade das notas |

## Papel

Preservar a versão e a origem das notas entre `VERSION`, commit, tag e GitHub
Release do framework. Quando a publicação roda no Hub, sincronizar também o
website e os gitlinks do Hub, que têm versões próprias. O binário `specsfy`
tem release própria no
[`promovaweb/specsfy-cli`](https://github.com/promovaweb/specsfy-cli), com os
executáveis, o `SHA256SUMS` e o pacote npm `@promovaweb/specsfy`.

## Como usar

Leia antes de publicar ou retomar uma versão do framework.

## Gatilho

O fluxo começa após autorização explícita para lançar `X.Y.Z`. Uma versão
estável sai da `main`, limpa, sincronizada e sem a tag ou release alvo. Uma
pré-release (`X.Y.Z-dev.N`) sai da branch atual.

## Sequência

```text
notas em [Unreleased]
       │
       ▼
release.mjs X.Y.Z ──grava──► VERSION
       ├──sincroniza─► example/ + sinais dos especialistas
       ├──confere────► prints do CLI (com SPECSFY_CLI_DIR)
       ├──reconstrói─► ebook (PDF e EPUB da edição)
       └──valida─────► verify-version + testes + validadores
       │
       ▼  (## [X.Y.Z] escrito no CHANGELOG.md)
release.mjs X.Y.Z --publish
       ├──► commit chore(release) ─► tag vX.Y.Z ─► push
       └──► GitHub Release: notas da seção + PDF + EPUB
                                  │
                                  ▼ (no Hub, versão estável)
          sincronização e release do website ─► atualização e release do Hub
```

- [`scripts/release.mjs`](../../../../scripts/release.mjs) governa a
  sequência.
- `VERSION` é a única fonte da versão; o ebook repete o número em
  `ebook/build.json` e no nome dos arquivos, conferidos por
  `make verify-version`.
- A seção `## [X.Y.Z] - AAAA-MM-DD` do [`CHANGELOG.md`](../../../../CHANGELOG.md)
  origina o corpo da GitHub Release, sem regeneração.
- Na preparação, o build conserva em `ebook/` a edição de `VERSION` e a maior
  edição SemVer anterior. Cada edição tem PDF e EPUB.
- Após a GitHub Release, o script sincroniza a documentação em um worktree do
  website. Após `media:publicar`, executa `media:podar-ebook-specsfy` para
  aplicar a retenção nos downloads locais, no manifesto de mídia e no R2. O
  script registra o destino das páginas removidas, publica a release do
  website quando há mudanças versionadas e confere a documentação em produção.
- Em seguida, o script atualiza o gitlink do Specsfy no Hub e, quando houve
  publicação do site, o gitlink do website. Ele incrementa o patch do Hub e
  publica a release correspondente.

Uma retomada reutiliza o estado válido e não cria outra versão. Tags não são
movidas.

## Evidência

- [Script de release](../../../../scripts/release.mjs).
- [Conferência de versão](../../../../scripts/check-version-alignment.mjs) e
  `tests/version-alignment.test.mjs`.
- `tests/framework-release.test.mjs`.

## Atualize quando

Atualize este fluxo quando mudar origem das notas, versão, ordem de publicação
ou ownership de qualquer efeito.

## Não use para

- autorizar publicação.
- publicar o binário, que segue o fluxo do `specsfy-cli`.
- substituir testes e manifests.

## Fonte da verdade e precedência

As notas confirmadas governam o conteúdo. O `CHANGELOG.md` governa a seção
publicada. GitHub comprova tag e release. A publicação do website e os
gitlinks do Hub registram as versões que chegaram às etapas seguintes do
fluxo.
