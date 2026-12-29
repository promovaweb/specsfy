# Stack de engenharia

## Classificação

| Campo | Valor |
| --- | --- |
| Natureza | normativo |
| Escopo | tecnologias estruturais |
| Autoridade | função, restrições e condições das escolhas tecnológicas |

## Papel

Explicar tecnologias estruturais, suas responsabilidades e as condições para
mudá-las sem duplicar versões mantidas por fontes executáveis.

## Como usar

Leia ao introduzir linguagem, runner, formato ou ferramenta transversal. Use
[packages.md](packages.md) para dependências e
[testing.md](testing.md) para comandos.

## Atualize quando

- uma tecnologia estrutural for adotada ou removida.
- a responsabilidade de uma ferramenta mudar.
- uma nova fonte executável de versão for criada.

## Não use para

- copiar uma árvore completa de dependências.
- fixar versão fora de manifest ou lockfile.
- transformar preferência pessoal em regra do projeto.

## Fonte da verdade e precedência

Este arquivo explica escolhas. Manifests, lockfiles, workflows e comandos são
fontes executáveis de versão e configuração. As automações da raiz usam
Node.js, com dependências em `package.json` e `package-lock.json`. O binário
`specsfy` tem stack, manifest e lockfile próprios no
[`promovaweb/specsfy-cli`](https://github.com/promovaweb/specsfy-cli).

## Stack vigente

| Tecnologia | Responsabilidade | Fonte executável |
| --- | --- | --- |
| Markdown | skills, specs e contexto legível | arquivos versionados |
| Node.js 22.20 ou superior | validadores, testes de contrato e ebook | `package.json` da raiz e `.ebook/package.json` |
| `node:test` | TDD, regressão e aceite Gherkin (`tests/bdd.mjs`) | `tests/*.test.mjs` e `tests/features/` |
| GitHub Actions | verificação em CI | `.github/workflows/` |

## Aplicação de validação

`example/`, no repositório `example/`, é uma aplicação interna Laravel com
cliente Inertia React. Ela exercita a metodologia em uma superfície real, mas
não transforma PHP, JavaScript ou seu runtime em dependências do Specsfy.

O método é agnóstico de stack desde 29/12/2026. O exemplo segue em Laravel,
mas as skills leem a stack de `stack.backend`, `stack.frontend`,
`stack.paths` e `stack.commands` (`skills/specsfy-setup/scripts/stacks.mjs`)
e a proteção do banco de cada stack vive em
`skills/specsfy-setup/scripts/database_stacks.mjs`. O teste
`skills/tests/stack-agnostic.test.mjs` falha quando o texto do método volta
a supor Laravel (stack padrão fixa, Inertia obrigatório ou `resources/js/`
sem `stack.paths`) e cobre a detecção e o gate de banco por stack.

<!-- markdownlint-disable MD013 -->
| Área do exemplo | Responsabilidade | Fonte executável |
| --- | --- | --- |
| Laravel e PHP | domínio, HTTP, autenticação e persistência | `example/composer.json` e lockfile |
| Inertia, React e TypeScript | páginas e interação web | `example/package.json` e lockfile |
| SQLite | estado local da aplicação | migrations e configuração de `example/` |
| Pest, linters e build | regressão da superfície de validação | scripts dos manifests do exemplo |
<!-- markdownlint-enable MD013 -->

## Catálogos

<!-- markdownlint-disable MD013 -->
| Área | Responsabilidade | Fonte executável |
| --- | --- | --- |
| Markdown/YAML | instruções e metadata das skills | `skills/` e `specialists/` |
| JSON | catálogo detectável e lock de instalação | `specialists/catalog.json` e lock do consumidor |
<!-- markdownlint-enable MD013 -->

O CLI (TypeScript sobre Bun, OpenTUI, MCP SDK e Zod) é ferramenta de
distribuição e vive no [`promovaweb/specsfy-cli`](https://github.com/promovaweb/specsfy-cli). Suas dependências não passam a ser dependências
dos projetos consumidores nem deste repositório.

## Condições de escolha

- Preferir biblioteca padrão para scripts determinísticos.
- Exigir benefício observável antes de adicionar dependência.
- Manter equivalência entre execução local e CI.
- Registrar versão em fonte executável, não neste contexto.
- Evitar rede, instalação global e ação destrutiva por padrão.
- Manter a stack de `example/` isolada da implementação da metodologia. Sua
  adoção demonstra integração, não cria requisito para projetos usuários.
