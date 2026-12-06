# Laravel for Rust

O especialista Laravel for Rust orienta o agente em aplicações que usam
o crate `laravel-rust`. Ele cobre rotas, handlers, persistência,
autorização, filas e testes. O setup instala esse especialista quando
detecta o crate e registra `Laravel for Rust` em `.specsfy/STACK.md`.

## Quando usar

- O `Cargo.toml` depende de `laravel-rust` e a mudança envolve rotas,
  handlers, validação, autorização, models ou migrations.
- Você precisa alterar filas, workflows, eventos, agendamento ou testes.
- Você quer revisar a ligação entre uma rota e uma página Inertia.

Se o projeto usa Laravel em PHP, consulte o guia [Laravel](laravel.md).
Para aplicações Rust sem `laravel-rust`, siga as convenções do projeto.
A escolha de índices e planos de consulta fica com [PostgreSQL](postgres.md).

## Como ele trabalha

1. Lê o `AGENTS.md` e confere no `Cargo.toml` a restrição de versão de
   `laravel-rust`, a versão do Rust e as features habilitadas, como
   os drivers de banco. O `Cargo.lock` informa a versão resolvida do crate.
2. Consulta a documentação do crate instalado. Se o projeto tiver as
   skills oficiais em `.agents/skills/`, carrega a skill do assunto,
   como `testing-laravel-rust-apps` para testes.
3. Registra decisões e dúvidas no backlog. Na especificação e na validação,
   devolve as conclusões à seção da spec que está em revisão.
4. No planejamento, sincroniza o especialista entre o cabeçalho, a seção 8
   e as tarefas. Usa `Especialista: specsfy-specialist-laravel-rust`, pois
   a skill tem um único modo.
5. Na implementação, lê `.specsfy/STACK.md` e `.specsfy/RULES.md` e trabalha
   na tarefa indicada. Para dados persistidos, consulta `.specsfy/DATABASE.md`.

## Aplicação Laravel for Rust

1. Confere a configuração em `src/app.rs` e lê rotas, handlers, models e
   testes do recurso que vai mudar.
2. Define a entrada tipada e quem pode fazer a ação. Na policy, confere
   a permissão sobre o registro que a requisição tenta acessar.
3. Escreve o teste de feature em `tests/` com `#[laravel::test]`. Depois da
   falha esperada, implementa a menor mudança que faz o teste passar.

## Documentação do crate

Se o projeto veio do esqueleto oficial, use o localizador em
`.agents/skills/writing-laravel-rust-apps/scripts/docs-path.sh`. Você também
pode obter o caminho pelo Cargo:

```bash
cargo metadata --format-version 1 --offline
```

Na saída, procure em `packages` a entrada de `laravel-rust` que está fora
de `workspace_members`. Leia `docs/documentation.md` no diretório do
`manifest_path` para encontrar o guia da API.

## Filas, workflows e agendamento

O deploy gera o binário com `cargo build --release`. O servidor HTTP, o
worker `queue:work` e o agendador `schedule:run` usam esse binário.
O especialista confere no deploy e no healthcheck o processo que atende
o tráfego e verifica a execução da fila e da agenda.

## O que fica registrado no projeto

- Cada módulo novo recebe uma declaração `mod` em `src/lib.rs` ou no
  `mod.rs` do diretório para entrar na compilação. Isso vale também
  para arquivos com jobs e listeners.
- A tarefa `[MIGRATION]` aponta para o arquivo em `database/migrations/`.
  O `build.rs` inclui as migrations no binário. A spec registra o
  binário e os processos que o deploy precisa executar.

## Fase de servidor no fluxo mockup-first

No fluxo `mockup-first`, você aprova primeiro as telas com dados falsos: as
páginas em `resources/js/pages/`, os componentes com stories e os dados de
`mockup/data/`. Só depois o servidor Laravel for Rust é escrito, e ele precisa
entregar às páginas exatamente os mesmos dados. Nada nas telas é refeito.

1. `specsfy backend contract <spec>` mostra o que cada tela espera: os
   nomes dos campos e o tipo de cada um.
2. O agente escreve um handler que devolve `inertia::render` com a mesma página e os mesmos campos. Lista vazia vai como
   lista vazia, e o campo `error` vai vazio quando deu tudo certo.
3. Os formulários validam os mesmos campos do mockup e devolvem o erro de
   cada campo.
4. A aplicação sobe com `cargo run` e os testes rodam com `cargo test`, os
   comandos que o Specsfy usa para essa stack.
5. `specsfy compare --spec <spec>` pede cada tela à aplicação e aponta
   campo faltando, sobrando ou com tipo diferente. A entrega só fecha sem
   diferença.

Diferente do Laravel em PHP, não há Wayfinder para gerar as rotas em TypeScript: as páginas usam os caminhos escritos (`/customers`). O exemplo pede a versão de Rust declarada no esqueleto.

O especialista traz um exemplo completo, o cadastro de clientes
(`Customers`): a página da lista, o cartão do cliente com a sua story, os
dados falsos, o handler `customers.rs` e o teste `tests/customers.rs`.

## Testes sem perder o banco de desenvolvimento

Antes de testar, rode `specsfy gate database --project .` e prossiga
quando receber `SAFE`. O gate entende que o projeto tem banco quando há
`DATABASE_URL` (no ambiente, em `.env.testing` ou em `.env`), migrations em
`database/migrations/` ou uma feature `database-*` do `laravel-rust`. Nesse
caso, ele exige `.refresh_database()` em `src/testing.rs`. Sem a chamada,
o gate retorna `PENDING` e um teste que acessa o banco gravaria no destino
de `DATABASE_URL`.

Com `.refresh_database()`, cada teste usa uma cópia numerada do banco
(`<banco>_test_N`) e sua transação é desfeita ao final. O Specsfy recusa
`migrate:fresh` e `db:wipe` em qualquer stack.

## Padrões aplicados

- Use `Valid<T>` para o corpo da requisição e `Query<T>` para a query
  string, com as structs tipadas do framework.
- Carregue com `.with(...)` as relações que a listagem usa. Confira no
  `Cargo.toml` se a feature do driver está habilitada.
- Crie migrations com `laravel make:migration <nome>`. Migrations só
  avançam. Corrija uma migration já aplicada com outro arquivo. Para
  mudanças incompatíveis, adicione a nova estrutura, migre os dados e
  remova a estrutura anterior em deploys separados.

## Erros que ele evita

- Usar uma macro sem conferir a documentação da versão instalada.
- Criar um job em um módulo que ficou fora da compilação.
- Descartar a variável que mantém um fake ativo antes da requisição.

## Como conferir o resultado

- Confirme que o teste novo falhou pelo motivo esperado antes de
  implementar. Rode `cargo test` depois da mudança.
- Rode `cargo clippy --all-targets` e `cargo fmt --check`.
- Se a tarefa alterar páginas, rode `npm run types:check` e `npm run check`.
- Antes de concluir `[MIGRATION]`, confira se `laravel migrate:status`
  lista a migration no ambiente de teste protegido.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-laravel-rust --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [Modelagem](modeling.md) define entidades, relações e ciclo de vida.
- [Segurança de Aplicações](application-security.md) revisa autenticação,
  uploads e tratamento de dados sensíveis.
- [Interface](interface.md) define fluxos e telas. O especialista
  [React](react.md) orienta os componentes das páginas Inertia.

## Referência técnica

- [SKILL.md](../../../specialists/specsfy-specialist-laravel-rust/SKILL.md)
- [Padrões e comandos do especialista][padroes]
- [Documentação oficial do Laravel for Rust](https://laravel.com/rust/docs)
- [Repositório do esqueleto Laravel for Rust](https://github.com/laravel/rust)

[padroes]: ../../../specialists/specsfy-specialist-laravel-rust/references/standards.md
