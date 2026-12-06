# Laravel for Go no fluxo mockup-first

Esta referência cobre a fase `backend` do fluxo `mockup-first` do Specsfy
numa aplicação Laravel for Go com Inertia, React e Tailwind. O mockup
aprovado fixou páginas, componentes, dados e variações; os handlers
assumem as mesmas props sem reescrever as páginas. A API citada vem da
documentação que o módulo instalado carrega (`go env GOMODCACHE`, pasta
`go.laravel.com@<versão>/docs`), conferida na versão 0.1.1.

## Valores da stack no catálogo

| Campo | Valor |
| --- | --- |
| `backend` | `laravel-go` |
| `server` | `go run .` |
| `pages` | `resources/js/pages` |
| `adapter` | adaptador Inertia do próprio Laravel for Go (`go.laravel.com/inertia`) |
| `test` | `go test ./...` |

O `specsfy serve` usa `go run .` nas fases `backend` e `delivered`. Em
produção o runtime é o binário de `go build`, com o servidor HTTP,
`queue:work` e `schedule:run`.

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
6. Escrita com `model.Create`, flash com `inertia.Flash(r, "success",
   "...")` e `web.RedirectRoute("customers.index")`.
7. Rotas com `route.Resource("customers", routing.Resource{...})` sob
   `auth.Authenticate{}`; os nomes saem como `customers.index`.
8. Testes em `tests/feature/` com `tests.New(t)`, que inclui
   `laraveltest.RefreshDatabase`, e `AssertInertia` com `AssertProp`.
9. `specsfy compare --spec <spec>` compara a aplicação rodando com o
   contrato.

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
  exemplo não compila; isso é limite do ambiente, não do código.
- Não há Octane: o servidor é o binário compilado.

## Exemplo completo

`examples/` traz o recurso `Customers`:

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
