# Testes e validação no Termfy Go

Todos os testes de um binário Termfy Go rodam 100% offline, com detector de
corrida (`-race`) e sem depender de APIs externas ou arquivos reais em
`~/.<bin>/`.

## Comandos padrão

```bash
go test -race ./...
go test -race -json ./...   # relatório estruturado compatível com Specsfy
make validate               # suíte completa do projeto
```

## O que `make validate` confere

1. `fmt` (`gofmt -l .`) e `vet` (`go vet ./...`).
2. `test` (`go test ./...`) e `test-template` (`go test -tags termfytemplate ./template/...`).
3. `docs-check` (`go run ./tools/checkdocs`): cobertura da documentação
   embutida (`--skill`) contra comandos, tools e exit codes.
4. `skills-check` e `agents-check`: integridade das skills e instruções de
   agentes.
5. `opencli-check`: sincronia de `docs/opencli.json` com a árvore de comandos.
6. `web-check`: sincronia do bundle embutido de `web/`.
7. `build`: compilação estática com `CGO_ENABLED=0`.

## Isolamento obrigatório

- Crie diretórios temporários com `t.TempDir()` para `settings.toml`, cofre
  cifrado e banco SQLite de teste.
- Use `net/http/httptest` para testar clientes externos e handlers `/api/v1` e
  `/mcp`.
- Marque cada teste ligado a requisitos de spec com
  `// SPECSFY: US-NNN FR-NNN AC-NNN`.
