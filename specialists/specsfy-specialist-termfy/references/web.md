# Modo web no Termfy Go

O subcomando `serve` sobe o servidor HTTP embutido do binário Termfy com API
REST (`/api/v1`), OpenAPI 3.1 automático, servidor MCP por Streamable HTTP
(`/mcp`), OAuth 2.1 e a interface React compilada de `web/`.

## Comando de subida e healthcheck

```bash
go run . serve --host 127.0.0.1 --port 4321
```

- Flags padrão: `--host`, `--port`, `--public-url`.
- Healthcheck e identidade pública: `GET /api/v1/about` (retorna `200 OK` com
  nome, versão e capacidades do binário).
- Contrato OpenAPI: `GET /api/v1/openapi.json`.
- Execução HTTP de tools MCP: `/api/v1/tools/<nome>`.

## Estrutura de `web/`

| Caminho | Função |
| --- | --- |
| `web/pages/` | telas da aplicação web |
| `web/components/` | componentes React reutilizáveis |
| `web/styles/app.css` | folha de estilos principal |
| `web/styles/tokens.css` | tokens visuais do tema |
| `web/main.tsx` | ponto de entrada da SPA |
| `web/package.json` | dependências de interface e scripts de teste |

## Build e verificação do bundle

O starter kit empacota `web/` com `esbuild` diretamente via ferramenta Go em
`tools/webbuild` e verifica sincronia em `tools/checkweb`:

```bash
make web         # compila web/ para o diretório embutido por embed.go
make web-check   # falha se o bundle embutido estiver desatualizado
```

- Rotas `/api/*` e `/mcp` inexistentes devem responder erro JSON (`404`), nunca
  `index.html`.
- Em desenvolvimento com mockup do Specsfy, `stack.paths` aponta `pages` para
  `web/pages`, `components` para `web/components`, `css` para
  `web/styles/app.css`, `entry` para `web/main.tsx` e `alias` para `web`.
