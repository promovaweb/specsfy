# Laravel for Go

O especialista Laravel for Go orienta o agente em aplicações que usam
`go.laravel.com`. Ele acompanha mudanças desde a rota e o handler até a
gravação no banco, os jobs e os testes. O setup instala esse especialista
quando detecta o módulo e registra `Laravel for Go` em `.specsfy/STACK.md`.

## Quando usar

- O `go.mod` requer `go.laravel.com` e a mudança envolve rotas, handlers,
  validação, autorização, models ou migrations.
- Você precisa alterar filas, workflows, eventos, agendamento ou testes.
- Você quer revisar os dados que uma rota entrega a uma página Inertia.

Se o projeto usa Laravel em PHP, consulte o guia [Laravel](laravel.md).
Para aplicações Go sem `go.laravel.com`, siga as convenções do projeto.
A escolha de índices e planos de consulta fica com [PostgreSQL](postgres.md).

## Como ele trabalha

1. Lê o `AGENTS.md` e confirma as versões de Go e `go.laravel.com` no
   `go.mod`. Consulta a documentação que vem com o módulo instalado.
2. Carrega a skill do assunto se o projeto tiver as skills oficiais do
   esqueleto em `.agents/skills/`. Para testes, por exemplo, a skill é
   `testing-laravel-go-apps`.
3. Registra decisões e dúvidas no backlog. Na especificação e na validação,
   devolve as conclusões à seção da spec que está em revisão.
4. No planejamento, sincroniza o especialista entre o cabeçalho, a seção 8
   e as tarefas. Usa `Especialista: specsfy-specialist-laravel-go`, pois
   a skill tem um único modo.
5. Na implementação, lê `.specsfy/STACK.md` e `.specsfy/RULES.md` e trabalha
   na tarefa indicada. Para dados persistidos, consulta `.specsfy/DATABASE.md`.

## Aplicação Laravel for Go

1. Confere o registro da aplicação em `bootstrap/app.go` e lê a rota, o
   handler, o model e os testes do recurso antes de editar.
2. Define a entrada tipada, a autorização sobre o registro e os efeitos da
   operação antes de escrever o handler.
3. Cria o teste de feature em `tests/feature/` com `tests.New(t)`. Depois da
   falha esperada, implementa a menor mudança que faz o teste passar.

## Versão conferida e a linha `toolchain`

O especialista foi conferido em 06/12/2026 com `go.laravel.com` v0.2.0,
a versão que o `laravel new --go` instala hoje. Numa versão diferente, o
agente lê o `upgrade.md` da documentação instalada antes de escrever
código. Na v0.2.0, por exemplo, as abilities de autorização passaram a
receber o contexto e o cache trocou `cache.Named` por `cache.Use`.

O `laravel new --go` grava só `go 1.27` no `go.mod`. Se o seu Go local
for mais antigo, todo comando `go` falha ao tentar baixar `go1.27`, que
não existe. Acrescente a versão exata logo abaixo da linha `go`:

```text
go 1.27

toolchain go1.27.0
```

Com ela, o Go baixa o `go1.27.0` sozinho na primeira vez.

## Documentação do módulo

Você pode localizar a pasta de documentação da versão que o projeto usa:

```bash
go list -m -f '{{.Dir}}/docs' go.laravel.com
```

Abra `documentation.md` nessa pasta para encontrar o guia da API. O
`UPGRADE.md` do módulo lista mudanças entre versões. As skills do
esqueleto ajudam a aplicar a API nas convenções do projeto.

## Filas, workflows e agendamento

O deploy compila o binário com `go build -o app .`. O servidor HTTP, o
worker `queue:work` e o agendador `schedule:run` usam esse binário.
O especialista confere no deploy e no healthcheck o processo que atende
o tráfego e verifica a execução da fila e da agenda.

## O que fica registrado no projeto

- Jobs, workflows, listeners e comandos entram nas listas `jobs.All`,
  `workflows.All`, `listeners.All` e `commands.All`, ligadas em
  `bootstrap/app.go`.
- A tarefa `[MIGRATION]` aponta para o arquivo em `database/migrations/`
  e para a entrada em `migrations.All`. A spec registra o binário e os
  processos que o deploy precisa executar.

## Fase de servidor no fluxo mockup-first

No fluxo `mockup-first`, você aprova primeiro as telas com dados falsos: as
páginas em `resources/js/pages/`, os componentes com stories e os dados de
`mockup/data/`. Só depois o servidor Laravel for Go é escrito, e ele precisa
entregar às páginas exatamente os mesmos dados. Nada nas telas é refeito.

1. `specsfy backend contract <spec>` mostra o que cada tela espera: os
   nomes dos campos e o tipo de cada um.
2. O agente escreve um handler que devolve `inertia.Render` com a mesma página e os mesmos campos. Lista vazia vai como
   lista vazia, e o campo `error` vai vazio quando deu tudo certo.
3. Os formulários validam os mesmos campos do mockup e devolvem o erro de
   cada campo. A mensagem de sucesso vai para a sessão
   (`r.Session().Flash`), e a função `share` do `bootstrap/app.go` a
   entrega em `props.flash`, onde as telas do mockup procuram. O
   `inertia.Flash` manda a mensagem para outro lugar da página, que o
   mockup não lê.
4. A aplicação sobe com `go run .` e os testes rodam com `go test ./...`, os
   comandos que o Specsfy usa para essa stack.
5. `specsfy compare --spec <spec>` pede cada tela à aplicação e aponta
   campo faltando, sobrando ou com tipo diferente. A entrega só fecha sem
   diferença. O campo `head`, que o Laravel for Go acrescenta em toda
   resposta, e o campo `errors` ficam de fora e aparecem na linha
   `ignored`. Os tipos escritos nas telas valem: um campo declarado
   `string | null` aceita texto e vazio, mesmo que os dados falsos só
   tenham mostrado um deles.
6. Se as rotas ficam atrás de login (`auth.Authenticate{}`), o `compare`
   precisa de uma sessão: aponte uma rota de login de desenvolvimento em
   `servers.app.login`, no `.specsfy/servers.json`. Sem isso, a tela sai
   como `skipped`. Um projeto sem tela de login não coloca as rotas atrás
   de `auth.Authenticate{}`: sem rota `login`, ele responde `401`.

Diferente do Laravel em PHP, não há Wayfinder para gerar as rotas em TypeScript: as páginas usam os caminhos escritos (`/customers`). O exemplo pede a versão de Go do esqueleto (1.27) e foi compilado e
testado com `go.laravel.com` v0.2.0.

O especialista traz um exemplo completo, o cadastro de clientes
(`Customers`): a página da lista, o cartão do cliente com a sua story, os
dados falsos, o handler `customers.go` e o teste `customers_test.go`.

## Testes sem perder o banco de desenvolvimento

Antes de testar, rode `specsfy gate database --project .` e prossiga
quando receber `SAFE`. O gate entende que o projeto tem banco quando há
`DATABASE_URL` (no ambiente, em `.env.testing` ou em `.env`) ou migrations
em `database/migrations/`. Nesse caso, ele exige
`laraveltest.RefreshDatabase` em `tests/tests.go`. Sem a opção,
o gate retorna `PENDING` e um teste que acessa o banco gravaria no destino
de `DATABASE_URL`.

Com `laraveltest.RefreshDatabase`, os testes usam cópias numeradas do
banco (`<banco>_test_N`) e cada transação é desfeita ao final do teste.
O Specsfy recusa `migrate:fresh` e `db:wipe` em qualquer stack.

## Padrões aplicados

- Valide o corpo com `r.Validate[T]()` e leia a query com `r.Query[T]()`.
  Copie da entrada para o model apenas os campos permitidos.
- Passe o contexto da operação em chamadas ao banco e aos serviços.
  Carregue com `.With(...)` as relações que a listagem usa.
- Crie migrations com `laravel make:migration <nome>`. Migrations só
  avançam. Corrija uma migration já aplicada com outro arquivo. Para
  mudanças incompatíveis, adicione a nova estrutura, migre os dados e
  remova a estrutura anterior em deploys separados.

## Erros que ele evita

- Usar uma assinatura de outra versão sem conferir a documentação instalada.
- Criar um listener sem registrá-lo e descobrir só em produção que ele
  nunca foi chamado.
- Fixar um ID esperado no teste, pois desfazer a transação não reinicia
  a sequência do banco.

## Como conferir o resultado

- Confirme que o teste novo falhou pelo motivo esperado antes de
  implementar. Rode `go test ./...` depois da mudança.
- Rode `go vet ./...` e confira se `gofmt -l .` lista algum arquivo.
- Se a tarefa alterar páginas, rode `npm run types:check` e `npm run check`.
- Antes de concluir `[MIGRATION]`, confira a lista `migrations.All` e
  rode `laravel migrate:status` no ambiente de teste protegido.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-laravel-go --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [Modelagem](modeling.md) define entidades, relações e ciclo de vida.
- [Segurança de Aplicações](application-security.md) revisa autenticação,
  uploads e tratamento de dados sensíveis.
- [Interface](interface.md) define fluxos e telas. O especialista
  [React](react.md) orienta os componentes das páginas Inertia.

## Referência técnica

- [SKILL.md](../../../specialists/specsfy-specialist-laravel-go/SKILL.md)
- [Padrões e comandos do especialista][padroes]
- [Documentação oficial do Laravel for Go](https://laravel.com/go/docs)
- [Repositório do esqueleto Laravel for Go](https://github.com/laravel/go)

[padroes]: ../../../specialists/specsfy-specialist-laravel-go/references/standards.md
