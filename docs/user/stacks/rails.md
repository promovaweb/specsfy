# Specsfy com Ruby on Rails

Esta página completa o [primeiro projeto](../getting-started.md) numa
aplicação Rails com React pelo Inertia (`inertia_rails` com `vite_rails`). O
especialista [Rails](../specialists/rails.md) aprofunda as convenções.

## Sumário

- [Criar o projeto](#criar-o-projeto)
- [Declarar a stack](#declarar-a-stack)
- [Mockup](#mockup)
- [Banco de teste](#banco-de-teste)
- [Testar](#testar)
- [Entregar](#entregar)

## Criar o projeto

O Rails 8.1 aceita Ruby 3.2 ou mais novo, mas o Ruby **3.3.0** falha ao
carregar o `actionview` 8.1 com `SyntaxError`. Use uma versão mais recente,
como a 3.4, e confira antes de gerar o projeto:

```bash
rails new loja
cd loja
bundle add inertia_rails
bin/rails generate inertia:install
```

O gerador do Inertia instala o `vite_rails` quando ele falta, configura
`sourceCodeDir` em `config/vite.json` (hoje `app/javascript`) e pergunta o
framework da interface: escolha React, TypeScript e Tailwind.

## Declarar a stack

O `Gemfile` com `rails` basta para a detecção. Para declarar:

```bash
specsfy install --project .
specsfy project init --mvp skipped --backend rails --frontend inertia-react --project .
specsfy project show --project .
```

## Mockup

As páginas seguem o `sourceCodeDir` declarado em `config/vite.json`: no
gerador atual ficam em `app/javascript/pages/` e os componentes em
`app/javascript/components/` (ou `app/frontend/` quando o projeto configurar
esse diretório). O mockup usa o mesmo protocolo do Inertia, então as páginas
aprovadas recebem depois as props do controller sem reescrita:

```bash
specsfy mockup init --project .
npm install
```

No servidor, a página é o caminho do arquivo dentro da pasta de páginas
(`app/javascript/pages/`):
`render inertia: 'customers/index', props: { customers: ... }`. Quando criar ou
alterar componente em `app/javascript/components/`, gere e aprove a story
(`specsfy storybook scaffold` e `specsfy storybook approve`) antes de
`specsfy mockup approve`.

## Banco de teste

O `config/database.yml` precisa de um bloco `test` com banco próprio, cujo
nome tenha a palavra `test` separada (`loja_test`) e seja diferente do `development`. Os bancos que o
`rails new` gera (`storage/test.sqlite3` no SQLite, `<app>_test` no
PostgreSQL) já atendem. O Rails mescla o `DATABASE_URL` no ambiente atual,
inclusive no de teste: se essa variável existir no terminal ou no `.env`, ela
também precisa apontar para um banco de teste.

```bash
specsfy gate database --project .
```

`rails db:drop`, `db:reset`, `db:setup`, `db:purge`, `db:truncate_all` e
`db:schema:load` fora do ambiente de teste são sempre recusados.

## Testar

O `specsfy test` usa o runner do projeto: RSpec quando `rspec-rails` está no
`Gemfile`, senão `bin/rails test` (Minitest). Marque cada caso com
`# SPECSFY: US-001 FR-001 AC-001`.

```bash
specsfy test --project .
```

Uma tarefa `[MIGRATION]` aplica e confere a migration no banco de teste:

```bash
bin/rails db:migrate RAILS_ENV=test
bin/rails db:migrate:status RAILS_ENV=test
```

## Entregar

Com o servidor no ar, compare a rota com o mockup aprovado:

```bash
bin/rails server
specsfy compare --route /boas-vindas --url http://127.0.0.1:3000 --project .
```

A comparação sem diferenças de página, nomes e tipos das props é a condição
para o Delivery Gate. O [deploy](../deploy.md) em Docker Swarm usa o runtime
`rails`.
