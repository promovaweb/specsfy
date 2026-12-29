# Laravel em PHP no fluxo mockup-first

Esta referência cobre a fase `backend` do fluxo `mockup-first` do Specsfy
numa aplicação Laravel em PHP com Inertia, React e Tailwind. O mockup já
aprovado fixou páginas, componentes, dados e variações; o servidor assume
as mesmas props sem reescrever as páginas.

## Valores da stack no catálogo

O campo `v2` da entrada `specsfy-specialist-laravel` em
`specialists/catalog.json` informa ao binário como subir e testar a
aplicação:

| Campo | Valor |
| --- | --- |
| `backend` | `laravel-php` |
| `server` | `php artisan serve --host={host} --port={port}` |
| `pages` | `resources/js/pages` |
| `adapter` | `inertiajs/inertia-laravel` |
| `test` | `php artisan test` |

O `specsfy serve` usa `server` nas fases `backend` e `delivered`. Em
produção o runtime continua sendo o Octane com Open Swoole, como manda o
contrato de runtime; o `artisan serve` serve só ao desenvolvimento e ao
`compare`.

## O que já existe quando a fase começa

| Arquivo | Papel |
| --- | --- |
| `resources/js/pages/<recurso>/*.tsx` | páginas Inertia definitivas, usadas pelo mockup e pelo servidor |
| `resources/js/components/*.tsx` e `*.stories.tsx` | componentes de domínio com as stories aprovadas |
| `resources/js/types/<recurso>.ts` | tipos das props (`…Props`) |
| `mockup/routes.json` | rotas, página, módulo de dados, variações e ações de escrita |
| `mockup/data/<recurso>.ts` | dados falsos com Faker e semente fixa, uma função por rota |

Nenhum desses arquivos muda na fase `backend`, salvo correção registrada
como sugestão do mockup.

## Passo a passo

1. `specsfy backend contract <spec>` mostra, por rota, a página e o mapa
   plano das props (`customers[].createdAt: string`, `error: null | string`)
   e as ações de escrita com os campos validados.
2. Crie model, migration e factory com `php artisan make:model <Nome> -mf
   --no-interaction`. Os nomes de coluna seguem o banco (`created_at`); a
   conversão para as chaves do contrato fica num método do model, como
   `toPageProps()`, ou num API Resource.
3. Crie o Form Request com os mesmos campos do formulário do mockup e as
   regras de validação. O Inertia devolve os erros por campo em `errors`, a
   mesma chave que o mockup preenche a partir de `actions[].errors`.
4. No controller, `Inertia::render('<recurso>/index', [...])` com a mesma
   página e as mesmas chaves do contrato. Sempre entregue as chaves que a
   página lê, inclusive `error => null` e os filtros normalizados.
5. Ações de escrita respondem com redirecionamento (`to_route(...)`); o
   Inertia transforma `PUT`, `PATCH` e `DELETE` em `303`. O flash usa
   `Inertia::flash('success', '...')`, como declarado em `actions[].flash`.
6. Registre as rotas com os caminhos de `mockup/routes.json`
   (`Route::resource('customers', CustomerController::class)`) sob o
   middleware de autenticação aplicável. Rota atrás de login pede sessão
   no `compare`: configure `servers.app.login` no `.specsfy/servers.json`
   (uma rota de login de desenvolvimento, só no ambiente `local`) ou um
   cabeçalho `Cookie` em `.specsfy/run/app-cookie`. Sem isso, o
   redirecionamento para o login deixa a rota `skipped`, com o motivo.
7. Teste com Pest e `assertInertia`: componente, chaves e tipos. Use
   `RefreshDatabase` quando os testes rodam em SQLite em memória e
   `DatabaseTransactions` em qualquer outro banco.
8. `specsfy compare --spec <spec>` pede cada rota à aplicação como visita
   Inertia e lista chave faltando, chave sobrando ou tipo diferente. `errors`
   e as props compartilhadas ficam fora da comparação, e os tipos que a
   página declara valem em profundidade. O gate de entrega exige todas as
   rotas da spec sem diferença.

## Variações do mockup no servidor

| Variação | No servidor |
| --- | --- |
| `default` | resposta normal com registros |
| `empty` | consulta sem registros: lista vazia, nunca `null` |
| `error` | `error` com mensagem; o servidor entrega `null` quando deu certo |
| `loading` | a prop principal ausente; no servidor, `Inertia::defer()` ou recarga parcial (`only`) produzem o mesmo estado |

A página trata a prop ausente (`undefined`) como carregando. Prop adiada
precisa de esqueleto animado.

## Exemplo completo

`examples/` traz o recurso `Customers` com os seis arquivos exigidos e os
complementares:

| Arquivo | Papel |
| --- | --- |
| `resources/js/pages/customers/index.tsx` | página |
| `resources/js/components/customer-card.tsx` | componente |
| `resources/js/components/customer-card.stories.tsx` | story |
| `mockup/data/customers.ts` | dados |
| `app/Http/Controllers/CustomerController.php` | controller |
| `tests/Feature/CustomerTest.php` | teste |
| `app/Models/Customer.php`, `app/Enums/CustomerStatus.php`, `app/Http/Requests/CustomerRequest.php`, `database/migrations/…_create_customers_table.php`, `database/factories/CustomerFactory.php`, `routes/web.php`, `mockup/routes.json`, `mockup/shared.ts`, `resources/js/types/customers.ts` | apoio |

## Fontes

- [Inertia para Laravel](https://inertiajs.com/docs/v3)
- [Respostas e redirecionamentos do Inertia](https://inertiajs.com/redirects)
- [Testes de página Inertia](https://inertiajs.com/testing)
- [Form Requests](https://laravel.com/docs/validation#form-request-validation)
- [Testes de banco](https://laravel.com/docs/database-testing)
- Documentação do Specsfy: `docs/mockup.md` e `docs/backend.md`, no repositório `promovaweb/specsfy-cli`.
