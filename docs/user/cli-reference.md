# Referência dos comandos do Specsfy

Esta referência descreve a interface pública do `specsfy` gerado a partir do
framework. O caminho informado por `--project` aponta para a raiz do projeto
consumidor; sem a opção, o CLI sobe até a raiz mais próxima com `specs/`,
`.specsfy/` ou `skills-lock.json`. Comandos que consultam catálogo ou releases
usam `github.token`, `GH_TOKEN`, `GITHUB_TOKEN` ou `gh auth token`, nesta ordem.
Opções e exemplos completos saem em `specsfy <comando> --help`.

Para aprender o percurso pela interface visual, consulte o
[guia do CLI e da TUI](cli.md). Para preparar o primeiro projeto, comece pela
[instalação](installation.md).

## `specsfy`

Abre a TUI no diretório atual, sem argumentos. A TUI reúne 17 abas (`overview`,
`specs`, `backlog`, `milestones`, `context`, `gates`, `tests`, `skills`,
`about`, `time`, `agents`, `servers`, `tasks`, `chat`, `agents-v2`, `git` e
`home`). Fora de um terminal interativo (TTY), `specsfy` sem argumentos mostra a
ajuda e sai com `2`.

```bash
specsfy
cd aplicativo && specsfy
specsfy --help
specsfy --version
```

## `specsfy --skill`

Imprime a documentação do framework embutida, enquanto o argumento opcional escolhe
um tema: `cli`, `tui`, `mcp`, `config`, `exit-codes` ou `reference`. Outro
tema sai com código `2`. A saída é Markdown e também fica disponível no recurso MCP
`specsfy://skill`.

```bash
specsfy --skill
specsfy skill cli
specsfy skill exit-codes
```

`specsfy --skill reference` imprime a referência gerada pelo binário.
A opção global `specsfy --opencli` imprime toda a árvore de comandos em JSON.

## `specsfy install`

Publica as skills base, `.specsfy/`, templates e blocos gerenciados de
`AGENTS.md` e `CLAUDE.md`. `--detected` instala os especialistas encontrados
pela stack, enquanto `--specialist` recebe nomes separados por vírgula (repetida, a opção guarda só o último valor). `--force` substitui
conteúdo gerenciado que recebeu alteração local, enquanto `--json` emite a
lista de caminhos alterados.
Por padrão, a instalação usa a tag da versão do binário. Com `--latest`,
usa a branch padrão do repositório do framework.

```bash
specsfy install --project .
specsfy install --project . --detected
specsfy install --project . --specialist specsfy-specialist-laravel
specsfy install --project . --detected --force --json
```

## Framework e skills

| Comando | O que faz |
| --- | --- |
| `specsfy update` | Deixa o projeto igual ao inventário do framework (`skills/inventory.json`): instala as skills base que faltam, atualiza as que mudaram, remove as renomeadas e as aposentadas e atualiza os especialistas instalados, templates e blocos gerenciados. As skills vêm da tag da versão do binário; `--latest` usa a branch padrão. Skill com alteração local é mantida e listada em `kept`; `--force` a substitui. `--check` só mostra o plano e sai com código `10` quando há diferença. Skills externas, `.specsfy/templates/custom/` e projetos sem o framework ficam intactos. |
| `specsfy upgrade` | Consulta a última release e substitui o próprio binário em uso. `--check` apenas informa se existe versão nova. O projeto não é alterado. |
| `specsfy skills list` | Lista o catálogo remoto de especialistas. `--json` entrega objetos estruturados. |
| `specsfy skills detect` | Compara o projeto com os sinais de detecção do catálogo e retorna as skills recomendadas. O comando apenas consulta, sem instalar arquivos. |
| `specsfy skills install` | Instala os especialistas indicados e suas dependências. `--force` permite substituir arquivos gerenciados com mudanças locais. |
| `specsfy skills remove` | Remove somente as skills nomeadas e preserva skills externas. Conteúdo local divergente impede a remoção, a menos que `--force` seja informado. |
| `specsfy skills update` | Igual a `specsfy update`, com as mesmas opções. |

## `specsfy specialists suggest`

`specialists suggest <spec>` e seu alias `skills suggest <spec>` buscam
palavras-chave no conteúdo da spec. Para cada par de especialista e modo,
mostram os sinais, a linha e o trecho que sustenta cada sinal, se o par foi
declarado e se a skill está instalada em `.agents/skills/`. Com `--json`,
consulte `data.suggestions`, com `signals`, `declared` e `installed`.

Para especialistas cujo catálogo exige confirmação de stack, a tecnologia
precisa ser detectada no projeto ou confirmada em `.specsfy/STACK.md`.
A declaração do mesmo par dispensa a confirmação de stack. Em todos os
casos, o sinal precisa de evidência fora dos blocos de declaração.

```bash
specsfy specialists suggest 0001 --json
specsfy skills suggest 0001
```

## `specsfy status` e `specsfy progress`

`status` mostra o resumo do projeto: specs por estado, gates, tarefas,
checklists, backlog e inbox. `progress` projeta o mesmo conjunto com filtro por
spec e modo contínuo.

Opções de `progress`: `--spec <spec>`, `--watch` e `--json`. O identificador
da spec aceita o número, o nome da pasta, o slug ou o caminho. O `--watch` emite um novo
retrato somente quando as specs mudam e, com `--json`, imprime uma linha por
mudança.

```bash
specsfy status
specsfy status --json
specsfy progress
specsfy progress --spec 0001 --json
specsfy progress --watch
```

## Specs e tarefas

| Comando | O que faz |
| --- | --- |
| `specsfy specs list` | Lista as specs com estado, gates e progresso de tarefas. `--state` filtra por `draft`, `defined`, `planned`, `in-progress`, `review`, `completed` ou `legacy`. `--json` entrega objetos estruturados. |
| `specsfy specs show` | Mostra metadados, gates, tarefas e checklist de uma spec. `--content` inclui o Markdown completo. |
| `specsfy specs new` | Cria `specs/draft/<NNNN>-<slug>/spec.md` a partir do template resolvido. Aceita `--title`, `--slug` e `--project`. O comando aloca o próximo identificador local e imprime o caminho absoluto. |
| `specsfy specs effort` | Registra a pontuação inteira de 1 a 10 e sua justificativa na spec. O identificador, a pontuação e `--reason <texto>` são obrigatórios. Pontuação fora do intervalo ou spec ambígua é recusada. |
| `specsfy specs rename` | Troca o nome (slug) da pasta de uma spec e mantém o número, como `specsfy specs rename 0001 cadastro-de-pacientes`. Move a pasta e o item de backlog de mesmo nome e troca o nome antigo nas milestones, no `specs.md`, nas outras specs e nos JSON de `.specsfy/`. `--dry-run` só lista; nome fora de `letras-minusculas-com-hifen`, igual ao atual ou já existente sai com código `2`. Serve para encurtar specs importadas de um `MVP.md` antigo. Tool MCP: `spec_rename`. |
| `specsfy specs research` | Carrega e confere a pesquisa indexada da spec. O identificador é obrigatório e aceita número, nome da pasta, slug ou caminho. |
| `specsfy specs change` | Projeta o impacto de uma mudança tardia sem editar a spec. `--base <ref>` escolhe a referência de comparação e `--mode impact\|changelog` escolhe a leitura. `changelog` lista IDs adicionados, removidos e alterados. |
| `specsfy specs migrate` | Converte os layouts anteriores `specs/<slug>/` e `specs/specs/<slug>/` e alinha o campo `Status`. Quando não há fonte legada, a execução não altera arquivos. |
| `specsfy migrate` | Migra um projeto para o Specsfy 2.0 em seis etapas (fluxo unificado, specs, MVPfy, design, skills e Hermes). Roda em simulação por padrão (`--dry-run` implícito). `--check` é um alias de `--dry-run`: apenas mostra o plano e sai com `0`. Use `--apply` para gravar com cópia de segurança. Detalhes em [Migrar para o 2.0](migration-v2.md). |
| `specsfy migrate v2` | Migrador legado da versão 1 para a versão 2: cria `project.json`, `agents.json`, `spec.json`, changelog e MCPs. Diferente de `specsfy migrate --check`, `specsfy migrate v2 --check` sai com `10` enquanto falta migrar e `0` quando já está migrado. `--yes` aplica sem perguntar, `--time-from-git` sugere o tempo pelos commits e `--flow mockup-first` liga esse fluxo. |
| `specsfy tasks next` | Mostra a próxima tarefa pronta da spec. `--all` lista todas as prontas no modo padrão. `--phase red` seleciona a próxima tarefa de teste TDD antes da aprovação do Plan Gate. |
| `specsfy tasks check` | Marca ou desmarca o checkbox da tarefa ou de um item do checklist. `--undo` desfaz a marcação. |
| `specsfy tasks delivery` | Projeta o resumo de entrega sem criar arquivo. Escreve somente em `stdout`. `--format markdown\|json` escolhe o formato. Sem `--preview`, exige Delivery Gate aprovado e nenhuma tarefa aberta. |

Em `specsfy tasks next 0001 --phase red --json`, a spec precisa usar
`Specsfy/2.0` e ter `Status: Defined`, `Definition Gate: Passed` e
`Plan Gate: Pending`. O comando retorna até uma tarefa `[TEST] [TDD]` pronta,
mesmo com `--all`. Se houver testes pendentes e todos estiverem bloqueados,
sai com código `1`, estado `blocked` e os IDs de dependências em
`data.result.blocked[].waiting_for`.

## `specsfy specs transition`

Move a spec para `draft`, `defined`, `planned`, `in-progress`, `review` ou
`completed` e atualiza o campo `Status` no mesmo ato. O identificador e o estado
são obrigatórios. Uma transição fora da ordem do método sai com código `2` e
explica os destinos aceitos.

O comando reescreve os vínculos do campo `Spec promovida` no backlog e
atualiza as milestones e o índice `specs.md`. Repetir a transição para o
estado atual também repara vínculos que ficaram com o caminho antigo.

```bash
specsfy specs transition 0001 defined
specsfy specs transition 0001 planned --project .
specsfy specs transition 0001 in-progress --json
specsfy specs transition 0001 review --project ./api
specsfy specs transition 0001 completed --project .
```

## Inbox e backlog

| Comando | O que faz |
| --- | --- |
| `specsfy inbox list` | Lista capturas de `specs/inbox/`. `--all` inclui as processadas em `specs/inbox/processed/`. |
| `specsfy backlog list` | Lista itens de `specs/backlog/` com identificador, status e título. |
| `specsfy backlog start` | Cria um item de backlog a partir de uma ideia, formulação original, problema, pessoa, resultado e contexto. Aceita `--slug` e `--project`. |

## `specsfy inbox capture`

Cria uma captura timestampada com o texto integral e a análise silenciosa. Os
campos aceitam `--input`, `--title`, `--summary`, `--problem`, `--people`,
`--value`, `--signals`, `--risks`, `--directions`, `--review`, `--data`,
`--session`, `--turn` e `--sources`. O comando não sobrescreve capturas
existentes. Use `--slug` para definir um identificador em kebab-case ASCII.
Por padrão, o slug deriva do título.

```bash
specsfy inbox capture --input "Clientes ficam sem contexto quando a entrega atrasa." \
  --title "Avisar clientes sobre atrasos" --summary "Notificar clientes afetados." \
  --problem "Falta de contexto durante atrasos." --people "Clientes com entrega em andamento." \
  --value "Reduzir incerteza." --signals "Canal sugerido: e-mail." \
  --review "Definir gatilho e conteúdo." --project .
```

## `specsfy inbox process`

Retira de `specs/inbox/` uma captura integralmente coberta por specs com
`Definition Gate: Passed` e a guarda em `specs/inbox/processed/`. `--spec`
recebe specs separadas por vírgula; `--backlog`, itens com `Status: Archived`.
Informe ao menos uma das duas. Cada spec precisa estar fora de `draft`, com `Status`
diferente de `Draft` e `Definition Gate: Passed`. Se algo falhar, nada é movido.
O comando reescreve referências ao caminho da captura nas specs, no backlog,
em `PROJECT.md` e nos arquivos Markdown de `.specsfy/`. Com `--json`,
`data.updated_references` lista os arquivos alterados.

```bash
specsfy inbox process \
  2026-07-28-143205-avisar-clientes.md \
  --spec 0007-avisos-de-atraso
specsfy inbox process \
  2026-07-28-143205-avisar-clientes.md \
  --spec 0007-avisos-por-email,0008-avisos-por-sms \
  --project . --json
```

## `specsfy gate`

Roda um gate sobre a spec, com código de saída `0` para aprovação e `10` para
reprovação. Com `--json`, o campo `data` traz o resultado estruturado.

| Gate | Opções principais |
| --- | --- |
| `gate spec <spec>` | `--allow-draft` |
| `gate tasks <spec>` | `--allow-draft` (com Evidence Contract 1, aplica `--delivery` sozinho em specs `Reviewing` ou `Complete`) |
| `gate interface <spec>` | nenhuma |
| `gate trace <spec>` | `--kinds`, `--full-chain`, `--minimum-tests` |
| `gate acceptance <spec>` | `--attestation <arquivo>` |
| `gate evidence <spec>` | `--delivery`, `--task`, `--attestation <arquivo>` |
| `gate findings <spec>` | nenhuma |
| `gate database` | `--project <dir>`, `--command` |

```bash
specsfy gate spec 0001 --allow-draft
specsfy gate tasks 0001
specsfy gate interface 0001
specsfy gate trace 0001 --full-chain
specsfy gate acceptance 0001 --attestation run.json
specsfy gate evidence 0001 --task T001
specsfy gate findings 0001
specsfy gate database --project . --command "php artisan test"
```

## `specsfy verify`

Executa a política inteira e é a entrada do CI. `--boundary local|git|ci`
escolhe o modo de verificação, `--attestation <arquivo>` grava a atestação e
`--timeout-seconds` e `--max-output-bytes` limitam a execução. O código de saída
`10` indica gate reprovado.

Use `--spec <spec>` para rodar as checagens do estado de uma única spec.
A consulta dispensa a checagem geral das skills e inclui o caminho em
`data.result.spec` na saída JSON. Use `--self-test` para exercitar a política
e seus canários sem verificar specs. As opções são mutuamente exclusivas.

Nas specs verificadas, o comando avisa sobre especialistas declarados que
estão fora do catálogo ou ausentes em `.agents/skills/`, e sobre sinais
de pares de especialista e modo ainda sem declaração. Os avisos saem em
`stderr` no modo texto ou em `data.warnings` com `--json`. Eles são
informativos e o código de saída segue o resultado da política.

```bash
specsfy verify --boundary local
specsfy verify --boundary ci --json
specsfy verify --attestation run.json
specsfy verify --spec 0001 --json
specsfy verify --self-test --json
```

## Contexto do projeto

| Comando | O que faz |
| --- | --- |
| `specsfy context setup` | Renderiza `PROJECT.md`, `STACK.md`, `RULES.md`, `DATABASE.md`, `INTERFACE.md`, `DESIGNSYSTEM.MD` e `.specsfy/USER-PROFILE.md`. Prefere `.specsfy/templates/custom/<Nome>.md` e recorre aos templates gerenciados. O comando é idempotente e não substitui arquivos existentes. |
| `specsfy context inspect` | Lê o projeto e devolve as fontes na ordem recomendada: instruções, manifests, configuração, aplicação, rotas, persistência, integrações, interface, testes e documentação. |
| `specsfy context interface` | Inspeciona rotas, componentes e telas para orientar uma descoberta de interface. |
| `specsfy context monitor` | Classifica mudanças staged, unstaged e untracked e aponta contexto derivado desatualizado. `--check` sai com `10` (`status: pending`) quando existe pendência. `--paths` troca o diff do Git por caminhos separados por vírgula. `--acknowledge-project-no-change` e `--acknowledge-rules-no-change` registram uma avaliação sem impacto material. |
| `specsfy context stack` | Atualiza o bloco `specsfy:stack` de `.specsfy/STACK.md` a partir de manifests, lockfiles e configurações, preservando o conteúdo humano. |
| `specsfy context rule` | Registra uma diretriz confirmada em `.specsfy/RULES.md` com `--section` e `--rule`. |
| `specsfy context database` | Atualiza o bloco `specsfy:database` de `.specsfy/DATABASE.md` a partir de schemas, migrations, models e configurações, sem copiar registros ou segredos. |
| `specsfy context data` | Registra informações confirmadas na seção `Informações a guardar confirmadas`. Exige `--name`, `--purpose`, `--store`, `--format`, `--links`, `--access`, `--lifecycle` e `--sources`. |
| `specsfy context usage` | Estima o custo de leitura de uma spec por seção. `--usage-json <arquivo>` ingere `input_tokens` e `output_tokens` medidos e `--compare <arquivo>` compara com outra spec ou medição. |

## Documentação e milestones

| Comando | O que faz |
| --- | --- |
| `specsfy docs generate` | Reconstrói `docs/` e `.specsfy/PACKAGES.md` a partir do código e das specs. `--check` não escreve nada e sai com `10` quando a documentação está desatualizada. |
| `specsfy docs build` | Gera o PDF temático do guia do usuário ou do ebook em `docs/dist/` com o tema e a marca do projeto. Aceita `--collection user\|ebook`, `--language`, `--version` e `--list`. |
| `specsfy milestones sync` | Recalcula e grava os blocos gerados em `specs.md` e nos painéis em `specs/milestones/`, inclusive com `--json`. Cria um esqueleto para milestones citados que ainda não existem. |
| `specsfy milestones import-mvp` | Converte `MVP.md` em `M01`, backlog e specs Draft. Lê `MVP.md` do projeto ou do superprojeto Git; aceita só `--project`. |

## `specsfy test`

Detecta o runner da stack, executa os testes e preserva o código de saída.
Para Laravel em PHP com Pest, chama `php artisan test`. O comando não aceita
uma string arbitrária de shell. Antes de iniciar o processo PHP, exige
`.env.testing`, `APP_ENV=testing` e um banco de teste separado do banco de
desenvolvimento. Em PHP, `RefreshDatabase` só passa com SQLite em memória.

Para Laravel for Go, chama `go test ./...`. Para Laravel for Rust, chama
`cargo test`. O gate entende que o projeto tem banco quando acha `DATABASE_URL` no
ambiente do processo ou no arquivo de ambiente dos testes (`.env.testing`,
ou `.env` na falta dele), quando há migrations em `database/migrations/` ou,
em Rust, quando o `laravel-rust` habilita uma feature `database-*`. Com
banco, exige `laraveltest.RefreshDatabase` em `tests/tests.go` para Go e
`.refresh_database()` em `src/testing.rs` para Rust. A falta da proteção
retorna `PENDING`.

Num monorepo ou workspace Cargo sem runner na raiz, o comando procura
projetos Laravel for Go e Laravel for Rust em até dois níveis de subpasta e
nos membros do workspace. Com um projeto, roda nele. Com mais de um, lista
os caminhos e pede `--project <caminho>`.

A proteção em Go e Rust usa cópias numeradas do banco (`<banco>_test_N`)
e desfaz a transação ao fim de cada teste. Sem ela, testes com banco
gravam no destino de `DATABASE_URL`. O Specsfy recusa `migrate:fresh` e
`db:wipe` em qualquer stack.

Se a verificação do banco bloquear o runner, o comando sai com `10`.
Sem runner conhecido sai com `6`, e uma suíte reprovada sai com `1`,
com o código do runner em `data.exitCode`.

```bash
specsfy test
specsfy test --project .
specsfy test --project ./api
NO_COLOR=1 specsfy test --project .
```

## `specsfy tui`

Rodar `specsfy` sem argumentos abre a TUI no diretório atual; `specsfy tui`
permite escolher outro projeto com `--project` ou a aba inicial com `--tab`.
`--tab` aceita as 17 abas: `overview`, `specs`, `backlog`, `milestones`,
`context`, `gates`, `tests`, `skills`, `about`, `time`, `agents`, `servers`,
`tasks`, `chat`, `agents-v2`, `git` e `home`. A TUI roda gates e testes só com
`Enter` e instala, remove ou atualiza skills só depois da confirmação com `y`.
Fora de um terminal interativo (TTY), `specsfy tui` sai com `8` (`NO_TTY`),
enquanto `specsfy` sem argumentos mostra a ajuda e sai com `2`. `q`, `Esc` ou
`Ctrl+C` encerram a interface.

```bash
specsfy
specsfy tui --project ./api
specsfy tui --project ./api --tab about
```

## Utilitários

| Comando | O que faz |
| --- | --- |
| `specsfy about` | Mostra versão, executável, runtime, plataforma e créditos. |
| `specsfy completion <shell>` | Imprime o script de autocompletar para `bash`, `zsh` ou `fish`. |
| `specsfy config` | Lê e grava preferências em `~/.specsfy/settings.json`. Os subcomandos são `list`, `get`, `set`, `unset`, `path` e `schema`. |
| `specsfy credentials` | Guarda segredos cifrados em `~/.specsfy/credentials.json`. Os subcomandos são `set`, `get`, `list`, `remove`, `status`, `clear` e `rotate-key`. `set --stdin` lê o valor da entrada padrão e `get --reveal` mostra o valor sem máscara. A credencial `github.token` alimenta o catálogo, as releases e o diagnóstico do projeto. |
| `specsfy doctor` | Confere o runtime embutido, o terminal, as configurações, a origem da chave e a leitura do cofre. `--project <dir>` acrescenta as checagens do projeto (Git, CLI de skills, `skills-lock.json`, token do GitHub e checagem diária de release). Qualquer checagem reprovada produz código de saída `3`. |
| `specsfy scripts run` | Executa um script embutido pelo nome impresso em `specsfy scripts list`. É a saída de emergência para um script sem command dedicado. Os argumentos depois de `--` chegam ao script sem alteração. |

## `specsfy mcp`

Inicia o servidor MCP sobre `stdio`, enquanto `--list` lista tools, recursos e
prompts. A configuração do cliente é:

```json
{
  "command": "specsfy",
  "args": ["mcp"]
}
```

```bash
specsfy mcp
specsfy mcp --list
```

## Códigos de saída

| Código | Nome | Significado |
| --- | --- | --- |
| `0` | `SUCCESS` | sucesso |
| `1` | `GENERIC_ERROR` | falha geral, sem classificação específica |
| `2` | `USAGE` | uso inválido de argumentos, opções ou subcomando |
| `3` | `CONFIG` | `settings.json` ausente ou inválido, chave desconhecida ou diagnóstico com requisito reprovado |
| `4` | `CREDENTIALS` | cofre ilegível, chave mestra ausente ou credencial não encontrada |
| `5` | `NETWORK_OR_API` | falha de rede ou resposta inesperada da API |
| `6` | `NOT_FOUND` | recurso não encontrado, como o projeto, a spec ou o arquivo |
| `7` | `PERMISSION` | permissão negada ao ler ou gravar no sistema de arquivos |
| `8` | `NO_TTY` | a TUI exige um terminal interativo (TTY) |
| `9` | `MCP` | o servidor MCP falhou ao iniciar ou perdeu o transporte stdio |
| `10` | `GATE_FAILED` | gate ou validação do Specsfy reprovada |
| `11` | `SERVER_UNAVAILABLE` | porta ou servidor do projeto indisponível |
| `12` | `SERVICE_UNSUPPORTED` | gerenciador de serviço (systemd ou launchd) indisponível |
| `13` | `TEST_QUEUE_TIMEOUT` | tempo esgotado aguardando vaga na fila de testes |
| `14` | `DOCKER_UNAVAILABLE` | Docker CLI ou daemon indisponível |
| `15` | `ANSIBLE_UNAVAILABLE` | Ansible (`ansible-vault` ou `ansible-playbook`) indisponível |
| `130` | `INTERRUPTED` | entrada cancelada ou processo interrompido (Ctrl+C) |

A tabela segue `src/app/exit-codes.ts` do `specsfy-cli`, a mesma fonte de
`specsfy --help` e de `specsfy --skill exit-codes`.

## Confirmação e diagnóstico

Depois de qualquer escrita, confirme o resultado com uma leitura compatível:
`specs show`, `progress`, `status --json` ou `config list`. Falhas do
CLI são impressas em `stderr` com o prefixo `error` e o código entre colchetes,
como `[2 USAGE]`; com `--json`, o erro sai no envelope `{ ok, command, error }`. `--help` mostra a gramática instalada e `--version` confirma qual
release está em execução.

## Justificativa de tamanho

Esta página reúne todos os comandos do binário em um só lugar, para consulta
rápida. Os grupos de menor uso aparecem em tabelas; os comandos centrais do
método mantêm seção própria com exemplos.
