# Laravel for Rust no fluxo mockup-first

Esta referência cobre a fase `backend` do fluxo `mockup-first` do Specsfy
numa aplicação Laravel for Rust com Inertia, React e Tailwind. O mockup
aprovado fixou páginas, componentes, dados e variações; os handlers
assumem as mesmas props sem reescrever as páginas. A API citada vem da
documentação que o crate instalado carrega
(`~/.cargo/registry/src/*/laravel-rust-<versão>/docs`), conferida na
versão 0.1.6.

## Valores da stack no catálogo

| Campo | Valor |
| --- | --- |
| `backend` | `laravel-rust` |
| `server` | `cargo run` |
| `pages` | `resources/js/pages` |
| `adapter` | adaptador Inertia do próprio Laravel for Rust (`laravel::inertia`) |
| `test` | `cargo test` |

O `specsfy serve` usa `cargo run` nas fases `backend` e `delivered`. Em
produção o runtime é o binário de `cargo build --release`, com o servidor
HTTP, `queue:work` e `schedule:run`.

## Passo a passo

1. `specsfy backend contract <spec>` mostra, por rota, a página e o mapa
   plano das props e as ações de escrita.
2. Model `#[model]` com `#[serde(rename_all = "camelCase")]`, que entrega
   `createdAt` como o contrato do mockup. Enum de coluna com
   `#[derive(..., Enum)]` e `#[serde(rename_all = "snake_case")]`. Factory
   `#[factory(Customer)]` logo abaixo do model.
3. Migration em `database/migrations/<data>_create_<tabela>.rs` com
   `tx.schema().create(...)`, embutida por
   `laravel::db::migrations!("database/migrations")`.
4. Filtros em struct `#[laravel::query]` com campos `Option`: valor
   inválido vira `None` em vez de reprovar a página. Formulário em struct
   `#[laravel::input(fills = Customer)]` com `#[validate(...)]`; o handler
   recebe `Valid<T>` como último argumento e os erros voltam por campo.
5. Handler `async fn` que devolve `laravel::Result<Page>` com
   `inertia::render("<recurso>/index", props! {...})`. As chaves de
   `props!` mantêm a grafia escrita: use `canEdit => can_edit` quando a
   página espera camelCase, e entregue `error => None::<String>`.
6. Escrita com `create!(Customer { ..form })`, flash com
   `inertia::flash("success", "...")?` e `redirect!(index)`.
7. Rotas com `resource!(customers::{index, store})` dentro de
   `route.middleware(Authenticate).group(...)` quando o mockup tem login.
   Rota atrás de login pede sessão no `compare`: configure
   `servers.app.login` no `.specsfy/servers.json` (uma rota de login de
   desenvolvimento) ou um cabeçalho `Cookie` em `.specsfy/run/app-cookie`.
   Sem isso, o redirecionamento para o login ou a resposta `401` deixam a
   rota `skipped`, com o motivo.
8. Testes em `tests/` com `#[laravel::test]`, `acting_as`,
   `assert_inertia().component(...).has_count(...).equals(...)`. O
   `src/testing.rs` precisa de `.refresh_database()`.
9. `specsfy compare --spec <spec>` compara a aplicação rodando com o
   contrato. A prop `head` que o adaptador acrescenta em toda resposta
   (`adapterProps` da stack no catálogo) e `errors` ficam fora da
   comparação e aparecem na linha `ignored`.

## Variações do mockup no servidor

| Variação | No servidor |
| --- | --- |
| `default` | resposta normal |
| `empty` | `Vec` vazio, serializado como `[]` |
| `error` | `error` com mensagem; `None` quando deu certo |
| `loading` | prop principal ausente; `inertia::defer` omite a prop na primeira resposta |

## O que difere do Laravel em PHP

- Não há Wayfinder: as páginas usam caminhos literais ou URLs geradas no
  servidor com `route!` e repassadas como props.
- O esqueleto declara uma versão mínima de Rust (`rust-version` no
  `Cargo.toml`); um toolchain anterior não compila o exemplo.
- Callbacks de `inertia::defer` rodam depois do handler e não pegam
  variáveis locais emprestadas: capture valores próprios com `async move`.
- Não há Octane nem Composer: o servidor é o binário compilado.

## Exemplo completo

`examples/` traz o recurso `Customers`:

| Arquivo | Papel |
| --- | --- |
| `resources/js/pages/customers/index.tsx` | página |
| `resources/js/components/customer-card.tsx` | componente |
| `resources/js/components/customer-card.stories.tsx` | story |
| `mockup/data/customers.ts` | dados |
| `src/http/handlers/customers.rs` | handler |
| `tests/customers.rs` | teste |
| `src/models/customer.rs`, `database/migrations/…_create_customers_table.rs`, `src/routes/web.rs`, `mockup/routes.json`, `mockup/shared.ts`, `resources/js/types/customers.ts` | apoio |

## Fontes

- [Documentação do Laravel for Rust](https://laravel.com/rust/docs)
- [Testes](https://laravel.com/rust/docs/testing)
- [Migrations](https://laravel.com/rust/docs/migrations)
- [Repositório do framework](https://github.com/laravel/rust-framework)
- [Protocolo Inertia v3](https://inertiajs.com/docs/v3)
- Documentação do Specsfy: `cli/docs/mockup.md` e `cli/docs/backend.md`, no repositório `promovaweb/specsfy`.
