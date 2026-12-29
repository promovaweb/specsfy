# Primeiro projeto com o Specsfy

## Classificação

| Campo | Valor |
| --- | --- |
| Natureza | normativo |
| Escopo | primeira fatia de trabalho em um projeto consumidor |
| Autoridade | metodologia executável de `skills/` |

## O que você vai construir

Este tutorial acompanha uma página de boas-vindas em um projeto Laravel que já
usa Pest. A rota recebe um nome e mostra uma saudação, com `visitante` no lugar
do nome quando ele não é informado.

Você verá como uma ideia percorre os quatro atos do Specsfy 2.0 (Definir,
Mockup, Planejar e Entregar) sem dividir a fonte normativa entre `plan.md`,
`tasks.md` e outros arquivos. Em projetos novos, essa etapa costuma vir depois
do [MVP](./mvp.md) e da [Marca](./brand.md); aqui vamos direto para uma entrega
pequena para observar o ciclo completo. O exemplo mostra cada skill
separadamente para facilitar a consulta, embora o agente consiga fazer as
transições na mesma conversa.

O tutorial depende de três condições verificáveis. Confirme a instalação e abra
o agente na raiz do projeto consumidor:

- o CLI e o framework foram instalados conforme o
  [guia de instalação](installation.md).
- o agente está aberto na raiz do projeto consumidor.
- o repositório possui um runner Pest funcional.

## Escolha o diretório do projeto

Você pode começar a conversa na raiz de um Hub e indicar o subdiretório do
projeto. Instale e execute o setup com o mesmo caminho:

```bash
specsfy install --project apps/portal
specsfy project init --mvp skipped --project apps/portal
specsfy doctor --project apps/portal
```

Depois, informe `apps/portal` à skill `specsfy-setup`. O agente cria contexto,
specs, testes e código apenas nesse diretório. Ele não usa a raiz Git do Hub
como destino por dedução. Antes de cada skill seguinte, o framework executa o
setup novamente para verificar essa consistência, reutilizando o caminho já
confirmado na conversa.

O comando `project init --mvp skipped` registra a escolha de começar sem MVP
e leva este projeto à fase de especificação. Use-o após a instalação inicial,
antes de criar as specs. Preserve a fase de projetos que já têm trabalho em curso.
Nos exemplos seguintes, `.` representa a raiz do aplicativo. Se continuar no
Hub, substitua `--project .` por `--project apps/portal` e rode os comandos
de PHP e npm nessa pasta por um subshell.

## Prepare o primeiro teste

Crie `.env.testing` na raiz do aplicativo com estas linhas, preservando qualquer
configuração de testes já existente:

```dotenv
APP_ENV=testing
APP_KEY=
DB_CONNECTION=sqlite
DB_DATABASE=:memory:
```

Gere a chave de teste. Em Laravel com Vite, instale as dependências e gere
`public/build/manifest.json` quando ele ainda não existir:

```bash
php artisan key:generate --env=testing
npm install
npm run build
specsfy gate database --project .
specsfy test --project .
```

Execute o teste somente após a saída `SAFE` do gate. A suíte existente deve
passar antes de iniciar a nova página. Falta de chave ou de manifest é um erro
de preparação, não uma prova RED do comportamento solicitado.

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

Essa captura preserva o texto recebido e registra inferências separadamente,
sem criar backlog, spec, tarefas ou código.

## Refine a proposta no backlog

Quando a ideia merecer refinamento, envie o arquivo para
`specsfy-02-backlog`. A skill lê a captura preservada, procura relações e
cria um item numerado:

```text
Use a skill specsfy-02-backlog para refinar
specs/inbox/2026-07-28-143205-pagina-boas-vindas.md
```

Você também pode fornecer o texto diretamente. A skill procura material
relacionado, esclarece somente o necessário para o backlog e grava um item
numerado:

```text
specs/backlog/0001-pagina-boas-vindas.md
```

O backlog registra uma possibilidade de entrega, mas não autoriza alteração no
código. Essa separação permite comparar e priorizar ideias antes de criar uma
especificação normativa.

Use a skill `specsfy-02-backlog` para aprofundar o item. A conversa pergunta uma
lacuna aplicável por vez e retorna um brief:

```text
Use a skill specsfy-02-backlog em
specs/backlog/0001-pagina-boas-vindas.md
```

O agente reaproveita o conteúdo existente e pergunta uma lacuna relevante por
vez. Neste exemplo, a resposta padrão muda o comportamento visível da página:

```text
Agente: O que deve aparecer quando nenhum nome for informado?
Você: Olá, visitante!
```

O refinamento do backlog produz um brief na conversa. Por padrão, ele não cria
uma segunda fonte normativa nem modifica o backlog.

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

Abra esse arquivo e confira se o problema, os usuários afetados, os requisitos,
os limites e os cenários BDD representam a conversa. O Gherkin permanece na
spec como referência legível, sem uma suíte `.feature` separada.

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

`READY` confirma que a spec possui as informações necessárias para avançar. O
estado ainda não afirma que a página existe. Se houver contradição ou uma
escolha importante em aberto, a validação retorna à skill responsável antes de
aprovar o gate.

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

Como o projeto do exemplo usa PHP, a skill cria testes Pest derivados dos
cenários BDD. Cada caso executável recebe seu marcador `SPECSFY:` junto à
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

Antes do Delivery Gate, inicie o aplicativo em um terminal na raiz do projeto:

```bash
php artisan serve --host=127.0.0.1 --port=8000
```

Em outro terminal, compare a rota com o contrato do mockup aprovado:

```bash
specsfy compare --route /boas-vindas --url http://127.0.0.1:8000 --project .
```

A comparação precisa terminar sem diferenças de página Inertia, nomes ou tipos
das props. Confira também a tela no navegador e corrija as diferenças antes
de aprovar a entrega. Depois, encerre o servidor que você iniciou com `Ctrl+C`.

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

Uma alteração restrita ao plano técnico reabre os Atos III e IV. Uma correção
editorial comprovadamente sem mudança de significado preserva os gates. Em
todos os casos, o histórico continua na mesma spec.

## Consulte o estado final

Peça ao agente o progresso para projetar o estado sem editar arquivos:

```text
Rode specsfy progress e mostre o resultado final.
```

O relatório mostra specs, gates, tarefas, checklists, pendências e o próximo
trabalho disponível. Você também pode consultar o mesmo estado pelo CLI:

```bash
specsfy progress --project .
specsfy progress --project . --json
specsfy
specsfy serve
```

`specsfy` abre a TUI na pasta atual, e `specsfy serve` abre o painel web com as
[11 áreas do projeto](./areas.md).

Depois do aceite final, a entrega pronta aparece como `Complete` em
`completed/`, com todos os gates aplicáveis aprovados e sem pendência
documental. Capturas em `specs/inbox/` e itens em `specs/backlog/` não entram
nesse cálculo.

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

O tutorial acompanha uma entrega desde a captura até o estado `Complete`,
mostrando como cada arquivo e gate resulta da etapa anterior.

## Manutenção deste guia

Atualize esta página quando a sequência dos atos, a responsabilidade de uma
skill base, os gates, os estados ou os caminhos canônicos mudarem. Use a
metodologia executável em [`skills/`](../../skills/) como fonte e preserve
`specs/<estado>/<NNNN>-<slug>/spec.md` como a única fonte normativa de cada
fatia no projeto consumidor.
