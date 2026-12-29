# Padrões e referências Ruby on Rails

Consulte sempre `Gemfile.lock` e `config/application.rb` do projeto para
confirmar a versão instalada de `rails`, `inertia_rails`, `vite_rails` e do
adaptador de banco antes de usar qualquer API.

## Estrutura do projeto

| Caminho | Responsabilidade |
| --- | --- |
| `app/controllers/` | Controllers RESTful curtos (autenticação, autorização, strong params e resposta) |
| `app/models/` | Models Active Record, concerns, validações, escopos e objetos de domínio |
| `app/jobs/` | Jobs Active Job executados pelo Solid Queue |
| `app/mailers/` | Mailers assíncronos (`deliver_later`) |
| `app/frontend/` | Frontend React com `vite_rails`: `pages/`, `components/`, `types/`, `entrypoints/` |
| `config/routes.rb` | Rotas RESTful e healthcheck `/up` |
| `config/database.yml` | Banco principal e bancos auxiliares (`queue`, `cache`, `cable`) |
| `config/queue.yml` / `config/recurring.yml` | Filas, workers e tarefas recorrentes do Solid Queue |
| `config/cache.yml` | Armazenamento e limites do Solid Cache |
| `db/migrate/` e `db/schema.rb` | Migrations reversíveis e schema canônico |
| `test/` ou `spec/` | Suíte Minitest (padrão Rails) ou RSpec |

## Regras por superfície

### Controllers e strong params

- Use `params.expect(customer: [:name, :email, :status])` no Rails 8 para
  rejeitar payloads malformados com `400 Bad Request` em vez de erro 500.
- Em projetos que ainda adotam `params.require(:customer).permit(...)`, mantenha
  a consistência do arquivo ou migre com cobertura de teste.
- Mantenha controllers magros: nunca abra transações longas nem encadeie
  múltiplas regras de negócio no controller; extraia para um método de model
  ou objeto de serviço/domínio em `app/models/<recurso>/`.

### Autenticação e autorização

- A autenticação gerada (`bin/rails generate authentication`) cria `Session`,
  `User`, `Current`, `Authentication` concern e `PasswordsController`.
- Use `allow_unauthenticated_access only: [...]` apenas nas rotas públicas
  necessárias; o padrão deve ser exigir sessão autenticada.
- Escopo de autorização por conta ou usuário: carregue registros a partir da
  associação (`Current.user.account.customers.find(params[:id])`) e responda
  `404` quando o registro pertencer a outro tenant.

### Active Record e migrations

- Toda tabela nova tem `null: false` nos campos obrigatórios, `foreign_key: true`
  em referências e índice único no banco para toda validação `validates :..., uniqueness: true`.
- Migrations devem ser reversíveis (`def change` ou `up`/`down`). Nunca altere
  uma migration já aplicada em ambiente compartilhado.
- Para tabelas grandes em produção no PostgreSQL, adicione índices com
  `disable_ddl_transaction!` e `algorithm: :concurrently`, e valide
  constraints em duas etapas (`validate: false` seguido de `validate_foreign_key`).
- Evite callbacks de model com efeitos externos (e-mail, webhook, chamada HTTP).
  Prefira disparar jobs explicitamente na operação de domínio.

### Solid Queue e Solid Cache

- Solid Queue roda sobre o banco relacional usando `SKIP LOCKED`, sem precisar
  de Redis para filas ou tarefas recorrentes (`config/recurring.yml`).
- Jobs devem ser idempotentes, receber IDs ou primitivos (evitar objetos
  voláteis) e declarar política de retry (`retry_on` / `discard_on`).
- No Rails 8, `ActiveJob` enfileira após o commit da transação por padrão
  (`enqueue_after_transaction_commit = :default`); confirme a opção em
  `config/application.rb` antes de chamar `perform_later` dentro de transações.
- Solid Cache armazena cache em disco via banco relacional com expiração por
  tamanho e idade (`config/cache.yml`). Use chaves versionadas por tenant e
  recurso (`["v1", account.id, customer.cache_key_with_version]`).
- Troque para Redis/Sidekiq apenas quando a carga medida de throughput de fila
  ou latência sub-milissegundo justificar a infraestrutura extra.

### Segurança e desempenho

- Execute `bin/brakeman --no-pager` antes de concluir alterações em controllers,
  queries ou templates.
- Nunca interpole entrada de usuário em `where("email = '#{email}'")` ou
  `order(params[:sort])`; use placeholders (`where(email: email)`) e lista
  branca para ordenação.
- Configure `config.force_ssl = true` e `assume_ssl` atrás de proxy reverso em
  produção, e mantenha CSP e proteção CSRF (`protect_from_forgery`) ativas.
- Comandos `bin/rails db:prepare` preparam o banco sem apagar dados existentes.

## Comandos

| Finalidade | Comando |
| --- | --- |
| Servidor de desenvolvimento | `bin/rails server` (ou `bin/dev` com Vite + Solid Queue) |
| Testes (Minitest) | `bin/rails test` |
| Testes (RSpec) | `bundle exec rspec` |
| Migrations | `bin/rails db:migrate` e `bin/rails db:migrate:status` |
| Rotas | `bin/rails routes` |
| Auditoria estática | `bin/brakeman --no-pager` |
| Saúde da aplicação | `GET /up` (rota padrão do Rails 8) |

## Deploy

O Rails 8 traz suporte nativo ao **Kamal** (`config/deploy.yml`), empacotando
a aplicação em container Docker com healthcheck `/up` e sem downtime. Em
projetos do Specsfy que publicam em Docker Swarm, use a skill `specsfy-deploy`
e `specsfy-specialist-delivery`, separando web, worker (`bin/jobs`) e
migrations no rollout.

## Fontes oficiais

- [Ruby on Rails Guides](https://guides.rubyonrails.org/)
- [Active Record Migrations](https://guides.rubyonrails.org/active_record_migrations.html)
- [Active Record Query Interface](https://guides.rubyonrails.org/active_record_querying.html)
- [Action Controller Overview (Strong Parameters)](https://guides.rubyonrails.org/action_controller_overview.html)
- [Securing Rails Applications](https://guides.rubyonrails.org/security.html)
- [Testing Rails Applications](https://guides.rubyonrails.org/testing.html)
- [Solid Queue](https://github.com/rails/solid_queue)
- [Solid Cache](https://github.com/rails/solid_cache)
- [Inertia Rails](https://inertia-rails.dev/)
- [Vite Ruby / vite_rails](https://vite-ruby.netlify.app/)
- [Brakeman](https://brakemanscanner.org/docs/)
- [Kamal](https://kamal-deploy.org/docs/)
