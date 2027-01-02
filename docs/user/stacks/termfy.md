# Specsfy com Termfy Go e Promovaweb Go SDK

Esta página completa o [primeiro projeto](../getting-started.md) num binário Go
criado com o [`termfy-starter-kit-go`](https://github.com/promovaweb/termfy-starter-kit-go)
e apoiado nos módulos do [`promovaweb/go-sdk`](https://github.com/promovaweb/go-sdk).

## Sumário

- [Criar o projeto](#criar-o-projeto)
- [Declarar a stack](#declarar-a-stack)
- [Mockup e modo web](#mockup-e-modo-web)
- [Testar](#testar)
- [Entregar](#entregar)

## Criar o projeto

Crie o repositório pelo template `promovaweb/termfy-starter-kit-go`, clone-o e
instale apenas os módulos extras de `github.com/promovaweb/go-sdk` que o seu
produto precisar:

```bash
go get github.com/promovaweb/go-sdk/api
go get github.com/promovaweb/go-sdk/connectors/asaas
```

## Declarar a stack

A presença conjunta de `termfy.toml` e `go.mod` faz o Specsfy detectar a stack
`termfy` e sugerir os especialistas `specsfy-specialist-termfy` e
`specsfy-specialist-go-sdk`:

```bash
specsfy install --project . --detected
specsfy project init --mvp skipped --backend termfy --frontend react --project .
specsfy project show --project .
```

## Mockup e modo web

No Termfy Go, a interface web vive em `web/` (`web/pages/`, `web/components/`,
`web/styles/app.css` e `web/main.tsx`), compilada por `make web` e embutida via
`embed.go`:

```bash
specsfy mockup init --project .
```

O servidor local sobe com `go run . serve --host {host} --port {port}` e
responde healthcheck em `GET /api/v1/about`.

## Testar

O runner padrão é `go test -race ./...` (com saída estruturada
`go test -race -json ./...`). Marque cada teste ligado a requisitos da spec com
`// SPECSFY: US-001 FR-001 AC-001`:

```bash
specsfy test --project .
make validate
```

## Entregar

Use `make build` para gerar o binário estático (`CGO_ENABLED=0`) ou
`make docker-build` para empacotar a imagem do modo web. Em produção, exponha
`/api/v1/about`, `/api/v1/openapi.json` e `/mcp` atrás de HTTPS.
