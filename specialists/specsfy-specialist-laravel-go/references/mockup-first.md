# Laravel for Go no fluxo mockup-first

Esta referência cobre a fase `backend` do fluxo `mockup-first` do Specsfy
numa aplicação Laravel for Go com Inertia, React e Tailwind. O mockup
aprovado fixou páginas, componentes, dados e variações; os handlers
assumem as mesmas props sem reescrever as páginas. A API citada vem da
documentação que o módulo instalado carrega (`go env GOMODCACHE`, pasta
`go.laravel.com@<versão>/docs`), conferida em 06/12/2026 na versão
`go.laravel.com` v0.2.0, a que o `laravel new --go` instala hoje. Numa
versão diferente, leia o `upgrade.md` da pasta `docs/` antes de seguir
esta página.

## Valores da stack no catálogo

| Campo | Valor |
| --- | --- |
| `backend` | `laravel-go` |
| `server` | `go run .` |
| `pages` | `resources/js/pages` |
| `adapter` | adaptador Inertia do próprio Laravel for Go (`go.laravel.com/inertia`) |
| `test` | `go test ./...` |
| `adapterProps` | `head`, as tags de `<head>` que o adaptador acrescenta em toda resposta |

O `specsfy serve` usa `go run .` nas fases `backend` e `delivered`. Em
produção o runtime é o binário de `go build`, com o servidor HTTP,
`queue:work` e `schedule:run`.

## Antes de começar: a linha `toolchain` no `go.mod`

O `laravel new --go` grava `go 1.27` no `go.mod`, sem a linha
`toolchain`. Com um Go local anterior, a troca automática tenta baixar
`go1.27`, que não existe como release, e todo comando `go` falha com
`toolchain not available`. Acrescente a versão exata logo abaixo da linha
`go`:

```text
go 1.27

toolchain go1.27.0
```

Com ela, o Go local baixa o `go1.27.0` sozinho na primeira execução.

## Passo a passo

1. `specsfy backend contract <spec>` mostra, por rota, a página e o mapa
   plano das props e as ações de escrita.
2. Model em `models/` com tags `json` em camelCase (`json:"createdAt"`):
   o Inertia serializa a struct pelas tags, e o contrato do mockup usa
   camelCase. Enum de coluna é um tipo `string` com constantes.
3. Migration com `schema.Create` em `database/migrations/` e registro em
   `migrations.All`. Factory com `factory.New` em `database/factories/`.
4. Filtros da lista em struct lida por `r.Query[T]()`, com `Rules()`:
   valor inválido cai no valor zero em vez de reprovar a página, o mesmo
   comportamento do módulo de dados do mockup. Formulário em struct lida
   por `r.Validate[T]()`; os erros voltam por campo em `errors`.
5. Handler `func(r *web.Request) *web.Response` com
   `inertia.Render("<recurso>/index", inertia.Props{...})`, com a mesma
   página e as mesmas chaves do contrato, inclusive `"error": nil`.
6. Escrita com `model.Create`, flash pela sessão com
   `r.Session().Flash("success", "...")` e
   `web.RedirectRoute("customers.index")`. O mockup lê a mensagem em
   `props.flash` (`mockup/shared.ts`), então a função `share` do
   `bootstrap/app.go` copia o flash da sessão para essa prop (veja
   "Props compartilhadas" abaixo). Não use `inertia.Flash`: ele entrega o
   valor no campo `flash` da página, fora das props, e o `AppShell` do
   mockup não o encontra.
7. Rotas com `route.Resource("customers", routing.Resource{...})`; os
   nomes saem como `customers.index`. Ponha o grupo sob
   `auth.Authenticate{}` só quando o mockup tem login. Rota atrás de login
   pede sessão no `compare`: configure `servers.app.login` no
   `.specsfy/servers.json` (uma rota de login de desenvolvimento) ou um
   cabeçalho `Cookie` em `.specsfy/run/app-cookie`. Sem isso, a rota sai
   `skipped`. O esqueleto da v0.2.0 não tem rota chamada `login`; nesse
   caso o `auth.Authenticate` responde `401` em vez de redirecionar, e o
   `compare` também marca a rota como `skipped`, com o motivo.
8. Testes em `tests/feature/` com `tests.New(t)`, que inclui
   `laraveltest.RefreshDatabase`, e `AssertInertia` com `AssertProp`.
9. `specsfy compare --spec <spec>` compara a aplicação rodando com o
   contrato. A prop `head` do adaptador e `errors` ficam fora da
   comparação e aparecem na linha `ignored`. Os tipos declarados nas
   páginas valem em profundidade: um campo `string | null` aceita os dois,
   mesmo que os dados de exemplo do mockup só tenham mostrado um.

## Props compartilhadas

O `mockup/shared.ts` define o que toda página recebe (usuário, flash e
menu). A função `share` do `inertia.Middleware`, em `bootstrap/app.go`,
entrega as mesmas chaves. Troque o `share` do esqueleto (que devolve
`name` e `status`) por um com as chaves do mockup:

```go
m.Web.Append(inertia.Middleware{Share: share, ErrorPage: "Error"})

// share delivers the props of mockup/shared.ts to every page.
func share(r *web.Request) (inertia.Props, error) {
	return inertia.Props{
		"auth":       map[string]any{"user": models.CurrentUser(r)},
		"flash":      flash(r),
		"navigation": navigation,
	}, nil
}

// flash reads the messages the handlers flash to the session.
func flash(r *web.Request) map[string]string {
	out := map[string]string{}
	for _, key := range []string{"success", "error"} {
		if message, ok := r.Session().Get(key).(string); ok && message != "" {
			out[key] = message
		}
	}

	return out
}
```

O adaptador acrescenta sozinho `errors` e `head` em toda resposta; os dois
não entram no `share`.

## Variações do mockup no servidor

| Variação | No servidor |
| --- | --- |
| `default` | resposta normal |
| `empty` | lista vazia como `[]`; troque um slice `nil` por `[]T{}`, porque `nil` vira `null` no JSON e o `compare` acusa tipo diferente |
| `error` | `error` com mensagem; `nil` quando deu certo |
| `loading` | prop principal ausente; `inertia.Defer` omite a prop na primeira resposta |

## O que difere do Laravel em PHP

- Não há Wayfinder: as páginas usam caminhos literais (`/customers`) ou
  os nomes de rota repassados como props. A documentação instalada não traz
  gerador de rotas em TypeScript.
- Não há Pest nem `assertInertia` com closure: as asserções são
  `AssertInertia`, `AssertProp`, `AssertPropMissing` e
  `AssertInertiaMatches`.
- Os métodos genéricos (`client.Create[M]`, `r.Validate[T]`) pedem a versão
  de Go declarada no `go.mod` do esqueleto (`go 1.27`). Com Go anterior o
  exemplo não compila; a linha `toolchain go1.27.0` resolve a troca.
- Na v0.2.0, `auth.Ability` recebe `context.Context` no primeiro
  parâmetro, e `auth.Allows` e `auth.AuthorizeFor` recebem `r` antes do
  registro. O cache troca `cache.Named(ctx, nome)` por `cache.Use(nome)`.
  O `upgrade.md` da documentação instalada lista as demais mudanças.
- Não há Octane: o servidor é o binário compilado.

## Exemplo completo

`examples/` traz o recurso `Customers`, compilado e testado com
`go.laravel.com` v0.2.0 e Go 1.27.0:

| Arquivo | Papel |
| --- | --- |
| `resources/js/pages/customers/index.tsx` | página |
| `resources/js/components/customer-card.tsx` | componente |
| `resources/js/components/customer-card.stories.tsx` | story |
| `mockup/data/customers.ts` | dados |
| `handlers/customers/customers.go` | handler |
| `tests/feature/customers_test.go` | teste |
| `models/customer.go`, `database/migrations/…_create_customers_table.go`, `database/factories/customer.go`, `routes/web.go`, `mockup/routes.json`, `mockup/shared.ts`, `resources/js/types/customers.ts` | apoio |

## Fontes

- [Documentação do Laravel for Go](https://laravel.com/go/docs)
- [Testes](https://laravel.com/go/docs/testing)
- [Migrations](https://laravel.com/go/docs/migrations)
- [Repositório do framework](https://github.com/laravel/go-framework)
- [Protocolo Inertia v3](https://inertiajs.com/docs/v3)
- Documentação do Specsfy: `cli/docs/mockup.md` e `cli/docs/backend.md`, no repositório `promovaweb/specsfy`.
