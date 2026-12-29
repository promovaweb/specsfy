# Instalação do Specsfy

## Classificação

| Campo | Valor |
| --- | --- |
| Natureza | normativo |
| Escopo | instalação do CLI e do framework em um projeto consumidor |
| Autoridade | interface pública do binário `specsfy` e de `skills/` |

## Instale o CLI

O `specsfy` é um executável único e não precisa de Node.js para rodar. A
versão 2.0 está em beta. No Linux, no macOS ou no Git Bash do Windows, instale
com:

```bash
curl -fsSL https://media.promovaweb.com/specsfy/install.sh | bash -s -- --beta
```

O instalador escolhe o executável do seu sistema, confere o SHA-256 e grava em
`~/.local/bin`. Confirme com:

```bash
specsfy --version
```

Uma resposta com o número da versão confirma a instalação. Se o terminal
mostrar `specsfy: command not found`, acrescente `~/.local/bin` ao `PATH` e
abra o terminal de novo.

Use `--dir` para escolher outra pasta e `--version X.Y.Z` para uma versão
específica:

```bash
curl -fsSL https://media.promovaweb.com/specsfy/install.sh | bash -s -- --version 2.0.0-beta.1 --dir ~/bin
```

O pacote npm `@promovaweb/specsfy` e o lançador de `get.specsfy.dev` ainda
entregam a versão estável anterior, a 0.42.2. Este guia descreve a 2.0.

## Prepare o projeto consumidor

Abra a raiz do repositório que receberá a metodologia. Não execute a instalação
dentro do monorepo oficial do Specsfy: o CLI reconhece essa raiz e recusa a
operação.

```bash
cd caminho/do/projeto
specsfy doctor --project .
specsfy install --project .
```

O diagnóstico confere o runtime, o terminal, as configurações e, com
`--project`, o Git, o CLI de skills, o diretório do projeto, o
`skills-lock.json`, o token do GitHub e a checagem diária de release. As skills
são materializadas pelo CLI oficial `skills`, executado no runtime Bun embutido
no binário, sem Node.js nem `npx` na máquina. `install` repete as verificações
necessárias antes de escrever qualquer arquivo e reúne todas as correções na
mesma mensagem.

Quando o projeto estiver em um Hub, use o subdiretório escolhido pela pessoa em
`--project`, como `specsfy install --project apps/portal`. O setup confirma o
mesmo caminho e mantém nele os contextos, as specs e o trabalho de código.

As skills funcionam no Claude Code, no Codex, no Antigravity CLI (`agy`) e no
OpenCode. Por padrão, o instalador entrega as skills aos quatro: o Codex, o
Antigravity e o OpenCode leem `.agents/skills/` e o Claude Code lê a cópia em
`.claude/skills/`. Para mudar a lista, use
`specsfy config set skills.agents claude-code,codex`. Dentro do agente, peça a
skill pelo nome, como "use a skill `specsfy-01-inbox`".

O `install` e o `update` também ligam o servidor MCP do Specsfy
(`specsfy mcp`) nos quatro agentes, cada um no arquivo que ele lê:

| Agente | Arquivo no projeto |
| --- | --- |
| Claude Code | `.mcp.json` |
| Codex | `.codex/config.toml` |
| OpenCode | `opencode.json` |
| Antigravity CLI | `.agents/plugins/specsfy/mcp_config.json` e `plugin.json` |

Só a entrada `specsfy` é gravada. Os outros servidores que você já tinha
nesses arquivos ficam como estavam. Se um desses arquivos estiver com o JSON
quebrado, o instalador não mexe nele. O comando gravado é o
`specsfy` do PATH, então você pode versionar os arquivos junto com o projeto.

### Antigravity CLI: o MCP pode precisar do arquivo global

O `agy` atual (1.5.25) não lê o plugin `.agents/plugins/specsfy/`: só lê o
arquivo global `~/.gemini/config/mcp_config.json`, onde o Specsfy não grava.
O `install`, o `update` e o `doctor --project .` avisam isso e mostram o
trecho para colar em `mcpServers`:

```json
{ "mcpServers": { "specsfy": { "command": "specsfy", "args": ["mcp"] } } }
```

Se já houver outro servidor `specsfy` no arquivo, troque o nome da entrada
(o aviso sugere um com a pasta do projeto, como `specsfy-meu-app`). Com a
entrada certa no arquivo, o item `agy-mcp` do `doctor` fica `ok`. Para o
Claude Code, o item `claude-skills` confere as cópias em `.claude/skills/`;
se faltar alguma, o `specsfy update` as refaz.

O instalador publica cada skill do framework numa pasta de `.agents/skills/`,
como `.agents/skills/specsfy-01-inbox` (o fluxo principal de specs, MVP, marca,
design e tema, `specsfy-setup` e `specsfy-documentator`),
grava o contrato central em `.specsfy/Spec.md` e adiciona templates, exemplos e
registros técnicos em `.specsfy/`. Ele também insere blocos gerenciados em
`AGENTS.md` e `CLAUDE.md`, preservando o conteúdo que já existe fora desses
blocos.

No Specsfy 2.0, os recursos de MVP, marca, tema, interface e geração de PDF já
vêm integrados ao próprio binário e às skills do framework. Você não precisa
instalar dependências externas separadas para usar essas áreas.

O setup do Specsfy 2.0 também prepara o **herdr-core**, usado para executar os
agentes do projeto, as suítes de teste e o chat em abas dedicadas (veja
[Agentes no painel com o Herdr](./herdr.md)). Para instalar o kit padrão de
agentes no projeto, rode:

```bash
specsfy agents kit install
```

Para configurar o idioma do projeto (`pt-BR` ou `en`) e os idiomas do produto,
consulte [Idiomas no Specsfy 2.0](./languages.md).

Ao executar a skill `specsfy-setup`, o framework gera `.specsfy/USER-PROFILE.md`
quando esse arquivo ainda não existe. Na conversa, ele identifica o nível de
conhecimento, consulta respostas já registradas e adapta a explicação das
próximas perguntas. O arquivo local e as respostas confirmadas são preservados
entre execuções.

Para personalizar um template sem impedir atualizações, copie-o para
`.specsfy/templates/custom/` com o mesmo nome. Essa versão tem precedência e
não é sobrescrita pelo instalador, inclusive com `--force`.

A instalação prepara os arquivos usados pelo agente e pelo painel, mas não cria
uma spec de produto nem altera o código da aplicação.

## Instalação no Windows e recuperação após falha

No Windows, o diagnóstico procura executáveis com as extensões do PATHEXT,
como git.exe. As variáveis `SPECSFY_SKILLS_CLI` (um executável que se comporta
como `skills`) e `SPECSFY_NPX_COMMAND` (um executável no estilo `npx`)
substituem o runtime embutido; um shim `.cmd` roda pelo `cmd.exe` com os
argumentos escapados, preservando caminhos com espaços.

Quando o instalador delegado falha, o Specsfy tenta restaurar o contrato,
os templates, as skills e os locks gerenciados que existiam antes da operação.
Se a restauração também falhar, a mensagem informa onde encontrar a cópia dos
arquivos anteriores. Preserve essa pasta e o log antes de repetir o comando.

A correção foi exercitada com simulação de plataforma. A confirmação em
Windows nativo depende do teste no computador que apresentou a falha.

## Confira os arquivos instalados

Na mesma raiz, confira as skills instaladas, o catálogo de especialistas e o
progresso do projeto:

```bash
specsfy skills list --project .           # skills instaladas no projeto
specsfy skills list --catalog             # catálogo de especialistas do Specsfy
specsfy skills available --project .      # framework + especialistas (recomendados primeiro)
specsfy progress --project .              # leitura do diretório de specs
```

`specsfy skills list` lista as skills instaladas no projeto (status, agentes e
origem); `specsfy skills list --catalog` lista o catálogo de especialistas do
Specsfy; `specsfy skills available` combina framework e especialistas com os
recomendados para a stack primeiro. Em um projeto novo, `specsfy progress` pode
retornar zero specs, confirmando que o CLI leu o repositório e ainda não
encontrou arquivos em `specs/<estado>/<NNNN>-<slug>/spec.md`.

O comando sem subcomando abre a interface visual no diretório atual. O nome do
projeto aparece no topo e as abas devem carregar mesmo quando ainda não houver
spec:

```bash
specsfy
```

O dashboard deve carregar as abas do projeto mesmo quando as tabelas ainda
estiverem vazias. Use `q`, `Esc` ou `Ctrl+C` para sair.

## Atualize sem perder customizações

Para atualizar o próprio CLI:

```bash
specsfy upgrade
specsfy --version
```

O `specsfy upgrade` baixa o executável do seu sistema, confere o `SHA256SUMS` e
se substitui. Quem está numa beta recebe a próxima beta e, quando ela sair, a
versão estável. Depois de trocar o binário, execute `specsfy update` em cada projeto. Ele compara o projeto com o
inventário de skills daquela versão: instala as skills base novas, atualiza as
que mudaram e remove as renomeadas e as aposentadas. Arquivos com alteração
sua são mantidos:

```bash
specsfy update --check --project .   # só mostra o que mudaria
specsfy update --project .
```

`specsfy skills update --project .` continua aceito para automações anteriores.

O Specsfy registra fingerprints dos arquivos gerenciados. Assim, uma atualização
normal substitui versões intactas e preserva arquivos customizados. Se o CLI
informar que encontrou alterações locais, revise a diferença. `--force`
descarta a customização protegida no arquivo indicado.

## Corrija falhas comuns

- **Comando ausente:** confira o resultado de `npm prefix --global` e o `PATH`
  usado pelo terminal.
- **Versão antiga no terminal:** `specsfy --version` mostra 0.42.2 quando o
  pacote npm antigo vem antes no `PATH`; remova-o com
  `npm uninstall --global @promovaweb/specsfy`.
- **Permissão negada:** rode o instalador de novo ou escolha com `--dir` uma
  pasta em que você possa gravar.
- **CLI de skills indisponível:** `doctor --project .` indica quando
  `SPECSFY_SKILLS_CLI` ou `SPECSFY_NPX_COMMAND` aponta para um arquivo que não
  é executável; corrija ou remova a variável.
- **Arquivo gerenciado customizado:** preserve sua versão ou compare as
  mudanças oficiais e só então repita o comando com `--force`.

Com o ambiente conferido, siga o [primeiro projeto](./getting-started.md) para
criar uma entrega pequena, conheça as [áreas do painel](./areas.md) com
`specsfy serve` ou consulte o [guia do CLI e da TUI](./cli.md). Para projetos
criados em versões anteriores, veja [Migrar para o 2.0](./migration-v2.md).
