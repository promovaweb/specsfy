# Ruby on Rails

O especialista Ruby on Rails orienta aplicações Rails 8 com React entregue por
Inertia (`inertia_rails` e `vite_rails` em `app/frontend/`) como padrão, e
modo API + SPA como alternativa. Ele cobre Active Record, migrations
reversíveis, strong params, autenticação gerada, Solid Queue, Solid Cache,
testes com Minitest ou RSpec e auditoria estática com Brakeman.

## Quando usar

- O projeto tem `Gemfile` com `rails` e `bin/rails`.
- A tarefa cria ou altera controllers, models Active Record, migrations, jobs
  do Solid Queue, cache do Solid Cache ou rotas em `config/routes.rb`.
- A tarefa entrega páginas React em `app/frontend/pages/` via `inertia_rails`
  ou endpoints JSON para uma SPA React.
- Você precisa revisar N+1, segurança de strong params ou isolamento de testes.

Composição de componentes e hooks React sem vínculo com o Rails fica com o
especialista React. O protocolo Inertia no cliente (`useForm`, layouts
persistentes) fica com o especialista Inertia.

## Como ele trabalha

1. Confirma em `Gemfile.lock` e `config/application.rb` a versão do Rails, se
   o projeto usa Inertia com `vite_rails` ou `--api`, o banco em
   `config/database.yml` e se a suíte usa Minitest ou RSpec.
2. Mapeia a rota RESTful, o controller curto, `params.expect(...)`, a
   autorização por dono/tenant e o contrato de props ou JSON.
3. Planeja migrations reversíveis e seguras para produção, com `null: false`,
   chaves estrangeiras e índices.
4. Escreve primeiro o teste de integração ou request spec, confirma a falha em
   vermelho e implementa model, controller e job.
5. Confere consultas contra N+1 (`includes`, `preload`, `strict_loading`) e
   enfileiramento de jobs no Solid Queue após commit.
6. Executa a suíte de testes (`bin/rails test` ou `bundle exec rspec`),
   `bin/brakeman --no-pager` e a checagem de tipos do frontend.
7. Registra o impacto operacional de migrations, filas, cache e deploy (Kamal
   ou Docker Swarm).

## Padrões aplicados

- Controllers RESTful focados nas sete ações padrão; operações extras viram
  recursos aninhados.
- Entrada filtrada com `params.expect(...)` no Rails 8, nunca `params` bruto
  ou `permit!`.
- Autenticação gerada do Rails 8 (`Current.session`, `has_secure_password`)
  combinada com autorização explícita por recurso e tenant.
- Solid Queue para filas e tarefas recorrentes e Solid Cache para cache, sem
  adicionar Redis enquanto o banco relacional atender a carga.
- Migrations reversíveis com índices e restrições no banco acompanhando toda
  validação de unicidade.
- Páginas React em `app/frontend/pages/` servidas com `inertia_rails` e
  `vite_rails`, serializando apenas os campos permitidos nas props.

## Erros que ele evita

- Atribuição em massa com `permit!` ou `params` sem filtro.
- Consultas N+1 em listagens ou serialização de associações.
- Jobs enfileirados antes do commit da transação, causando `RecordNotFound` no
  worker.
- Uso de `default_scope` para filtrar tenant ou registros ativos.
- Edição de migration já aplicada em ambiente compartilhado.

## Como conferir o resultado

- `bin/rails test` (ou `bundle exec rspec`) passa após observar o teste novo em
  vermelho, cobrindo acesso sem login, outro tenant, payload inválido e caminho
  feliz.
- `bin/brakeman --no-pager` não reporta novos alertas.
- `bin/rails db:migrate:status` e `db/schema.rb` estão consistentes.
- `bin/rails routes` e o typecheck do frontend em `app/frontend/` conferem com
  o contrato da spec.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-rails --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [Inertia](inertia.md) cuida do protocolo X-Inertia no cliente, `useForm` e
  layouts persistentes.
- [React](react.md) cuida dos componentes, hooks e estado em `app/frontend/`.
- [PostgreSQL](postgres.md) cuida de índices avançados e planos de consulta.
- [Segurança de Aplicações](application-security.md) aprofunda autenticação,
  autorização e proteção contra ameaças.
- [Modelagem](modeling.md) define entidades, invariantes e ciclos de vida.
- [Entrega](delivery.md) cuida de imagens Docker, Docker Swarm e CI/CD.
- [Testes](testing.md) cobre Playwright E2E e Vitest para componentes React.
- [Mockup Data](mockup-data.md) fixa o contrato de props do mockup.

## Referência técnica

As instruções completas que o agente segue estão no
[SKILL.md do especialista](../../../specialists/specsfy-specialist-rails/SKILL.md),
com detalhes de padrões, integração React e testes na pasta `references/`.
