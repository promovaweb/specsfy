# Primeiro projeto com o Specsfy

## Classificação

| Campo | Valor |
| --- | --- |
| Natureza | normativo |
| Escopo | primeira fatia de trabalho em um projeto consumidor |
| Autoridade | metodologia executável de `skills/` |

## O que você vai construir

Este tutorial acompanha uma página de boas-vindas. A rota recebe um nome e
mostra uma saudação, com `visitante` no lugar do nome quando ele não é
informado. O roteiro vale para qualquer stack com React na interface: Laravel,
Rails, Next.js, TanStack Start, React Router, Cloudflare Workers, Bun, Go,
Rust, FastAPI, Django, NestJS, ASP.NET Core ou Spring Boot. Os comandos que
mudam de uma stack para outra (criar o projeto, preparar o banco de teste e
subir o servidor) ficam na página da sua stack, citada em cada passo.

Você verá como uma ideia percorre os quatro atos do Specsfy 2.0 (Definir,
Mockup, Planejar e Entregar) sem dividir a fonte normativa entre `plan.md`,
`tasks.md` e outros arquivos. Em projetos novos, essa etapa costuma vir depois
do [MVP](./mvp.md) e da [Marca](./brand.md); aqui vamos direto para uma entrega
pequena para observar o ciclo completo. O exemplo mostra cada skill
separadamente para facilitar a consulta, embora o agente consiga fazer as
transições na mesma conversa.

O tutorial depende de três condições verificáveis:

- o CLI e o framework foram instalados conforme o
  [guia de instalação](installation.md).
- o agente está aberto na raiz do projeto consumidor.
- o projeto tem um runner de testes funcional para a stack.

## Escolha a página da sua stack

Cada página traz, em poucos passos, como criar o projeto, declarar a stack,
montar o mockup, separar o banco de teste, testar e entregar:

| Stack | Página |
| --- | --- |
| Laravel em PHP (Laravel for Go e Rust têm especialistas próprios) | [Laravel](laravel.md) |
| Ruby on Rails com Inertia | [Rails](stacks/rails.md) |
| Next.js, TanStack Start e React Router | [Next.js e frameworks React](stacks/nextjs.md) |
| React com Hono no Cloudflare Workers | [Cloudflare Workers](stacks/cloudflare-workers.md) |
| Go com React | [Go](stacks/go.md) |
| Rust com React | [Rust](stacks/rust.md) |
| Bun com React | [Bun](stacks/bun.md) |
| FastAPI ou Django com React | [Python](stacks/python.md) |

NestJS, ASP.NET Core e Spring Boot seguem o mesmo roteiro, com os comandos do
[especialista](specialists.md) de cada uma. Ainda sem stack? A skill
`specsfy-mvp-technology` apresenta as opções que cabem no produto, com a
recomendada justificada.

## Escolha o diretório do projeto

Você pode começar a conversa na raiz de um Hub e indicar o subdiretório do
projeto. Instale e execute o setup com o mesmo caminho:

```bash
specsfy install --project apps/portal
specsfy project init --mvp skipped --project apps/portal
specsfy doctor --project apps/portal
```

Depois, informe `apps/portal` à skill `specsfy-setup`. O agente cria contexto,
specs, testes e código apenas nesse diretório e repete o setup antes de cada
skill seguinte, com o mesmo caminho.

O comando `project init --mvp skipped` registra a escolha de começar sem MVP
e leva este projeto à fase de especificação. Use-o após a instalação inicial,
antes de criar as specs. Preserve a fase de projetos que já têm trabalho em curso.
Nos exemplos seguintes, `.` representa a raiz do aplicativo. Se continuar no
Hub, substitua `--project .` por `--project apps/portal` e rode os comandos
da stack nessa pasta por um subshell.

## Declare a stack

O `project init` detecta a stack pelos manifests (`artisan`, `Gemfile`,
`package.json`, `go.mod`, `Cargo.toml`, `pyproject.toml` e os demais). Sem
marcador, ele grava `backend: null` e diz como declarar. Para declarar ou
corrigir:

```bash
specsfy project init --mvp skipped --backend rails --frontend inertia-react --project .
specsfy project show --project .
```

Troque `rails` e `inertia-react` pelos ids da sua stack, listados na página
dela. `project show` mostra o backend, o frontend e as pastas de páginas e
componentes que o mockup vai usar. Pastas e comandos diferentes do padrão vão
em `stack.paths` e `stack.commands` do `.specsfy/project.json`, pelo CLI.

## Prepare o primeiro teste

Separe o banco de teste como a página da sua stack ensina e confira antes de
rodar qualquer teste:

```bash
specsfy gate database --project .
specsfy test --project .
```

Execute o teste somente após a saída `SAFE` do gate. O gate aplica a regra da
stack: `.env.testing` no Laravel, bloco `test` do `config/database.yml` no
Rails, `DATABASE_URL` de teste em `.env.test` no Node, Bun, Go e FastAPI, e as
demais regras da [proteção do banco](method-reference.md). Um banco que não se
prova de teste fica `PENDING`. A suíte existente deve passar antes de iniciar
a nova página. Falta de dependência ou de build é um erro de preparação, não
uma prova RED do comportamento solicitado.

## Capture uma entrada

Use a skill `specsfy-01-inbox` para guardar a formulação original em
`specs/inbox/`. A captura não inicia perguntas nem altera o código:

```text
Use a skill specsfy-01-inbox para capturar:
criar uma página /boas-vindas que cumprimente o visitante pelo nome.
```

A skill grava um arquivo com data, horário e slug em `specs/inbox/`. O relato
deve apontar um caminho semelhante a este:

```text
specs/inbox/2026-07-28-143205-pagina-boas-vindas.md
```

A captura preserva o texto e não cria backlog, spec, tarefas ou código.

## Refine a proposta no backlog

Quando a ideia merecer refinamento, envie o arquivo para
`specsfy-02-backlog`. A skill lê a captura preservada, procura relações e
cria um item numerado:

```text
Use a skill specsfy-02-backlog para refinar
specs/inbox/2026-07-28-143205-pagina-boas-vindas.md
```

O item numerado fica em `specs/backlog/0001-pagina-boas-vindas.md`. O backlog
registra uma possibilidade de entrega, mas não autoriza alteração no código.
Para aprofundá-lo, use a mesma skill no item: o agente reaproveita o conteúdo
existente e pergunta uma lacuna relevante por vez. Neste exemplo, a resposta padrão muda o comportamento visível da página:

```text
Agente: O que deve aparecer quando nenhum nome for informado?
Você: Olá, visitante!
```

O refinamento produz um brief na conversa, sem segunda fonte normativa.

## Crie a especificação única

Depois de resolver as dúvidas materiais, promova o backlog com
`specsfy-03-specify`:

```text
Use a skill specsfy-03-specify para promover
specs/backlog/0001-pagina-boas-vindas.md
```

A skill cria o diretório numerado com o `spec.md`, que é a fonte de todas as
seções da especificação (mantendo os 18 títulos `###` numerados lidos pelos
validadores). O arquivo `spec.json` ao lado nasce sob demanda e guarda apenas
os dados operacionais gravados pelo binário (tarefas, tempos, revisões,
comentários, histórico, fases e aprovações):

```text
specs/<estado>/0001-pagina-boas-vindas/spec.md
specs/<estado>/0001-pagina-boas-vindas/spec.json
```

Confira se o problema, os requisitos, os limites e os cenários BDD representam
a conversa. O Gherkin fica na spec como referência, sem suíte `.feature`.

## Comprove a definição

Use a skill `specsfy-04-validate` para auditar a spec. A skill informa a localização
de cada falha e só aprova o Definition Gate quando a definição estiver
completa:

```text
Use a skill specsfy-04-validate em
specs/<estado>/0001-pagina-boas-vindas/spec.md
```

Uma definição pronta termina a validação com estes dois sinais:

```text
READY
Definition Gate: Passed
```

`READY` confirma que a spec tem o necessário para avançar, não que a página
existe. Contradição ou escolha em aberto volta à skill responsável.

## Valide a tela no mockup (Ato II)

Como esta entrega cria uma página visível (`/boas-vindas`), ela passa pelo Ato
II antes do código de servidor. O agente prepara o kit de mockup, registra a
rota da spec em `mockup/routes.json` (com `"spec": "0001"`), aplica o
[Tema](./theme.md) do projeto e permite revisar a tela no painel
(`specsfy serve`). Os comandos deste ato são:

```bash
specsfy mockup init --project .
npm install
specsfy project phase mockup --project .
specsfy mockup check --project .
specsfy gate mockup 0001 --project .
specsfy mockup approve --spec 0001 --project .
```

`mockup init` acrescenta dependências ao `package.json`, mas não as instala.
O `npm install` disponibiliza esses pacotes, inclusive o Faker usado pelos dados
falsos. `mockup init` cria o servidor de mockup e a pasta `mockup/`, `project phase mockup`
coloca o projeto na fase de mockup, `mockup check` valida `mockup/routes.json`,
`gate mockup 0001` confere as variações (`default`, `empty` e `error`) da tela e
`mockup approve` registra a sua aprovação:

```text
Mockup Gate: Passed
```

Se a sua entrega não tiver interface de usuário (por exemplo, um job de fundo
ou uma rota interna de API), o Ato II é pulado e o `Mockup Gate` fica marcado
como `Skipped` (`specsfy specs gate 0001 mockup Skipped`).

## Organize as tarefas (Ato III)

Use a skill `specsfy-05-tasks` para manter o plano e as tarefas dentro da mesma
`spec.md`. O arquivo deve mostrar os requisitos cobertos e a dependência entre
o teste em RED e cada tarefa de produção:

```text
Use a skill specsfy-05-tasks em
specs/<estado>/0001-pagina-boas-vindas/spec.md
```

A skill separa testes, código, documentação e trabalho operacional, registra
dependências e liga cada tarefa aos requisitos correspondentes. Ela não cria
`tasks.md` nem altera o código de produção.

## Prove que o teste detecta a ausência da página

Use a skill `specsfy-06-implement` no modo `tests`, passo de preparação:

```text
Use a skill specsfy-06-implement no modo tests em
specs/<estado>/0001-pagina-boas-vindas/spec.md para preparar o TDD.
```

A skill cria os testes no runner da stack (Pest no Laravel, RSpec ou
Minitest no Rails, Vitest no Next.js, `go test` no Go, pytest no FastAPI e
os demais da página da stack), derivados dos cenários BDD. Cada caso executável recebe seu marcador `SPECSFY:` junto à
definição. A feature inteira e cada história ou requisito aplicável precisam
ter, no mínimo, três casos distintos: caminho feliz, variação importante e
falha ou limite material.

Execute o teste focal e confirme o RED pelo motivo esperado. Uma rota ausente
prova que o teste detecta o comportamento ainda não implementado. Erro de
sintaxe, fixture quebrada ou dependência ausente precisa ser corrigido antes
de o RED ser aceito. Depois que as tarefas e seus predecessores TDD estiverem
coerentes, o `Plan Gate` pode chegar a `Passed`.

## Implemente e valide

Com os gates de definição e plano aprovados, use
`specsfy-06-implement` no modo `implement`:

```text
Use a skill specsfy-06-implement em
specs/<estado>/0001-pagina-boas-vindas/spec.md
```

A implementação percorre cada tarefa em `RED → GREEN → REFACTOR`. Para uma
tarefa de código, a skill exige um predecessor TDD com RED registrado, cria a
menor mudança capaz de deixar o teste verde e executa a regressão aplicável.
Os comandos, os resultados e os IDs cobertos entram como evidência na spec.

Depois de cada tarefa de código, o agente chama a skill `specsfy-documentator`. Essa
skill reconstrói a documentação técnica em `docs/` a partir do sistema
existente e executa o modo `--check`. O fluxo só retoma a implementação quando
a documentação representar o código atual.

Antes do Delivery Gate, inicie o aplicativo pelo comando de servidor da
stack, mostrado na página dela (`specsfy serve` também sobe a aplicação na
fase `backend` pelo comando declarado). Em outro terminal, compare a rota com
o contrato do mockup aprovado, trocando a porta pela do seu servidor:

```bash
specsfy compare --route /boas-vindas --url http://127.0.0.1:8000 --project .
```

Com Inertia, a comparação precisa terminar sem diferenças de página, nomes ou
tipos das props. Sem Inertia, o `compare` é pulado com motivo e não reprova a
entrega: a conferência segue pela revisão visual. Confira também a tela no
navegador, corrija as diferenças e encerre o servidor com `Ctrl+C`.

No fechamento, a implementação verifica aceite, regressão, rastreabilidade,
documentação e Definition of Done. Uma entrega comprovada termina com:

```text
Delivery Gate: Passed
Status: Reviewing
```

## Incorpore uma mudança posterior

Imagine que, depois da primeira entrega, o nome precise aceitar no máximo 80
caracteres. Use a skill `specsfy-update-spec` na spec existente:

```text
Use a skill specsfy-update-spec em
specs/<estado>/0001-pagina-boas-vindas/spec.md:
o nome deve ter no máximo 80 caracteres.
```

Essa skill preserva a nova instrução, atualiza o `spec.md` (e os registros
operacionais via binário no `spec.json`) e invalida somente as provas afetadas.
Como o limite muda comportamento, o fluxo reabre desde o Ato I somente nessa
spec e percorre validação, mockup (se a interface mudar), tarefas e o modo
`tests` antes de retomar o modo `implement` da skill `specsfy-06-implement`. A
skill de atualização não altera código de produção automaticamente.

Uma alteração restrita ao plano técnico reabre os Atos III e IV; uma correção
editorial sem mudança de significado preserva os gates.

## Consulte o estado final

Peça ao agente o progresso para projetar o estado sem editar arquivos:

```text
Rode specsfy progress e mostre o resultado final.
```

O mesmo estado aparece pelo CLI:

```bash
specsfy progress --project .
specsfy progress --project . --json
specsfy
specsfy serve
```

`specsfy` abre a TUI e `specsfy serve` abre o [painel web](./areas.md).

Depois do aceite final, a entrega aparece como `Complete` em `completed/`.

## Feche a versão

Com a spec concluída, registre a entrega no changelog, confira a versão
sugerida e feche a versão quando quiser publicar:

```bash
specsfy changelog add --type added --text "Página pública /boas-vindas." --spec 0001 --project .
specsfy release plan --project .
specsfy release cut --summary "Primeira entrega com página de boas-vindas." --tag --project .
```

`changelog add` coloca o item no bloco `Não lançado` do `CHANGELOG.md`.
`release plan` mostra o que entrou e sugere o próximo número SemVer (por
exemplo, `0.1.0`). `release cut` fecha a versão, atualiza o arquivo de versão
e, com `--tag`, cria a tag Git local sem fazer push nem deploy. Veja mais em
[Versões e linha do tempo](./releases.md).

## Converse sobre a próxima escolha com `specsfy-interviewer`

Quando uma lacuna puder alterar escopo, plano, execução ou aceite, use
`specsfy-interviewer` na mesma spec. Ele registra respostas confirmadas e
recalibra Effort, sem aprovar gates nem substituir a skill da etapa.

## Continue na mesma conversa

Você não precisa enviar cada exemplo deste tutorial manualmente. Ao autorizar a
jornada completa, uma skill anuncia o handoff, carrega a próxima
responsabilidade e retoma a etapa anterior quando necessário. A transição
automática não amplia permissões para deploy, publicação, instalação de
especialista ou ação destrutiva.

Agora conheça as [áreas do painel](./areas.md), configure os
[agentes do Specsfy 2.0](./agents.md), aprofunde os
[comandos do CLI e da TUI](./cli.md) ou consulte [Idiomas](./languages.md).

## Justificativa de tamanho

O tutorial acompanha uma entrega da captura ao estado `Complete`, em qualquer
stack.

## Manutenção deste guia

Atualize esta página quando a sequência dos atos, a responsabilidade de uma
skill base, os gates, os estados ou os caminhos canônicos mudarem. Use a
metodologia executável em [`skills/`](../../skills/) como fonte e preserve
`specs/<estado>/<NNNN>-<slug>/spec.md` como a única fonte normativa de cada
fatia no projeto consumidor.
