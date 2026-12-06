<p align="center">
  <a href="https://promovaweb.com/specsfy/">
    <picture>
      <source type="image/svg+xml" srcset="https://raw.githubusercontent.com/promovaweb/specsfy/main/brand/logo/icon.svg">
      <img alt="Specsfy" src="https://raw.githubusercontent.com/promovaweb/specsfy/main/brand/logo/icon.png" width="112" height="112">
    </picture>
  </a>
</p>

<h1 align="center">Specsfy</h1>

<p align="center">
  Transforme uma ideia em software testado a partir de uma especificação única, conduzida por agentes de IA.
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

## O que é

Specsfy é uma metodologia executável para levar uma ideia até software testado.
A pessoa conversa com o agente. As skills organizam requisitos, testes e tarefas
em uma especificação única. Cada etapa entrega um resultado conferível antes da
próxima. O mesmo identificador acompanha a história do pedido até a
verificação.

Esta apresentação mostra como instalar e usar o produto. O monorepo
[`promovaweb/specsfy`](https://github.com/promovaweb/specsfy) reúne a
metodologia, os especialistas, os agentes Hermes e a documentação em módulos
com responsabilidades próprias. O binário `specsfy` (CLI, TUI, MCP e painel
web) vive no repositório
[`promovaweb/specsfy-cli`](https://github.com/promovaweb/specsfy-cli).

| Modo | Como se usa | Para quem |
| --- | --- | --- |
| Skills | `specsfy-*` dentro do agente | conduzir a especificação e a entrega |
| CLI | `specsfy <comando>` | terminal, scripts e CI |
| TUI | `specsfy` | acompanhar specs, gates e tarefas |
| MCP | `specsfy mcp` | agentes que acessam o projeto por ferramentas |

A versão 2 está em desenvolvimento na branch
[`v2`](https://github.com/promovaweb/specsfy/tree/v2). Ela acrescenta o fluxo
`mockup-first`, com o mockup real antes do servidor, o status e o tempo das
tarefas, os agentes por papel e o painel web aberto por `specsfy serve`.
Projeto sem `.specsfy/project.json` continua igual à versão 1. Veja a
[jornada mockup-first](docs/user/v2-journey.md) e o
[guia de migração](docs/user/migration-v2.md).

## Instalação

O pacote npm pede Node.js 18 ou superior e npm. O executável da GitHub Release
dispensa os dois.

```bash
npm install --global @promovaweb/specsfy
specsfy --version
```

O pacote npm baixa e confere o executável da plataforma na primeira execução.
Para instalar sem npm, baixe de `get.specsfy.dev` o lançador em Node.js, que
faz o mesmo download na primeira execução:

```bash
mkdir -p "$HOME/.local/bin"
curl -fL get.specsfy.dev -o "$HOME/.local/bin/specsfy"
chmod +x "$HOME/.local/bin/specsfy"
```

Cada [GitHub Release do CLI](https://github.com/promovaweb/specsfy-cli/releases) publica os
cinco executáveis e o `SHA256SUMS`. O executável compilado não depende de
Node.js nem de Bun. Baixe o da sua plataforma, confira o hash e coloque-o em um
diretório do `PATH`. O script `scripts/install.sh` do
[`specsfy-cli`](https://github.com/promovaweb/specsfy-cli) faz esse download e
a conferência.

Para atualizar o CLI e as skills do projeto:

```bash
specsfy upgrade
specsfy update --project .
```

`upgrade` troca o próprio binário. `update` atualiza skills, templates e blocos
gerenciados no projeto consumidor.

## Primeiros passos

```bash
cd caminho/do/projeto
specsfy doctor --project .
specsfy install --project .
specsfy skills list
specsfy progress --project .
```

`doctor` confere o runtime, o terminal e as configurações. Com `--project`,
ele também confere Git, o CLI de skills e o token do GitHub do projeto. `install` publica as skills base em `.agents/skills/`, grava
`.specsfy/Spec.md` e reconcilia os blocos gerenciados de `AGENTS.md` e
`CLAUDE.md`. Uma instalação nova pode mostrar zero specs. Isso confirma que o
CLI lê o projeto.

A primeira spec nasce na conversa com o agente:

```text
Use a skill specsfy-setup para preparar este projeto.
Use a skill specsfy-01-inbox para capturar: criar uma página /boas-vindas que cumprimente a pessoa pelo nome.
```

O agente grava a captura em `specs/inbox/`. A skill `specsfy-setup` lê o
projeto antes de perguntar e registra o perfil de interação em
`.specsfy/USER-PROFILE.md`.

Em um projeto iniciado com o [GitHub Spec Kit](https://github.com/github/spec-kit),
`specsfy-setup` lê `.specify/memory/constitution.md` e os arquivos de
`specs/`. A skill publica uma ponte de leitura em `.specsfy/SPECKIT.md` e
preserva os artefatos originais nos mesmos caminhos.

## Uso

Para abrir a TUI, rode `specsfy` sem argumentos dentro da pasta do projeto.
Não é preciso escrever `tui`:

```bash
specsfy
```

`specsfy tui` só é necessário para abrir outro projeto ou já numa aba
específica: `specsfy tui --project ../api --tab specs`.

Consulte o estado e o progresso:

```bash
specsfy status
specsfy progress --project .
specsfy progress --project . --json
specsfy progress --project . --watch
```

Trabalhe com specs, tarefas e gates:

```bash
specsfy specs list
specsfy specs show 0001 --content
specsfy tasks next 0001
specsfy gate spec 0001
specsfy gate tasks 0001
specsfy verify --boundary local
```

`gate` aprova com código `0` e reprova com `10`. `verify` executa a política
inteira, inclusive a verificação usada no CI. O progresso apenas lê: ele projeta
checkboxes e gates sem alterar a fonte normativa da spec.

Instale especialistas por stack quando precisar:

```bash
specsfy install --project . --detected
specsfy skills install specsfy-specialist-laravel --project .
```

O catálogo tem 32 especialistas: Laravel, Laravel for Go, Laravel for Rust, MCP,
Supabase, PostgreSQL, MySQL, MongoDB, Redis, Modelagem, Arquitetura,
Interface, Componentes de UI, React, Tailwind CSS, Inertia, Storybook, Dados do mockup, Next.js, TypeScript, Docker,
Servidor, Cloudflare, Entrega, n8n, Git, Observabilidade, Testes, Segurança de
Aplicações, Code Review, Debugging e Pesquisa. O guia de cada um está em
[docs/user/specialists.md](docs/user/specialists.md).

Uma recomendação do agente não instala o especialista. A pessoa confirma a
instalação.

## Uso com agentes

O `install` publica as skills em `.agents/skills/`, no formato universal.
[Claude Code](https://github.com/anthropics/claude-code),
[Codex](https://github.com/openai/codex) e
[OpenCode](https://github.com/anomalyco/opencode) leem a mesma metodologia a
partir do projeto. A key `skills.agents` aceita outros alvos separados por
vírgula:

```bash
specsfy config set skills.agents universal,claude-code,codex,opencode
```

O contrato fica em `.specsfy/Spec.md`. As skills ficam em `.agents/skills/`.

Para expor o projeto por MCP, adicione o servidor ao cliente:

```json
{
  "mcpServers": {
    "specsfy": { "command": "specsfy", "args": ["mcp"] }
  }
}
```

No Claude Code, o caminho curto é `claude mcp add specsfy -- specsfy mcp`. As
ferramentas de leitura consultam specs, gates e progresso. As ferramentas de
escrita alteram arquivos do projeto e não pedem confirmação. Comece por
`project_status` e confirme o efeito antes de alterar. `specsfy mcp --list`
mostra todas as ferramentas, resources e prompts.

## Saída para scripts

Todos os comandos aceitam `--json`, com o envelope `{ ok, command, data }` ou
`{ ok, command, error }`:

```bash
specsfy progress --project . --json
specsfy gate spec 0001 --json
```

| Código | Significado |
| --- | --- |
| `0` | sucesso |
| `1` | falha geral, sem classificação específica |
| `2` | uso inválido de argumentos, opções ou subcomando |
| `3` | configuração inválida ou diagnóstico com requisito reprovado |
| `6` | recurso não encontrado, como o projeto ou a spec |
| `10` | gate ou validação reprovada |

`specsfy --help` lista todos os códigos. A
[referência dos comandos](docs/user/cli-reference.md) detalha as opções.

## Documentação

A documentação publicada fica em
[promovaweb.com/docs/specsfy](https://promovaweb.com/docs/specsfy/). No
repositório, [`docs/README.md`](docs/README.md) separa o percurso de uso do
percurso de desenvolvimento.

- [Guia do usuário](docs/user/README.md): instalação, primeira entrega e rotina
  com o CLI.
- [Referência dos comandos](docs/user/cli-reference.md): argumentos, opções e
  códigos de saída.
- [Casos de uso](docs/user/use-cases.md): receitas por situação, do bug ao MVP.
- [Exemplos completos](docs/user/examples.md): os arquivos de uma entrega real e
  mensagens prontas para cada etapa.
- [Referência rápida](docs/user/reference.md): arquivos, estados, gates, IDs,
  skills, comandos e glossário em uma página.
- [Deploy](docs/user/deploy.md): release, servidores e produção em Docker Swarm
  com o especialista `specsfy-specialist-delivery`.
- [Edição em PDF e EPUB](ebook/): o mesmo guia do usuário em formato portátil.
- [Tutorial completo](specsfy/README.md): uma primeira entrega passo a passo, da
  captura à verificação.

A aplicação interna em [`example/`](example/) valida o framework em um projeto
real. O manual de marca em `brand/Specsfy-Manual-de-Marca.pdf` é gerado a partir
de `brand/` com `make brand-guide`.

## Feito com

| Projeto | Para quê |
| --- | --- |
| [Specsfy CLI](https://github.com/promovaweb/specsfy-cli) | binário `specsfy`: CLI, TUI, MCP e painel web |
| [Node.js](https://github.com/nodejs/node) | scripts, testes e ebook deste repositório |
| [skills](https://github.com/vercel-labs/skills) | instalação de skills no projeto |

## Comunidade e suporte

- **Discord:** [obter ajuda e conversar com a Comunidade](https://promovaweb.com/discord).
- **Bugs e pedidos:** abra uma [issue](https://github.com/promovaweb/specsfy/issues)
  com a versão, o sistema operacional e o passo a passo para reproduzir.
- **Novidades:** acompanhe o [CHANGELOG](CHANGELOG.md) e as
  [releases](https://github.com/promovaweb/specsfy/releases) do framework, e o
  changelog e as [releases do CLI](https://github.com/promovaweb/specsfy-cli/releases).

## Contribuir

Leia o [CONTRIBUTING.md](CONTRIBUTING.md) antes de alterar o código. Ele
descreve o ambiente, os comandos de validação e o fluxo de release do
framework. Mudanças no binário vão para o
[`specsfy-cli`](https://github.com/promovaweb/specsfy-cli).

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
