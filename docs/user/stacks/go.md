# Specsfy com Go

Esta página completa o [primeiro projeto](../getting-started.md) num serviço
em Go puro, sem Laravel for Go, com React na interface. Para Laravel for Go,
use o especialista [Laravel for Go](../specialists/laravel-go.md). Para
binários Go com Termfy (`termfy.toml`), veja [Specsfy com Termfy Go](termfy.md);
para adotar os módulos de `github.com/promovaweb/go-sdk`, combine com o
especialista [Promovaweb Go SDK](../specialists/go-sdk.md).

## Sumário

- [Criar o projeto](#criar-o-projeto)
- [Declarar a stack](#declarar-a-stack)
- [Mockup](#mockup)
- [Banco de teste](#banco-de-teste)
- [Testar](#testar)
- [Entregar](#entregar)

## Criar o projeto

```bash
go mod init example.com/loja
npm create vite@latest web -- --template react-ts
```

O servidor usa `net/http` e o roteador da biblioteca padrão. O React fica em
`web/` e vai embutido no binário em produção.

## Declarar a stack

O `go.mod` sem `go.laravel.com` indica Go puro:

```bash
specsfy install --project .
specsfy project init --mvp skipped --backend go --frontend react --project .
specsfy project show --project .
```

## Mockup

As páginas ficam em `web/src/pages/` e os componentes em
`web/src/components/` (ajuste `stack.paths` se o React estiver em outra
pasta). Cada página recebe os dados falsos como props:

```bash
specsfy mockup init --project .
```

Rode o `npm install` na pasta que tem o `package.json` do React. Quando criar
ou alterar componente em `web/src/components/`, gere e aprove a story antes de
`specsfy mockup approve`:

```bash
specsfy storybook scaffold web/src/components/<Componente>.tsx --project .
specsfy storybook approve web/src/components/<Componente>.tsx --spec 0001 --project .
```

## Banco de teste

Declare em `.env.test` um `DATABASE_URL` cujo banco tenha a palavra `test` separada (`loja_test`) e seja
diferente do `.env`. O teste carrega esse arquivo ou recebe a variável do
`specsfy test`. Um `DATABASE_URL` do terminal também precisa se provar de
teste.

```bash
specsfy gate database --project .
```

Os comandos que apagam o banco (`goose reset`, `goose down`, `migrate drop`,
`DROP TABLE`, `TRUNCATE`) são sempre recusados.

## Testar

O runner é `go test ./...`. Marque cada caso com
`// SPECSFY: US-001 FR-001 AC-001`.

```bash
specsfy test --project .
```

Com goose, os comandos `up` e `status` registram a aplicação e a consulta da
tarefa `[MIGRATION]`. Outra ferramenta de migration vai em
`.specsfy/migrations.json`.

## Entregar

Suba o servidor com `go run .` e confira a tela contra o mockup aprovado. Sem
Inertia, o `compare` é pulado com motivo. O deploy em Docker Swarm usa o
runtime `go`: a imagem compila o React de `web/`, depois o binário, e leva as
pastas `migrations/` e `web/dist/` para programas que as leem do disco. O
servidor roda com um usuário sem privilégios.
