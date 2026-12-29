# Contribuindo com o Specsfy

Este guia serve para quem altera o monorepo. Para instalar e usar o Specsfy em
um projeto, comece pelo [README](README.md).

Este repositório é o framework Specsfy: a metodologia, os especialistas, os
agentes Hermes e a documentação, em um único monorepo. As skills base ficam em
[`skills/`](skills/) e os guias em [`docs/`](docs/). O binário `specsfy`
(CLI, TUI, MCP e painel web) vive em
[`promovaweb/specsfy-cli`](https://github.com/promovaweb/specsfy-cli), com
guia de contribuição, validação e release próprios: mudanças no binário vão
para lá.

## Antes de começar

- Converse no [Discord](https://promovaweb.com/discord) antes de um trabalho
  grande. Alinhe o escopo com quem mantém o projeto.
- Abra uma [issue](https://github.com/promovaweb/specsfy/issues) para cada
  mudança. Descreva o comportamento atual, o esperado e como reproduzir.
- Leia o [`AGENTS.md`](AGENTS.md) da raiz e o do módulo afetado. Essas
  instruções prevalecem sobre este guia em fluxo e validação.

## Ambiente

Requisitos:

- Node.js 22.20 ou superior, com npm.
- Git.
- PHP 8.4 e Composer para a aplicação em [`example/`](example/).
- `xmllint`, `pdftohtml` e `unzip` para conferir o ebook.
- `shellcheck` para os testes dos especialistas de entrega.

Clone e prepare a raiz:

```bash
git clone https://github.com/promovaweb/specsfy.git
cd specsfy
npm ci --ignore-scripts
```

Para mexer no binário junto, clone o
[`specsfy-cli`](https://github.com/promovaweb/specsfy-cli) ao lado deste
repositório (`../specsfy-cli`). Ele lê o framework da pasta irmã `../specsfy`,
e os scripts daqui leem o CLI pela variável `SPECSFY_CLI_DIR`, com o mesmo
padrão.

Prepare o ebook quando for alterar a documentação do usuário:

```bash
npm --prefix .ebook ci --ignore-scripts
```

A aplicação de validação usa banco separado, descrito em
[`example/README.md`](example/README.md). Os testes de deploy abrem um terminal
de teste com `script` e não acessam servidores nem executam Ansible.

## Organização do código

| Caminho | Responsabilidade |
| --- | --- |
| `./` | integração, automação e testes transversais |
| [`brand/`](brand/) | identidade visual e verbal |
| [`skills/`](skills/) | metodologia executável e skills base |
| [`specialists/`](specialists/) | skills técnicas opcionais |
| [`hermes/`](hermes/) | agentes Hermes opcionais do projeto |
| [`docs/user/`](docs/user/) | documentação para usuários finais |
| [`docs/develop/`](docs/develop/) | metodologia e contexto técnico |
| [`specsfy/`](specsfy/) | visão geral pública detalhada |
| [`example/`](example/) | aplicação interna de validação |
| [`tests/`](tests/) | contratos integrados do monorepo |

Todos os caminhos compartilham a mesma raiz Git, o mesmo histórico, as mesmas
issues, tags e releases. Não crie `.gitmodules`, raízes Git internas ou
`.gitignore` dentro de módulos. A raiz oficial não cria `specs/` nem instala
skills de consumidor.

O mapa completo de responsabilidades está em
[`docs/develop/modules.md`](docs/develop/modules.md).

## Fluxo de trabalho

1. Localize o módulo responsável pela mudança.
2. Carregue o contexto mínimo por
   [`docs/develop/context/README.md`](docs/develop/context/README.md). Leia
   arquitetura, dados ou engenharia apenas quando a mudança alcançar esses
   assuntos.
3. Descreva o cenário BDD para uma mudança de comportamento.
4. Derive o teste TDD e execute antes da implementação. Confirme um RED causado
   pelo comportamento ausente. Falha de import, ambiente ou fixture não conta
   como RED.
5. Faça a menor alteração coerente no módulo responsável. Se o contrato
   atravessar módulos, altere todos no mesmo commit ou pull request.
6. Obtenha GREEN, refatore e repita. Em mudança de interface, revise bordas,
   espaçamento, margens, padding e tipografia nos estados e viewports
   aplicáveis.
7. Atualize a documentação aplicável na mesma entrega.
8. Rode a regressão da raiz e revise o diff integrado.

Exemplos de mudança transversal:

- novo campo de spec: template, validador, skills consumidoras e documentação.
- novo comando do binário: implementação e testes no `specsfy-cli`, e página
  do guia do usuário aqui.
- nova regra de skill: `SKILL.md`, teste focal, metadata e referência.

## Regras do código

- Diretórios e slugs usam kebab-case.
- Os identificadores do método usam `US`, `FR`, `NFR`, `AC`, `DEC` e `T`.
- Scripts retornam código diferente de zero para contrato inválido.
- Mensagens de erro identificam o caminho, a regra violada e a correção
  possível.
- Nenhum validador corrige um requisito material em silêncio.
- Não grave segredos, dados de produção ou conteúdo interno no repositório.
- Use links relativos entre módulos. Links públicos apontam para
  `https://github.com/promovaweb/specsfy`.
- Não copie fonte normativa para facilitar a navegação. Publique um link.

### Stacks

O Specsfy não supõe uma stack. Texto de skill que cita um caminho ou comando
do Laravel traz a alternativa de `stack.paths` ou `stack.commands`, e a regra
de banco de uma stack nova entra em
`skills/specsfy-setup/scripts/database_stacks.mjs` com teste em
`skills/tests/stack-agnostic.test.mjs`. A proteção nunca afrouxa: na dúvida,
o gate devolve `PENDING`.

## Validar

Na raiz:

```bash
npm ci --ignore-scripts
npm test
npm run validate:skills
npm run signals:check
npm run example:sync:check
npm run cli:assets:check
make verify-version
git diff --check
```

`npm test` executa os contratos da raiz, das skills e dos especialistas.
Após alterar `specialists/catalog.json`, rode `npm run signals` para regenerar
as sete tabelas de sinais e `npm run signals:check` para conferir a paridade.

| Comando | Escopo |
| --- | --- |
| `npm run test:integration` | contratos da raiz |
| `npm run test:skills` | metodologia e validadores |
| `npm run test:specialists` | catálogo e utilitários opcionais |
| `npm run test:example` | documentação e cenários Pest do exemplo |
| `npm run validate:skills` | frontmatter e placeholders das skills |
| `npm run example:sync` | leva as skills locais ao `example/` (`:check` só compara) |
| `npm run cli:assets` | copia os prints da TUI do `specsfy-cli` para o guia (`:check` só compara) |
| `make verify-version` | `VERSION` e todas as projeções publicáveis |
| `make verify-ebook` | PDF, EPUB e manifesto da edição |
| `make brand-guide` | manual de marca em PDF |

O validador de skills aceita diretórios e `--json`. Ele retorna `0` quando tudo
passa, `1` para falha de contrato e `2` para argumentos ou diretórios inválidos:

```bash
node scripts/validate-skills.mjs skills/specsfy-setup
node scripts/validate-skills.mjs specialists/specsfy-specialist-delivery
node scripts/validate-skills.mjs skills/specsfy-setup --json
```

Depois de alterar `skills/` ou `specialists/`, rode `npm run example:sync`
para levar as skills ao `example/`; o `example:sync:check` falha até lá. O
binário embute as skills na sua própria build, no `specsfy-cli`. Os prints da
TUI usados no guia vêm do `specsfy-cli` por `npm run cli:assets`; o fluxo
está em [`docs/develop/showcase.md`](docs/develop/showcase.md).

Na aplicação de validação:

```bash
cd example
composer install --no-interaction --prefer-dist
npm ci --ignore-scripts
npm run build
composer ci:check
node --test tests/*.test.mjs
```

## Documentação

- Mudança de uso atualiza [`docs/user/`](docs/user/).
- Mudança de arquitetura, metodologia ou convenção atualiza
  [`docs/develop/`](docs/develop/).
- Mudança que afeta uso e implementação atualiza os dois percursos.
- Detalhes internos de `example/` permanecem em
  [`example/README.md`](example/README.md).
- A visão pública detalhada fica em [`specsfy/README.md`](specsfy/README.md).
- A instalação canônica é [`docs/user/installation.md`](docs/user/installation.md).

Depois de alterar `docs/user/`, reconstrua os formatos portáteis:

```bash
make ebook
make verify-ebook
```

Depois de alterar `brand/`, reconstrua o manual:

```bash
make brand-guide
```

Não copie listas extensas de manifests, rotas ou schemas para a documentação.
Descreva a responsabilidade e aponte para a fonte executável.

## Commits e pull requests

Use o formato `tipo(escopo): resumo no imperativo`, por exemplo
`fix(skills): corrige leitura do catálogo`. Tipos comuns: `feat`, `fix`, `docs`,
`test`, `refactor` e `chore`. Um commit trata de um tema.

Um pull request deve trazer:

- a descrição do comportamento alterado;
- a issue relacionada;
- os comandos de validação executados e o resultado;
- a documentação atualizada no mesmo diff;
- capturas da TUI quando a mudança for visual.

O CI executa o workflow `Specsfy`. Confira o resultado antes de pedir
revisão.

## Releases

`VERSION` na raiz é a fonte única da versão do framework. As skills, os
especialistas, os agentes Hermes, o guia, o ebook, a tag e a GitHub Release
usam o mesmo SemVer. O binário tem versão e release próprios no
[`specsfy-cli`](https://github.com/promovaweb/specsfy-cli).

1. Registre a mudança na seção `[Unreleased]` do
   [`CHANGELOG.md`](CHANGELOG.md), no formato Keep a Changelog.
2. Prepare a versão:

   ```bash
   node scripts/release.mjs X.Y.Z
   ```

   O script grava `VERSION`, sincroniza o `example/` e os sinais dos
   especialistas, confere os prints do CLI (quando `SPECSFY_CLI_DIR` existe),
   reconstrói o ebook e roda `make verify-version`, os testes e os validadores.
3. Revise o diff e troque `[Unreleased]` por `## [X.Y.Z] - AAAA-MM-DD`.
4. Publique:

   ```bash
   node scripts/release.mjs X.Y.Z --publish
   ```

   O script cria o commit `chore(release): vX.Y.Z`, a tag e a GitHub Release
   com as notas da seção do changelog e o PDF e o EPUB do ebook. Uma versão com
   sufixo, como `2.0.0-dev.1`, sai como pré-release de qualquer branch; uma
   versão estável sai só da `main`.

Dentro do Hub da Promovaweb, o `--publish` segue para as páginas de
`/docs/specsfy/` do site, com o ebook e as imagens no R2, e para o gitlink e a
release do Hub (`--no-site` e `--no-hub` pulam essas etapas). Uma tag
publicada não é movida. Correções recebem uma nova versão. Publicar uma versão
é uma operação de quem mantém o projeto.

## Licença

O projeto é distribuído sob a [GNU AGPL 3.0](LICENSE). Contribuições entram
sob a mesma licença do projeto, registrada no arquivo [`LICENSE`](LICENSE).
