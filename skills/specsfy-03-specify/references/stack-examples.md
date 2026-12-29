# Exemplos por stack (`stack.backend`)

Consulte o bloco correspondente ao `stack.backend` declarado em `.specsfy/project.json`
(`specsfy project show --json` e `stack.paths`) ao preencher `Spec.md` e `Tasks.md`. O template
principal permanece neutro; esta referência traz os caminhos, comandos de teste,
migrations e exigências de runtime de cada stack.

## `laravel-php`

- **Runtime e deploy:** em aplicação Laravel em PHP, Laravel Octane com Open Swoole
  e `laravel/octane` são obrigatórios. Registre `--server=swoole`, o healthcheck
  (`/up`) e o reload dos workers persistentes. Se houver pendência de stack no setup,
  planeje instalação e configuração como pré-condição do deploy.
- **Interface:** React + Inertia em `resources/js/pages/` e `resources/js/components/`.
  Para Laravel com React, shadcn/ui e ReUI são obrigatórios: escolha as primitives
  shadcn/ui e as composições ReUI gratuitas `@reui/c-*` desta entrega. Se o setup
  registrou pendência de stack para a dupla, planeje a instalação como pré-condição
  do deploy.
- **Testes:** `php artisan test` (Pest ou PHPUnit) em `tests/Feature/` e `tests/Unit/`.
- **Migrations:** `database/migrations/<timestamp>_<acao>.php`, aplicadas com
  `php artisan migrate --env=testing` e conferidas com `php artisan migrate:status --env=testing`.

## `laravel-go` e `laravel-rust`

- **Runtime e deploy:** registre o binário compilado, o healthcheck (`/up`) e os
  processos `queue:work` e `schedule:run`. Octane não se aplica.
- **Interface:** React + Inertia em `resources/js/pages/` e `resources/js/components/`.
- **Testes:** `go test ./...` (`laravel-go`) ou `cargo test` (`laravel-rust`).
- **Migrations:** `go run . migrate` / `cargo run -- migrate` no banco de teste.

## `cloudflare-workers`

- **Runtime e deploy:** Worker executado pelo `cf` CLI e `@cloudflare/vite-plugin`,
  bindings em `cloudflare.config.ts` (D1, KV, R2, Queues, Durable Objects).
- **Interface:** SPA React + Vite em `src/pages/` e `src/components/`, consumindo
  API JSON do Worker (sem `@inertiajs/react`).
- **Testes:** `npx vitest run` (ou `npm test`) com `@cloudflare/vitest-plugin`.
- **Migrations:** arquivos SQL em `migrations/`, aplicados localmente com
  `npx cf d1 migrations apply <id> --local --dir migrations` e conferidos com
  `npx cf d1 migrations list <id> --local --dir migrations`.

## `rails`

- **Runtime e deploy:** `bin/rails server`, healthcheck `/up`, jobs em `bin/jobs start`.
- **Interface:** React + Inertia (`inertia_rails` + `vite_rails`) em `app/frontend/pages/`
  ou `app/javascript/pages/` (conforme `sourceCodeDir` de `config/vite.json`).
- **Testes:** `bundle exec rspec` ou `bin/rails test`.
- **Migrations:** `db/migrate/`, aplicadas com `RAILS_ENV=test bin/rails db:migrate` e
  conferidas com `RAILS_ENV=test bin/rails db:migrate:status`.

## `go`, `rust`, `bun`, `nestjs`, `nextjs`, `fastapi` e `django`

- **Interface:** use as pastas devolvidas por `specsfy project show --json`
  (`src/pages/` e `src/components/` em SPAs Vite; `web/src/` ou `frontend/src/`
  quando a interface vive separada; `app/` no Next.js; `app/routes/` no React Router;
  `src/routes/` no TanStack Start).
- **Testes:** use `stack.commands.test` quando declarado ou o runner nativo da stack
  (`go test ./...`, `cargo test`, `bun test`, `npx vitest run`, `pytest`, `manage.py test`).
- **Migrations:** use o diretório versionado da stack (`migrations/`, `prisma/migrations/`,
  `alembic/versions/`, `<app>/migrations/`) sempre contra o banco de teste local.
