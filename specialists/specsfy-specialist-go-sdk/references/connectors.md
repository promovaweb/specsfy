# Conectores do Promovaweb Go SDK

Antes de escrever qualquer cliente HTTP para um serviço abaixo, importe o
connector correspondente de `github.com/promovaweb/go-sdk/connectors/...`.

## Conectores com servidor MCP nativo

- **Asaas:** `connectors/asaas` e `connectors/asaas/mcp` (perfil de leitura por
  padrão; operações financeiras isoladas e desligadas por padrão).
- **Orkesio:** `connectors/orkesio` e `connectors/orkesio/mcp` (API nova
  `*.orkesio.dev`, eventos e webhooks).
- **Hotmart:** `connectors/hotmart` e `connectors/hotmart/mcp` (API Hotmart
  Developers e webhooks).

## Conectores diretos (stdlib pura)

- `connectors/clickup` (APIs v2 e v3, anexos e webhooks)
- `connectors/chatwoot` (APIs de aplicação, plataforma e pública)
- `connectors/mautic` (API REST, webhooks e arquivos)
- `connectors/n8n` (API pública e disparo de webhooks)
- `connectors/supabase` (API de gestão, filas e Edge Functions)
- `connectors/brevo` (API v3 e conferência de webhooks)
- `connectors/hubspot` (CRM, arquivos, OAuth e webhooks)
- `connectors/todoist` (API v1, sincronização em lote e webhooks)
- `connectors/eduzz` (OAuth e eventos de webhook)
- `connectors/herdr` (terminais, eventos e tela ao vivo do `herdr-core`)

## Suíte Composio (base + 17 serviços com `/mcp`)

Base: `connectors/composio`.
Serviços prontos (cada um com submódulo `/mcp`):
`discord`, `facebook`, `gmail`, `google-calendar`, `google-docs`,
`google-drive`, `google-meet`, `google-sheets`, `google-tasks`, `instagram`,
`linkedin`, `meta-ads`, `notion`, `slack`, `tiktok`, `youtube` e `zoom`.

## Regra de testes

- Teste sempre contra `httptest.NewServer` simulando respostas reais e códigos
  de erro HTTP (`400`, `401`, `404`, `429`, `500`).
- Nunca execute testes contra credenciais reais ou APIs em produção.
