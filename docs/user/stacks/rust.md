# Specsfy com Rust

Esta página completa o [primeiro projeto](../getting-started.md) num serviço
em Rust puro com axum e sqlx, sem Laravel for Rust, e React na interface. Para
Laravel for Rust, use o especialista
[Laravel for Rust](../specialists/laravel-rust.md).

## Sumário

- [Criar o projeto](#criar-o-projeto)
- [Declarar a stack](#declarar-a-stack)
- [Mockup](#mockup)
- [Banco de teste](#banco-de-teste)
- [Testar](#testar)
- [Entregar](#entregar)

## Criar o projeto

```bash
cargo new loja
cd loja
npm create vite@latest web -- --template react-ts
```

## Declarar a stack

O `Cargo.toml` sem `laravel-rust` indica Rust puro:

```bash
specsfy install --project .
specsfy project init --mvp skipped --backend rust --frontend react --project .
specsfy project show --project .
```

## Mockup

As páginas ficam em `web/src/pages/` e os componentes em
`web/src/components/`, ou nas pastas declaradas em `stack.paths`. Cada
página recebe os dados falsos como props:

```bash
specsfy mockup init --project .
```

Quando criar ou alterar componente em `web/src/components/`, gere e aprove a
story (`specsfy storybook scaffold` e `specsfy storybook approve`) antes de
`specsfy mockup approve`.

## Banco de teste

Use `#[sqlx::test]` nos testes que tocam o banco: o atributo cria um banco
novo para cada teste e aplica as migrations de `./migrations`. O gate recusa
teste que conecta direto ao `DATABASE_URL` sem esse atributo, e recusa
`sqlx database drop`, `sqlx database reset` e `sqlx migrate revert`.

```bash
specsfy gate database --project .
```

## Testar

O runner é `cargo test`. Marque cada caso com
`// SPECSFY: US-001 FR-001 AC-001`.

```bash
specsfy test --project .
sqlx migrate run
sqlx migrate info
```

Os dois comandos do sqlx registram a aplicação e a consulta de uma tarefa
`[MIGRATION]`, com o `DATABASE_URL` do banco de teste.

## Entregar

Suba o servidor com `cargo run` e confira a tela contra o mockup aprovado. Sem
Inertia, o `compare` é pulado com motivo. O deploy em Docker Swarm usa o
runtime `rust`, com o binário de `cargo build --release`.
