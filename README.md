<p align="center">
  <a href="https://promovaweb.com/specsfy/">
    <picture>
      <source type="image/svg+xml" srcset="brand/logo/icon.svg">
      <img alt="Specsfy" src="brand/logo/icon.png" width="112" height="112">
    </picture>
  </a>
</p>

<h1 align="center">Specsfy</h1>

<p align="center">
  Gestor total do seu projeto de software com agentes de IA: do MVP à marca, ao mockup com tema OKLCH, ao sistema testado e à documentação em PDF.
</p>

<p align="center">Um projeto da <a href="https://promovaweb.com">Promovaweb</a></p>

<p align="center">
  <a href="https://github.com/promovaweb/specsfy/releases/latest"><img alt="GitHub Release" src="https://img.shields.io/github/v/release/promovaweb/specsfy"></a>
  <a href="https://www.npmjs.com/package/@promovaweb/specsfy"><img alt="npm" src="https://img.shields.io/npm/v/@promovaweb/specsfy"></a>
  <a href="https://github.com/promovaweb/specsfy/actions/workflows/specsfy.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/promovaweb/specsfy/specsfy.yml"></a>
  <a href="LICENSE"><img alt="Licença" src="https://img.shields.io/github/license/promovaweb/specsfy"></a>
</p>

<p align="center">
  <a href="https://promovaweb.com/discord"><img alt="Discord: obter ajuda e conversar com a Comunidade" src="https://img.shields.io/badge/Discord-Obter%20ajuda%20e%20conversar%20com%20a%20Comunidade-5865F2?style=for-the-badge&logo=discord&logoColor=white"></a>
</p>

<p align="center">
  <a href="https://promovaweb.com/specsfy/">Site do Specsfy</a> ·
  <a href="https://promovaweb.com/docs/specsfy/">Documentação</a> ·
  <a href="https://promovaweb.com/harness/">Harness</a> ·
  <a href="https://promovaweb.com/ferramentas/">Ferramentas</a> ·
  <a href="https://promovaweb.com/discord">Discord</a> ·
  <a href="https://promovaweb.com/planos?utm_source=github&utm_medium=readme&utm_campaign=specsfy">Planos da Promovaweb</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <a href="https://cart.staycloud.com/aff?aff=343&to=vps-cloud&utm_source=afiliado&utm_campaign=promovaweb" rel="sponsored noopener"><img alt="StayCloud, patrocinadora do Specsfy: feche o notebook, seus agentes continuam no servidor. VPS em São Paulo, com acesso root e disco NVMe." src="brand/sponsors/staycloud.png" width="840"></a>
  <br>
  <sub>Patrocínio da StayCloud. O link é de afiliado: a Promovaweb recebe comissão pelas contratações.</sub>
</p>

## O que é

O Specsfy 2.0 é um framework executável que reúne o ciclo inteiro de um
projeto de software dentro do próprio repositório do usuário: planejamento de
MVP, estratégia e identidade de marca, especificações em quatro atos (Definir,
Mockup, Planejar e Entregar), tema OKLCH e componentes React + Tailwind 4,
o sistema na stack que o projeto usa, testes automatizados, documentação em
PDF, tarefas do dia a dia, colaboração e uma equipe de 12 agentes de IA.

O Specsfy é agnóstico de stack. Ele detecta ou pergunta a stack e usa os
caminhos, os comandos e o especialista dela: Laravel (PHP, Go ou Rust), Ruby
on Rails, Next.js, TanStack Start, React Router, React com Hono no Cloudflare
Workers, Bun, Go, Termfy Go (com Promovaweb Go SDK), Rust, NestJS, FastAPI, Django, ASP.NET Core e Spring Boot,
sempre com React na interface. O
[primeiro projeto](docs/user/getting-started.md) aponta a página de cada
stack, e o deploy vai para Docker Swarm ou para o Cloudflare Workers.

Cada spec guarda os blocos estruturados do contrato em `spec.json` e o texto
legível em `spec.md` com marcadores estáveis. Cada milestone avança por quatro
fases verificáveis (Definição, Mockup, Construção e Lançamento), garantindo
que a interface seja aprovada antes do código de servidor. O framework funciona
em português (`pt-BR`) e inglês (`en`): as skills são escritas em inglês e
produzem documentos e respostas no idioma configurado do projeto.

Este repositório, [`promovaweb/specsfy`](https://github.com/promovaweb/specsfy),
reúne o método, as 51 skills do inventário (incluindo as famílias fundidas de
MVP, Marca e Design), os 32 especialistas, o kit padrão de 12 agentes em
`agents/`, o guia do usuário e o ebook. O binário `specsfy` (CLI, TUI, MCP e
painel web com 11 áreas) é distribuído como executável, com o código num
repositório próprio.

| Modo | Como se usa | Para quem |
| --- | --- | --- |
| Skills | `specsfy-*` dentro do agente | conduzir MVP, marca, specs, design, código, testes e docs |
| Painel web | `specsfy serve` | operar as 11 áreas do projeto no navegador, com login opcional |
| CLI | `specsfy <comando>` | terminal, scripts e CI |
| TUI | `specsfy` | acompanhar specs, tarefas, chat, agentes, sistema, testes e docs |
| MCP | `specsfy mcp` | agentes que acessam e atualizam o projeto por ferramentas |

É um monorepo: os módulos `brand/`, `docs/`, `skills/`, `specialists/`,
`hermes/`, `specsfy/` e `example/` (a aplicação de demonstração) compartilham a
mesma raiz Git. O [quadro técnico](docs/develop/modules.md) descreve cada um.

## Instalação

A versão 2.0 está em beta. No Linux, no macOS ou no Git Bash do Windows, o
comando abaixo baixa o executável do sistema, confere o `SHA256SUMS` e grava em
`~/.local/bin`. Ele não depende de Node.js:

```bash
curl -fsSL https://media.promovaweb.com/specsfy/install.sh | bash -s -- --beta
specsfy --version
```

Há executáveis para Linux x64 e arm64, macOS x64 e arm64 e Windows x64. Para
atualizar o programa e as skills do projeto:

```bash
specsfy upgrade
specsfy update --project .
```

O pacote npm `@promovaweb/specsfy` ainda entrega a versão estável anterior, a
0.42.2, que não tem os recursos descritos aqui.

## Primeiros passos

```bash
cd caminho/do/projeto
specsfy doctor --project .
specsfy install --project .
specsfy project language pt-BR
specsfy agents kit install
specsfy serve
```

O painel aceita conexões da rede e só pede senha depois que você cria um
usuário. Para abrir só na sua máquina, use `specsfy serve --host 127.0.0.1`.

`install` publica as skills do inventário em `.agents/skills/` e
`.claude/skills/`, grava `.specsfy/Spec.md`, configura o MCP dos quatro
agentes e reconcilia os blocos gerenciados de `AGENTS.md` e `CLAUDE.md`.
`agents kit install` instala os 12 perfis de agentes em `.specsfy/agents/`.

O fluxo principal do 2.0 segue a ordem **MVP, Marca, specs, mockup e tema,
sistema**:

```text
Use a skill specsfy-setup para preparar este projeto.
Use a skill specsfy-00-mvp para planejar o MVP do produto.
Use a skill specsfy-brand para definir a marca e gerar o manual.
Use a skill specsfy-01-inbox para capturar: criar uma página /boas-vindas.
```

Em projetos iniciados com o [GitHub Spec Kit](https://github.com/github/spec-kit),
`specsfy-setup` lê `.specify/memory/constitution.md` e publica uma ponte de
leitura em `.specsfy/SPECKIT.md` sem alterar os arquivos originais.

## Uso

### Skills fundidas e auxiliares (51 no inventário)

MVP, Marca e Design foram fundidos no próprio Specsfy, sem precisar instalar
repositórios externos:

- **Método e entrega:** `specsfy-setup`, `specsfy-00-mvp`, `specsfy-01-inbox`
  a `specsfy-06-implement`, `specsfy-update-spec`, `specsfy-interviewer`,
  `specsfy-milestones`, `specsfy-mockup-review`, `specsfy-changelog`,
  `specsfy-bug-report`, `specsfy-bug-fix` e `specsfy-documentator`.
- **MVP (10 skills):** `specsfy-mvp-problem`, `specsfy-mvp-audience`,
  `specsfy-mvp-product`, `specsfy-mvp-market`, `specsfy-mvp-pricing`,
  `specsfy-mvp-saas`, `specsfy-mvp-technology`, `specsfy-mvp-marketing`,
  `specsfy-mvp-progress` e `specsfy-mvp-document`.
- **Marca (9 skills):** `specsfy-brand` e as especialistas `strategy`,
  `naming`, `voice`, `identity`, `logo`, `applications`, `manual` e `audit`.
- **Design (10 skills):** `specsfy-design` e as especialistas `system` (com
  regras OKLCH, contraste WCAG 2.2/APCA e 12 conjuntos de fontes),
  `components` (React + Tailwind 4 com shadcn/ui, ReUI e Kokonut UI),
  `screens`, `motion`, `responsive`, `accessibility`, `review`, `viewspec` e
  `content`.
- **Áreas do 2.0 (6 skills):** `specsfy-tasks`, `specsfy-git`, `specsfy-docs`,
  `specsfy-system`, `specsfy-testing` e `specsfy-collab`.

### Especialistas por stack

Instale especialistas sob demanda conforme a tecnologia do projeto:

```bash
specsfy install --project . --detected
specsfy skills install specsfy-specialist-rails --project .
```

O catálogo tem um especialista para cada stack de servidor (Laravel PHP,
Laravel for Go, Laravel for Rust, Rails, Next.js, TanStack Start, React
Router, Cloudflare Workers, Bun, Hono, Go, Termfy Go, Promovaweb Go SDK, Rust, NestJS, FastAPI, Django,
ASP.NET Core e Spring Boot), além de Vite, Drizzle, React, Inertia, Tailwind
CSS, Storybook, Dados do mockup, Componentes de UI, Interface, TypeScript,
MCP, bancos de dados, Docker, Servidor, Cloudflare, Entrega, Observabilidade,
Testes, Segurança de Aplicações, Code Review, Debugging, Git e Pesquisa. O
guia completo está em [docs/user/specialists.md](docs/user/specialists.md),
e o [gerenciador de skills](docs/user/skills-manager.md) instala e administra
as skills pelo painel.

### Comandos do dia a dia

```bash
specsfy                               # abre a TUI
specsfy serve                         # abre o painel web com 11 áreas
specsfy status                        # visão geral do projeto
specsfy gate spec 0001                # confere o Ato I (contrato da spec)
specsfy mockup approve --milestone    # aprova o mockup da milestone inteira
specsfy verify --boundary local       # política inteira do projeto
```

## Uso com agentes

O `install` publica as skills em `.agents/skills/` e `.claude/skills/` e
configura o servidor MCP para
[Claude Code](https://github.com/anthropics/claude-code),
[Codex](https://github.com/openai/codex), Antigravity CLI e
[OpenCode](https://github.com/anomalyco/opencode).

O kit padrão de **12 agentes** vive em `agents/` (`coder`, `specs`, `produto`,
`dados`, `interface`, `arquitetura`, `seguranca`, `revisor`, `gestor`,
`geral`, `marca` e `docs`), com estrutura compatível com o Hermes (`SOUL.md`,
`config.yaml`, `mcp.json`, `distribution.yaml`, `skills/`, `cron/` e
`memory/`), rodando diretamente pelo `herdr-core` com limites de execução
proativa, perguntas estruturadas via MCP (`questions_ask`) e propostas de
mudança para aprovação humana. Veja [docs/user/agents.md](docs/user/agents.md).

## Saída para scripts

Todos os comandos aceitam `--json` e `--lang <pt-BR|en>`, com envelope
`{ ok, data }` ou `{ ok, error }`. `gate` aprova com código `0` e reprova com
`10`. A [referência dos comandos](docs/user/cli-reference.md) detalha opções e
códigos de saída.

## Migração

Projetos da v1, do fluxo `classic`, do `mockup-first` anterior, do
[MVPFy](https://github.com/promovaweb/mvpfy), do
[Designfy](https://github.com/promovaweb/designfy) ou com perfis Hermes
migram para o 2.0 com um único comando:

```bash
specsfy migrate             # simulação (--dry-run), sem alterar arquivos
specsfy migrate --apply     # backup, aplicação das 6 etapas e relatório
```

Consulte o [guia de migração para o 2.0](docs/user/migration-v2.md) e o
[CHANGELOG.md](CHANGELOG.md).

## Documentação

A documentação publicada fica em
[promovaweb.com/docs/specsfy](https://promovaweb.com/docs/specsfy/). No
repositório, [`docs/README.md`](docs/README.md) separa o percurso de uso do
percurso de desenvolvimento.

- [Guia do usuário do 2.0](docs/user/README.md): percurso completo, instalação
  e primeira entrega.
- [As 11 áreas do painel](docs/user/areas.md): Projeto, Tarefas, Código, MVP,
  Marca, Interface, Sistema, Testes, Docs, Agentes, Operação e Caixa de
  atenção.
- [Metodologia](docs/user/method.md) e
  [Referência do método](docs/user/method-reference.md): quatro atos, contrato
  em `spec.json` e fases da milestone.
- [MVP](docs/user/mvp.md), [Marca](docs/user/brand.md),
  [Tema OKLCH](docs/user/theme.md) e [PDF](docs/user/pdf.md): áreas fundidas
  no 2.0.
- [Colaboração](docs/user/collaboration.md), [Tarefas](docs/user/tasks.md),
  [Código](docs/user/code.md), [Agentes](docs/user/agents.md) e
  [Idiomas](docs/user/languages.md).
- [Migrar para o 2.0](docs/user/migration-v2.md),
  [Casos de uso](docs/user/use-cases.md),
  [Referência dos comandos](docs/user/cli-reference.md) e
  [Edição em PDF e EPUB](ebook/).

## Feito com

| Projeto | Para quê |
| --- | --- |
| [Node.js](https://github.com/nodejs/node) | scripts de validação do framework |
| [skills](https://github.com/vercel-labs/skills) | instalação de skills nos agentes |
| [Herdrfy](https://github.com/promovaweb/herdrfy) | integração com o `herdr-core` para os 12 agentes |

## Comunidade e suporte

- **Discord:** [obter ajuda e conversar com a Comunidade](https://promovaweb.com/discord).
- **Bugs e pedidos:** abra uma [issue](https://github.com/promovaweb/specsfy/issues)
  com a versão, o sistema operacional e o passo a passo para reproduzir.
- **Novidades:** acompanhe o [CHANGELOG](CHANGELOG.md) e as
  [releases](https://github.com/promovaweb/specsfy/releases) do framework.

## Contribuir

Leia o [CONTRIBUTING.md](CONTRIBUTING.md) antes de alterar o código. Ele
descreve o ambiente, os comandos de validação e o fluxo de release do
framework. O código do binário e do painel ainda não é público: relate o
problema ou a ideia numa issue deste repositório.

## Promovaweb

O Specsfy é mantido pela [Promovaweb](https://promovaweb.com), comunidade de
co-working digital onde profissionais aprendem a construir, automatizar e gerir
negócios de tecnologia e IA com aulas ao vivo, Co-works e revisão de projetos
reais.

Quer usar o Specsfy em projetos de verdade, com acompanhamento? Conheça os
[planos da Promovaweb](https://promovaweb.com/planos?utm_source=github&utm_medium=readme&utm_campaign=specsfy).

## Licença

Distribuído sob a [GNU AGPL 3.0](LICENSE). A licença não concede o uso do
nome e do logo do Specsfy nem da marca Promovaweb (AGPL 3.0, seção 7, item e).
