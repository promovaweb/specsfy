---
name: specsfy-specialist-rails
description: "Implementar, revisar e operar aplicações Ruby on Rails 8 com React via Inertia (inertia_rails e vite_rails em app/frontend/) como padrão ou API JSON + SPA, Active Record, migrations reversíveis, strong params, autenticação gerada, Solid Queue, Solid Cache, testes com Minitest ou RSpec e auditoria com Brakeman. Use quando o projeto tem Gemfile com rails e bin/rails e a tarefa toca controllers, models, migrations, jobs, rotas ou entrega de telas React. Não use para componentes React puros sem fronteira Rails: use specsfy-specialist-react. Para protocolo Inertia no cliente use specsfy-specialist-inertia; para SQL avançado ou índices Postgres use specsfy-specialist-postgres."
---

# Ruby on Rails

Oriente a aplicação pela versão real de `rails`, `inertia_rails` e `vite_rails`
travada em `Gemfile.lock` e pelas convenções já presentes em `app/`, `config/`
e `db/`. O padrão recomendado para entregar React no Rails é Inertia com
`inertia_rails` e `vite_rails` em `app/frontend/`; API JSON com SPA React
separada entra quando há múltiplos clientes independentes (mobile, parceiros)
ou deploy desacoplado do frontend.

## Quando usar

| Situação | Abra |
| --- | --- |
| Controller, model Active Record, migration, strong params, autenticação gerada, Solid Queue, Solid Cache ou deploy | [references/standards.md](references/standards.md) |
| Entrega de páginas React por Inertia (`inertia_rails` + `vite_rails`) ou modo API + SPA, props, sessão, CSRF e Storybook | [references/react.md](references/react.md) |
| Testes Minitest ou RSpec, banco de teste isolado, relatório JUnit e fluxo vermelho-verde | [references/testing.md](references/testing.md) |

Não use para:

- Composição de hooks, estado e acessibilidade React sem vínculo com o
  servidor Rails. Use `specsfy-specialist-react`.
- Protocolo Inertia no cliente (`useForm`, layouts persistentes, recarga
  parcial e `mockup/routes.json`). Use `specsfy-specialist-inertia`; a
  entrega das props pelo controller Rails fica aqui.
- Modelagem profunda de schema, planos `EXPLAIN` ou índices PostgreSQL. Use
  `specsfy-specialist-postgres` e aplique o resultado nas migrations.
- Modelagem de ameaças ou revisão de segurança como tema principal. Combine
  com `specsfy-specialist-application-security`.

Combine com `specsfy-specialist-inertia` e `specsfy-specialist-react` sempre
que a tarefa criar ou alterar uma página em `app/frontend/pages/`.

## No Specsfy

1. **Fonte de entrada por fase**
   - Em `specsfy-02-backlog`, leia o item em `specs/backlog/` e registre ali
     as decisões e sinais do especialista, além das dúvidas abertas.
   - Em `specsfy-03-specify` e `specsfy-04-validate`, use a
     spec aberta e devolva a conclusão à seção trabalhada pela fase.
   - Em `specsfy-05-tasks`, ajude a sugerir e sincronizar especialistas e modos
     entre o cabeçalho, a seção 8 e as tarefas. Só essa fase escreve a seção 14.
   - Em `specsfy-06-implement`, limite-se à tarefa indicada e ao passo carregado.

   Nas fases com spec, leia a spec aberta indicada pela skill chamadora ou
   localizada por `specsfy status`. Consulte a linha `| Especialistas |`,
   a subseção `#### Especialistas` em `### 8. Plano técnico` e a seção
   pertinente à fase.
   Leia também `.specsfy/STACK.md` e
   `.specsfy/RULES.md` e, quando a tarefa tocar banco ou tela,
   `.specsfy/DATABASE.md` e `INTERFACE.md`.
2. Siga o modo indicado na spec ou na tarefa, no formato
   `Especialista: specsfy-specialist-rails`. O especialista tem um modo só.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre controllers,
   models, migrations (`db/migrate/`), jobs do Solid Queue e o modo de entrega
   React (Inertia em `app/frontend/pages/` ou API + SPA) em `### 8. Plano técnico`,
   e os payloads/props em `### 10. Interfaces e contratos`.

## Fluxo

1. Ler [references/standards.md](references/standards.md), `Gemfile`,
   `Gemfile.lock` e `config/application.rb` para confirmar a versão do Rails,
   se o app usa `inertia_rails` + `vite_rails` ou `--api`, qual banco está em
   `config/database.yml` e se a suíte usa Minitest (`test/`) ou RSpec (`spec/`).
2. Mapear a rota em `config/routes.rb`, o controller RESTful, a política de
   autorização, os `params.expect(...)` (ou `params.require(...).permit(...)`)
   e o contrato de props ou JSON descrito em [references/react.md](references/react.md).
3. Quando a tarefa alterar tabela, coluna ou índice, planejar a migration
   reversível e segura para deploy sem parada (evitar lock longo, adicionar
   índice concorrentemente no Postgres quando aplicável) e manter `db/schema.rb`
   ou `db/structure.sql` coerente.
4. Escrever primeiro o teste de integração/sistema (ou request spec no RSpec)
   seguindo [references/testing.md](references/testing.md), observar a falha
   em vermelho pelo motivo esperado e só então implementar model, controller,
   job e entrega Inertia/JSON.
5. Verificar consultas Active Record contra N+1 (`includes`, `preload`,
   `strict_loading`), escopo por conta/tenant e enfileiramento no Solid Queue
   fora de transações abertas (`enqueue_after_transaction_commit`).
6. Rodar a suíte de testes (`bin/rails test` ou `bundle exec rspec`),
   `bin/brakeman --no-pager` e o linter configurado (`bin/rubocop` se
   instalado), além da checagem de tipos do frontend (`npm run check` ou
   `tsc --noEmit`).
7. Registrar impactos operacionais: novas migrations, filas do Solid Queue,
   chaves de cache do Solid Cache e variáveis de ambiente exigidas no deploy
   (Kamal ou Docker Swarm).

## Padrões

- Usar rotas RESTful em `config/routes.rb` e controllers focados nas sete
  ações padrão (`index`, `show`, `new`, `create`, `edit`, `update`, `destroy`);
  ações extras viram recursos aninhados (`resources :publications, only: [:create, :destroy]`).
- Filtrar toda entrada com `params.expect(...)` no Rails 8 (ou
  `params.require(...).permit(...)` quando o projeto mantiver a forma clássica);
  nunca passar `params` bruto nem `permit!` para criação ou atualização.
- Manter a lógica de negócio e invariantes nos models, concerns ou objetos de
  domínio em `app/models/`; controllers apenas autenticam, autorizam,
  orquestram a chamada e devolvem `render inertia:`, `redirect_to` ou `render json:`.
- Usar a autenticação gerada do Rails 8 (`bin/rails generate authentication`,
  `Current.session`, `has_secure_password`, cookies `httponly` e `same_site: :lax`)
  como linha base; adicionar Devise ou Omniauth só quando houver requisito
  explícito de provedores externos ou fluxos que o gerador não cobre.
- Autorizar cada ação por recurso e dono/tenant (por exemplo com Pundit ou
  checagem explícita escopada em `Current.user` / `Current.account`); nunca
  confiar apenas em `before_action :require_authentication`.
- Escrever migrations reversíveis (`change` quando o Rails consegue reverter,
  ou `up`/`down` explícitos) com `null: false`, chaves estrangeiras
  (`foreign_key: true`) e índices para colunas de busca e unicidade.
- Preferir Solid Queue para jobs assíncronos e Solid Cache para cache em
  Rails 8 quando o volume couber no banco relacional, evitando adicionar Redis
  sem necessidade comprovada; trocar para Sidekiq/Redis quando a taxa de jobs
  por segundo ou latência de fila exigir memória dedicada.
- Eliminar N+1 com `includes`/`preload`/`eager_load` e ativar `strict_loading`
  em escopos críticos; paginar toda listagem com ordenação determinística.
- Em respostas Inertia após `POST`, `PATCH`, `PUT` ou `DELETE`, responder com
  redirect (`303 See Other` em `PATCH`/`PUT`/`DELETE`) e flash de sessão; em
  erro de validação, redirecionar de volta com `inertia: { errors: ... }` ou
  renderizar o formulário com status `422`.
- Em projetos com Kamal (`config/deploy.yml`), manter o healthcheck `/up`
  ativo e segredos fora do Git (`.kamal/secrets` ou cofre do ambiente); no
  Specsfy, Docker Swarm via `specsfy-deploy` continua disponível como opção.

## Antipadrões

- Usar `update(params[:customer])` ou `permit!` no controller: abre atribuição
  em massa de colunas sensíveis como `role`, `admin` ou `account_id`.
- Chamar associações dentro de um loop ou serializador (`customer.orders.count`)
  sem `includes` ou `counter_cache`: gera N+1 em produção.
- Rodar `ActiveJob` dentro de uma transação sem `after_commit` (ou depender de
  estado ainda não gravado): o worker do Solid Queue lê antes do commit e falha
  com `ActiveRecord::RecordNotFound`.
- Editar migration já executada em ambiente compartilhado ou misturar backfill
  de milhões de linhas dentro da mesma transação de DDL: trava a tabela e
  impede rollback limpo.
- Usar `default_scope` em models Active Record para esconder registros ou
  filtrar tenant: vaza em `unscoped`, associações e migrations.
- Espalhar `Rails.env.production?` no código de domínio em vez de configurar
  por ambiente em `config/environments/` ou `Rails.application.credentials`.

## Validação

- Executar `bin/rails test` (ou `bundle exec rspec`) após observar o teste novo
  em vermelho; conferir saída zero e ausência de testes pulados sem motivo.
- Para cada endpoint alterado: cobrir requisição não autenticada, usuário de
  outro tenant/sem permissão, payload inválido com erro no campo esperado e
  caminho feliz conferindo status HTTP, flash/props ou JSON e estado no banco.
- Executar `bin/brakeman --no-pager` e confirmar zero alertas novos de SQL
  injection, atribuição em massa ou XSS.
- Conferir `bin/rails db:migrate:status` sem migrations pendentes inesperadas
  e revisar o diff de `db/schema.rb` (ou `db/structure.sql`).
- Conferir `bin/rails routes` nas rotas alteradas e verificar o build/typecheck
  do frontend em `app/frontend/`.
- Não declarar o recurso seguro, livre de N+1 ou pronto para produção sem a
  saída real dos testes, do Brakeman e da conferência de queries.

## Skills relacionadas

- `specsfy-specialist-inertia` para o protocolo X-Inertia no cliente,
  `useForm`, layouts persistentes e `mockup/routes.json`.
- `specsfy-specialist-react` para componentes, hooks e estado em
  `app/frontend/`.
- `specsfy-specialist-postgres` para índices avançados, `EXPLAIN (ANALYZE, BUFFERS)`
  e tuning do PostgreSQL usado pelo Active Record.
- `specsfy-specialist-application-security` para revisão aprofundada de
  autenticação, autorização, upload e segredos.
- `specsfy-specialist-modeling` para entidades, invariantes e ciclo de vida
  antes de gerar models e migrations.
- `specsfy-specialist-delivery` para imagem Docker, deploy em Docker Swarm ou
  pipeline de CI/CD.
- `specsfy-specialist-testing` para E2E no navegador com Playwright e testes de
  componentes React com Vitest.
- `specsfy-specialist-mockup-data` para o contrato de props dos dados falsos
  do mockup que o controller Rails entrega via Inertia.

Consulte [references/standards.md](references/standards.md) para estrutura,
Active Record, Solid Queue, Solid Cache, segurança e fontes oficiais;
[references/react.md](references/react.md) para Inertia com `vite_rails` e
alternativa API + SPA; e [references/testing.md](references/testing.md) para
Minitest, RSpec, JUnit e banco isolado.
