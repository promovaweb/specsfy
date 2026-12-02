# Padrões para pacotes e crates em Laravel Rust

## Crates genéricos vs. pacotes Laravel Rust

- **Crate Rust genérico** (ex.: `reqwest`, `chrono`, `thiserror`): entra em
  `Cargo.toml` e é importado diretamente nos módulos do app.
- **Pacote Laravel Rust**: crate biblioteca que depende de `laravel-rust` e
  integra-se à aplicação via `ServiceProvider` registrado em `src/app.rs`,
  podendo adicionar configuração (`#[config::section]`), serviços (`#[bind]`,
  `#[singleton]`), rotas, middleware, views, assets, comandos e migrations.

## Cuidados com Cargo features (feature unification)

- O Cargo unifica features habilitadas ao longo de todo o grafo de
  dependências.
- Ao integrar ou auditar um pacote Laravel Rust, confira se ele declara
  `laravel-rust` com `default-features = false` e ativa apenas as features que
  realmente usa (`database`, `inertia`, `minijinja`, etc.). Um pacote mal
  configurado pode puxar recursos e dezenas de crates extras sem necessidade.
- No projeto consumidor, habilite apenas as features necessárias do crate e de
  `laravel-rust` para não degradar tempo de compilação nem o tamanho do cache
  compartilhado.

## Ficha por pacote

Cada arquivo `docs/packages/<crate>.md` deve conter, nesta ordem:

1. nome do crate e nome de exibição (identificando se é crate genérico ou
   pacote Laravel Rust);
2. URL do repositório GitHub / crates.io e fonte da documentação consultada;
3. versão instalada no `Cargo.lock`, MSRV/versão Rust e compatibilidade com
   `laravel-rust` declaradas pelo pacote;
4. features Cargo habilitadas no projeto e motivo de cada uma;
5. finalidade para este projeto, separando uso observado de uso apenas descrito
   pelo pacote;
6. instalação e alteração esperada em `Cargo.toml` e `Cargo.lock`;
7. registro do `ServiceProvider` em `src/app.rs`, configuração, migrations e
   assets somente quando aplicáveis;
8. exemplo mínimo adaptado ao código local, sem copiar páginas inteiras da doc;
9. testes executados e comandos que outra pessoa pode repetir;
10. data da leitura e pontos ainda não confirmados.

O índice `docs/packages/README.md` deve ter uma linha por dependência direta de
`Cargo.toml`, separando `[dependencies]` e `[dev-dependencies]`, com versão do
`Cargo.lock`, finalidade curta e link para a ficha. A relação completa com
dependências transitivas continua em `.specsfy/PACKAGES.md`.

## Ordem das fontes

Consulte primeiro o `Cargo.toml` e a documentação versionada do próprio crate.
Depois confira o `Cargo.lock` local, o código em `~/.cargo/registry/` (quando
disponível) e a documentação oficial do Laravel Rust para `ServiceProvider`,
migrations e assets de pacote. Uma fonte de terceiros serve apenas como pista e
não autoriza sozinha um comando publicado na ficha.

Considere os crates já presentes no `Cargo.lock` e os recursos nativos de
`laravel-rust` antes de adicionar uma nova dependência: um recurso já embutido
no framework vence um crate extra no tempo de compilação.

## Comandos Cargo

| Necessidade | Comando | Conferência posterior |
| --- | --- | --- |
| instalar dependência | `cargo add <crate>` | `Cargo.toml`, `Cargo.lock` e `cargo check` |
| instalar sem features padrão | `cargo add <crate> --no-default-features --features <lista>` | features exatas em `Cargo.toml` |
| instalar dependência de teste/dev | `cargo add --dev <crate>` | entrada em `[dev-dependencies]` e lockfile atualizado |
| inspecionar versão e árvore | `cargo tree -i <crate>` | versão resolvida no `Cargo.lock` e quem depende dela |
| conferir compilação e lints | `cargo clippy --all-targets && cargo test` | build e testes do projeto continuam verdes |

Não use `cargo update` sem escopo como substituto de `cargo add` para instalar
um crate novo. Quando a tarefa pedir atualização ampla do `Cargo.lock`,
registre os crates atingidos antes de executar.

## Fontes oficiais

- [Laravel Rust — Package Development](https://laravel.com/rust/docs/packages)
- [The Cargo Book — Specifying Dependencies](https://doc.rust-lang.org/cargo/reference/specifying-dependencies.html)
- [The Cargo Book — Features](https://doc.rust-lang.org/cargo/reference/features.html)
- [The Cargo Book — `cargo add`](https://doc.rust-lang.org/cargo/commands/cargo-add.html)
- [GitHub REST API: repository contents](https://docs.github.com/en/rest/repos/contents)
