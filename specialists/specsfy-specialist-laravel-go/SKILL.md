---
name: specsfy-specialist-laravel-go
description: "Implementar, revisar e operar aplicações Laravel for Go: rotas, handlers por recurso, validação tipada, models e relações, migrations só de avanço, autorização por abilities, filas, workflows duráveis, eventos, agendamento, Inertia e testes com go test. Use quando o `go.mod` requer `go.laravel.com` e a tarefa toca `bootstrap/app.go`, `routes/`, `handlers/`, `models/`, `jobs/`, `workflows/`, `database/migrations/` ou `tests/`. Não use para Laravel em PHP: use a skill `specsfy-specialist-laravel`. Não use para Go sem o framework. Para schema, índice e plano de query use a skill `specsfy-specialist-postgres`; para páginas React do Inertia use a skill `specsfy-specialist-react`; para autenticação, upload e dado sensível como assunto principal use a skill `specsfy-specialist-application-security`."
---

# Laravel for Go

Oriente a aplicação pelo contrato real do projeto: a versão de
`go.laravel.com` no `go.mod`, a documentação Markdown que o módulo instalado
carrega, as convenções dos arquivos vizinhos e o registro explícito em
`bootstrap/app.go`. O framework tem os nomes do Laravel e uma API própria.
Nenhuma API de Laravel em PHP nem de outro framework Go vale como fonte.

## Quando usar

| Situação | Abra |
| --- | --- |
| Rota, handler, middleware, validação, model, relação, migration, policy, job, workflow, evento, comando agendado ou teste em projeto com `go.laravel.com` | [Padrões por superfície](references/standards.md) |
| Dúvida de API, assinatura ou comportamento do framework | [Como localizar a documentação instalada](references/standards.md#documentação-instalada) |
| Teste que grava no banco, `tests/tests.go` ou `migrate:fresh` | [Banco de testes e migrations](references/standards.md#banco-de-testes) |
| Fase `backend` do fluxo `mockup-first`: handler que assume as props do mockup, `specsfy backend contract` e `specsfy compare` | [Laravel for Go no mockup-first](references/mockup-first.md) |

Não use para:

- Laravel em PHP, com `artisan` e `composer.json`. Use
  `specsfy-specialist-laravel`. Octane, Pest e Composer não existem aqui.
- Go sem `go.laravel.com` no `go.mod`.
- Escolha pura de schema, índice ou plano de query. Use
  `specsfy-specialist-postgres` e traga o resultado para o model.
- Componentes e estado das páginas em `resources/js/pages/`. Use
  `specsfy-specialist-react`; a fronteira com o servidor, que são as props
  do `inertia.Render`, fica aqui.
- Autenticação, upload ou dado sensível como assunto principal. Combine com
  `specsfy-specialist-application-security`.
- Teste E2E no navegador das páginas Inertia. Use
  `specsfy-specialist-testing` no modo `playwright`. O teste de feature
  com `go test` fica aqui.

## No Specsfy

1. **Fonte de entrada por fase**
   - Em `specsfy-02-backlog`, leia o item em `specs/backlog/` e registre ali
     as decisões e sinais do especialista, além das dúvidas abertas.
   - Em `specsfy-03-specify` e `specsfy-04-validate`, use a
     spec aberta e devolva a conclusão à seção trabalhada pela fase.
   - Em `specsfy-05-tasks`, ajude a sugerir e sincronizar especialistas
     entre o cabeçalho, a seção 8 e as tarefas. Só essa fase escreve a seção 14.
   - Em `specsfy-06-implement`, limite-se à tarefa indicada e ao passo carregado.

   Nas fases com spec, leia a spec aberta indicada pela skill chamadora ou
   localizada por `specsfy status`. Consulte a linha `| Especialistas |`,
   a subseção `#### Especialistas` em `### 8. Plano técnico` e a seção
   pertinente à fase. Leia também `.specsfy/STACK.md` e `.specsfy/RULES.md`.
   Ao tocar migrations, models ou dado persistido, leia `.specsfy/DATABASE.md`.
2. Use o formato `Especialista: specsfy-specialist-laravel-go` na spec e na
   tarefa. O especialista tem um modo só.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico, leve migrations e models para as
   subseções `Migrations` e `Models` da seção 8, com o nome do arquivo em
   `database/migrations/` e a entrada em `migrations.All`. Na linha de
   runtime da spec, registre o binário Go compilado e os processos que ele
   exige (servidor HTTP, `queue:work`, agendador).

## Fase backend do mockup-first

No fluxo `mockup-first`, as páginas Inertia com React e Tailwind em
`resources/js/pages/`, os componentes com stories e os dados falsos de
`mockup/data/` já foram aprovados quando o servidor começa. O servidor
entrega as mesmas props; as páginas não são reescritas.

1. Rode `specsfy backend contract <spec>` e use o mapa de props de cada
   rota como contrato: mesma página, mesmas chaves, mesmos tipos.
2. Responda cada rota com `inertia.Render("customers/index", inertia.Props{...})`, usando o adaptador Inertia do próprio framework (`go.laravel.com/inertia`).
   Listas vazias saem como `[]` e `error` sai nulo quando deu certo.
3. Escrita valida os campos do formulário do mockup, devolve os erros por
   campo e redireciona com o flash declarado em `mockup/routes.json`,
   gravado com `r.Session().Flash` e copiado pelo `share` do
   `bootstrap/app.go` para `props.flash`, onde o mockup o lê.
4. A variação `loading` corresponde à prop principal ausente: prop
   adiada ou recarga parcial no servidor.
5. Suba a aplicação com `go run .` (campo `v2.server` do catálogo, usado
   pelo `specsfy serve`), teste com `go test ./...` (campo `v2.test`) e rode
   `specsfy compare --spec <spec>` até nenhuma rota mostrar diferença. A
   prop `head` do adaptador e `errors` ficam fora da comparação. Rota
   atrás de `auth.Authenticate{}` pede `servers.app.login` no
   `.specsfy/servers.json`; sem ele a rota sai `skipped`.

Antes do primeiro comando `go`, confira a linha `toolchain go1.27.0` no
`go.mod`: o `laravel new --go` (v0.2.0) grava só `go 1.27`, e um Go local
anterior falha ao tentar baixar `go1.27`.

O que falta em relação ao Laravel em PHP está listado na referência: não há Wayfinder nem Pest, e o exemplo pede o Go declarado no `go.mod` do esqueleto.

O exemplo completo do recurso `Customers` fica em `examples/`: página,
componente, story, dados, `handlers/customers/customers.go` e `tests/feature/customers_test.go`. O passo a passo, as
variações e as fontes estão em
[references/mockup-first.md](references/mockup-first.md).

## Fluxo

1. Ler o `AGENTS.md` do projeto e o `go.mod` para confirmar a versão de
   `go.laravel.com` e do Go. Localizar a documentação instalada com
   `go list -m -f '{{.Dir}}/docs' go.laravel.com` e abrir o guia do assunto
   antes de escrever qualquer chamada do framework.
2. Quando o projeto tiver `.agents/skills/` do esqueleto oficial
   (`writing-laravel-go-apps`, `database-and-models`, `validation-and-input`,
   `auth-and-authorization`, `queues-and-workflows`,
   `testing-laravel-go-apps`, `inertia-frontend`), carregar a skill do
   assunto. Ela acompanha a versão do esqueleto e vale mais que este texto
   quando houver diferença de API.
3. Ler os arquivos vizinhos (handler, model e teste do mesmo recurso) e
   seguir o padrão que já existe.
4. Mapear a requisição: struct de entrada e regras, autorização, operação
   de domínio, efeitos assíncronos e resposta. Definir o modo de falha de
   jobs e workflows antes de escrever o código.
5. Escrever o teste de feature em `tests/feature/` com `tests.New(t)`, ver a
   falha, implementar a menor fatia que o faz passar e então refatorar.
6. Se a tarefa criar ou alterar tabela, coluna, índice, relação ou model
   persistente, exigir a tarefa `[MIGRATION]`, gerar o arquivo com
   `laravel make:migration <nome>` (ou `go run . make:migration <nome>`) e
   conferir a entrada em `migrations.All`.
7. Registrar o que o framework não descobre sozinho: job em `jobs.All`,
   workflow em `workflows.All`, listener em `listeners.All`, comando em
   `commands.All`, e a ligação em `bootstrap/app.go`.
8. Rodar `go test ./...`, `go vet ./...` e `gofmt -l .`. Quando a tarefa
   tocar páginas, rodar também `npm run types:check` e `npm run check`.
9. Registrar o efeito operacional: migration em produção com `--force`,
   worker de fila, agendador e o binário novo que o deploy precisa compilar.

## Padrões

- Consultar a documentação do módulo instalado antes de usar uma API. O
  framework está em versão `0.x` e muda entre versões menores; o `UPGRADE.md`
  do módulo lista as quebras.
- Organizar `handlers/` por recurso, com as ações `Index`, `Create`, `Store`,
  `Show`, `Edit`, `Update` e `Destroy`. Operação que não cabe nessas ações
  vira um recurso novo em `handlers/` (publicar um post vira
  `handlers/publishedposts` com `Store` e `Destroy`).
- Manter o handler curto: ler a entrada tipada, autorizar, executar a
  operação e devolver a resposta. Operação de vários passos usada em mais de
  um lugar vira função em `actions/`, com `context.Context` no primeiro
  parâmetro.
- Ler o corpo com `r.Validate[T]()` ou `r.Bind[T]()` e a query string com
  `r.Query[T]()`. As duas origens não se misturam e não há leitura sem tipo.
- Validar numa struct de entrada própria e copiar os campos permitidos para
  o model. Validar direto no model abre atribuição em massa.
- Declarar as regras com `validation.For(f, rule.Field(&f.Campo, ...))` em
  receiver de ponteiro, para que um nome de campo errado não compile.
- Autorizar toda ação protegida com `auth.Authorize(r, ...)` e uma ability
  `auth.Ability[models.User]` que confere o dono do registro (desde a
  v0.2.0, a função interna recebe `ctx context.Context` antes do
  usuário). Middleware de autenticação e validação não autorizam. Entre tenants, responder `404`.
- Manter `json:"-"` em `Password`, `RememberToken` e em todo campo secreto
  do model de usuário, para que não cheguem às props do Inertia nem ao JSON.
- Carregar relações com `.With(...)` em toda listagem que as usa. O
  framework não faz lazy loading: relação não carregada chega vazia. Contar
  com `WithCount` e paginar com `OrderBy` determinístico.
- Passar `context.Context` (o `r` no handler, o `ctx` no job, o
  `client.Context()` no teste) a toda operação de model, query e serviço.
- Ler a hora com `date.Now(ctx)`, nunca `time.Now()`, para o teste controlar
  o relógio com `client.Travel`.
- Usar `numeric.Decimal` para dinheiro e valor decimal exato, nunca `float64`.
- Tratar migrations como só de avanço. Não existe `down` nem rollback:
  migration já aplicada em ambiente compartilhado não se edita, corrige-se
  com outra migration. Em mudança incompatível, seguir expandir, migrar o
  dado e contrair em deploys separados.
- Em MySQL e MariaDB, deixar uma mudança de tabela por arquivo de migration,
  porque a DDL confirma a transação de forma implícita.
- Projetar job idempotente e carregar nele só IDs ou valores serializáveis;
  model no job leva a tag `queue:"model"`. Em workflow, todo efeito e toda
  leitura não determinística ficam dentro de `run.Do` ou `run.Step`.
- Manter `laraveltest.RefreshDatabase` em `tests/tests.go`. Com ele cada
  teste usa uma cópia numerada do banco (`<banco>_test_N`) e desfaz a
  transação; sem ele, o teste grava no banco de `DATABASE_URL`.
  (regra da casa: o `specsfy gate database` recusa a suíte sem essa opção)
- Não rodar `laravel migrate:fresh` nem `db:wipe` em tarefa do Specsfy. O
  comando apaga todas as tabelas do banco de `DATABASE_URL`, inclusive as
  que nenhuma migration criou. (regra da casa)
- Ler variável de ambiente em `services.New` ou na configuração, nunca
  dentro de handler.

## Antipadrões

- Escrever chamada do framework de memória, a partir do Laravel em PHP ou de
  Gin, Echo ou Chi: o nome coincide e a assinatura não.
- Criar verbo próprio no handler (`Publish`, `Archive`, `Resend`) em vez de
  um recurso novo: o pacote cresce e as rotas perdem o padrão.
- Criar repositório, interface ou camada de gerência sem um segundo
  consumidor real.
- Esquecer o registro em `jobs.All`, `listeners.All` ou `commands.All`: o
  código compila, o listener nunca roda e nenhum erro aparece.
- Escrever migration à mão e não incluí-la em `migrations.All`: o
  `migrate` a ignora e só o `migrate:status` avisa.
- Remover `laraveltest.RefreshDatabase` para "acelerar" a suíte ou limpar
  tabela dentro do teste.
- Fixar ID `1` numa asserção: a transação desfeita não reinicia a sequência.
- Chamar `schedule:run` no teste em vez de invocar o job com
  `client.Attempt(...)` ou a função com `client.Context()`.
- Bloquear a goroutine do worker com `time.Sleep` dentro de workflow em vez
  de `run.Sleep`.
- Tratar o guia do Octane ou a regra do Pest como válidos aqui: a aplicação
  é um binário e o runner é o `go test`.

## Validação

- `go test ./...` com saída zero, depois de ver o teste novo falhar pelo
  motivo esperado.
- Para cada endpoint novo ou alterado: requisição sem autenticação,
  requisição sem permissão ou de outro tenant, entrada inválida com o erro
  no campo esperado e caminho feliz com a resposta, o estado do banco e o
  trabalho despachado.
- Efeitos colaterais conferidos por fake do subsistema (`queuetest.New`,
  `mailtest.New`, `eventtest.New`, `httpclienttest.New`), criado antes da
  requisição.
- Job testado com `client.Attempt(...)` e a asserção do resultado
  (`AssertSucceeded`, `AssertReleased`, `AssertFailedWith`), inclusive a
  segunda tentativa quando a idempotência importar.
- Antes de concluir `[MIGRATION]`: arquivo em `database/migrations/`,
  entrada em `migrations.All`, `go test ./...` verde (o framework reconstrói
  a cópia de teste com a migration nova) e `laravel migrate:status` sem
  aviso de migration fora da lista.
- `go vet ./...` sem saída e `gofmt -l .` sem arquivo listado.
- `specsfy gate database --project <raiz>` com `SAFE` antes de qualquer
  execução de teste.
- Não declarar "idempotente", "isolado por tenant" ou "sem N+1" sem o teste
  que exercita o caso.

## Deploy

Para levar a aplicação Laravel for Go ao Docker Swarm, use a skill `specsfy-deploy` e os commands `specsfy deploy` (MCP `deploy_*`). O empacotamento compila o binário com `go build` em estágio multi-stage para imagem final distroless ou alpine enxuta e separa os três processos (HTTP, `queue:work` e `schedule:run`) em serviços distintos do stack, com credenciais entregues por Docker Secrets em `/run/secrets/`.

## Skills relacionadas

- `specsfy-specialist-laravel` para aplicação Laravel em PHP. As duas não
  se combinam no mesmo serviço.
- `specsfy-specialist-modeling` para entidades, relações e ciclo de vida
  antes de criar migrations ou models.
- `specsfy-specialist-postgres` para schema, índice e plano de query por
  trás do model.
- `specsfy-specialist-application-security` para autenticação, upload,
  dado sensível e trilha de auditoria.
- `specsfy-specialist-interface` para a decisão de tela e fluxo antes da
  página Inertia.
- `specsfy-specialist-react` para os componentes das páginas em
  `resources/js/pages/`.
- `specsfy-specialist-delivery` para a imagem do binário, a stack com
  `app`, `worker` e `scheduler` e a migration no deploy.
- `specsfy-specialist-observability` para logs, métricas e traces dos três
  processos.
- `specsfy-specialist-inertia` para o protocolo, as páginas e as props que o
  handler entrega às páginas Inertia.
- `specsfy-specialist-mockup-data` para o contrato de props fixado pelos dados
  falsos do mockup, que o servidor passa a entregar na fase `backend`.
- `specsfy-specialist-go` para projetos em Go puro (`net/http`, `chi`, `sqlc`, `goose`) sem `go.laravel.com` no `go.mod`.

Leia [references/standards.md](references/standards.md) para a estrutura do
projeto, os comandos, o banco de testes, o checklist por superfície e as
fontes oficiais.
Leia [references/mockup-first.md](references/mockup-first.md) para a fase
`backend` do fluxo `mockup-first`.
