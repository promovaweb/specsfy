# Testes no Ruby on Rails

## Escolha do runner

- **Minitest** (`test/`): padrão do Rails 8, sem gems extras, rápido e integrado
  a `bin/rails test` e execução paralela (`parallelize(workers: :number_of_processors)`).
- **RSpec** (`spec/`): opção comum em projetos existentes com `rspec-rails`.
  Mantenha o runner que o projeto já adota; não misture os dois no mesmo
  repositório.

## Fluxo vermelho-verde

1. Escreva o teste de integração (`ActionDispatch::IntegrationTest` no Minitest
   ou `type: :request` no RSpec) descrevendo status HTTP, props Inertia ou JSON,
   autorização e efeito no banco.
2. Execute apenas o arquivo novo (`bin/rails test test/integration/customers_test.rb`
   ou `bundle exec rspec spec/requests/customers_spec.rb`) e confirme a falha
   pelo motivo esperado (rota ausente, status diferente ou erro de validação).
3. Implemente o código mínimo e repita até passar.
4. Execute a suíte completa antes de encerrar a tarefa.

## Banco isolado

- O Rails usa `RAILS_ENV=test` e a seção `test:` de `config/database.yml`,
  sempre apontando para um banco separado do de desenvolvimento (ex.:
  `app_test`).
- Cada teste roda dentro de uma transação revertida ao final
  (`use_transactional_tests = true`).
- Antes de rodar a suíte, o Rails valida se há migrations pendentes com
  `ActiveRecord::Migration.maintain_test_schema!`.
- Nunca aponte `DATABASE_URL` de produção ou desenvolvimento para o ambiente de
  teste nem rode `db:reset` contra um banco compartilhado.

## Relatório legível por máquina (JUnit XML)

- **Minitest**: adicione `minitest-reporters` ou `minitest-junit` no grupo
  `:test` do `Gemfile` e gere o XML em `tmp/test-results/junit.xml` (por
  exemplo com `MINITEST_REPORTER=JUnitReporter bin/rails test`).
- **RSpec**: adicione `rspec_junit_formatter` no grupo `:test` e execute:
  ```bash
  bundle exec rspec --format progress --format RspecJunitFormatter --out tmp/test-results/junit.xml
  ```
- No Specsfy, o formato correspondente no catálogo é `junit-xml`.

## Cobertura mínima por recurso

- Acesso sem autenticação (redireciona para login ou devolve `401`).
- Acesso de usuário sem permissão ou de outro tenant (`403` ou `404`).
- Payload inválido com erro no campo esperado (`422` ou redirect Inertia com
  `errors`).
- Caminho feliz conferindo resposta, registro persistido e jobs enfileirados
  (`assert_enqueued_with` no Minitest ou `have_enqueued_job` no RSpec).
- Para páginas Inertia, use os helpers oficiais de teste da `inertia_rails`
  (`assert_inertia_component`, `assert_inertia_props` ou `expect(inertia).to render_component(...)`).
