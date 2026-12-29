# Padrões e referências Cloudflare (zona, DNS, cache, R2 e segurança)

Reúne as regras comuns de DNS, cache de zona, R2 e segurança de borda, o
índice das referências por modo e as fontes oficiais. Para desenvolvimento de
aplicações em Workers, bindings e CLI `cf`, use
`specsfy-specialist-cloudflare-workers`.

Revisado em 2026-12-29 contra a documentação oficial em
`developers.cloudflare.com` (DNS, SSL/TLS, Cache Rules, R2, WAF, Zero Trust,
Access e Tunnel).

## Estado antes de mudança

```bash
cf auth whoami
dig +short app.example.com
curl -sI https://app.example.com
```

- Conta e zona são parte da decisão. O mesmo nome pode existir em zonas
  diferentes com dono diferente.
- `cf auth whoami` (ou `wrangler whoami` em ambientes legados) mostra a conta
  autenticada. Token de CI de outra conta altera a zona errada sem aviso.
- Plano contratado muda limite, recurso e suporte. Não presuma recurso de plano
  superior.
- Domínio raiz, subdomínio e ambiente (produção, staging, preview) precisam
  estar nomeados na spec antes da primeira alteração.

## Índice dos modos

| Modo | Abre | Conteúdo |
| --- | --- | --- |
| dns | [dns.md](dns.md) | zona, registro, proxy, SSL/TLS, certificado de origem, cache de borda, R2, redirecionamento, CAA e DNSSEC |
| security | [security.md](security.md) | WAF, rate limiting, bot, Access, Zero Trust, Tunnel e token |

Aplicações em Workers, `@cloudflare/vite-plugin`, D1, KV, Queues, Durable
Objects, Workflows e CLI `cf` estão em `specsfy-specialist-cloudflare-workers`
(resumo de transição em [workers.md](workers.md)).

## Regras comuns

- Toda mudança tem ambiente declarado e caminho de reversão. Regra publicada sem
  forma de desfazer é incidente esperando hora.
- Segredo nunca entra em arquivo versionado, em `NEXT_PUBLIC_*`, em `VITE_*`
  ou em `console.log`. Segredo vive em cofre, Docker Secret ou segredo do
  serviço.
- Token de API tem escopo mínimo, conta correta, validade e rotação. Token
  global em pipeline é acesso administrativo à conta inteira.
- Alteração de DNS e de proxy é feita na ordem que mantém o serviço no ar: nome
  antes de proxy, TLS antes de HSTS e regra validada em staging antes de
  bloqueio.
- Toda métrica de borda informa a janela e a origem do dado. Painel sem janela
  declarada não serve como prova.

## Cache de zona e R2

- **Cache de borda**: configure Cache Rules apenas para rotas públicas ou
  assets imutáveis. Nunca aplique "Eligible for cache" em rotas autenticadas
  sem excluir cookies de sessão; confira `cf-cache-status` (`HIT`, `MISS`,
  `BYPASS`, `DYNAMIC`) em `curl -sI`.
- **Tiered Cache e Cache Reserve**: úteis para reduzir carga na origem em
  conteúdo estático ou mídia grande; confirme plano e política de purge.
- **R2 (Object Storage compatível com S3)**:
  - Sem cobrança de egress; indicado para mídia pública, backups, exports e
    uploads grandes.
  - Em produção, exponha buckets públicos via **Custom Domain** na zona (com
    cache de borda e WAF), evitando a URL `.r2.dev` (que tem rate limit e não
    oferece controles completos de zona).
  - Para buckets privados, use URLs pré-assinadas com validade curta ou acesso
    mediado por Worker autenticado.

## Proxy e TLS

| Modo SSL/TLS | Tráfego Cloudflare para origem | Quando usar |
| --- | --- | --- |
| Off | sem HTTPS | nunca em produção |
| Flexible | HTTP em claro | legado sem suporte a TLS, com risco aceito e registrado |
| Full | HTTPS sem validar certificado | transição, com prazo |
| Full (strict) | HTTPS validado para solicitações HTTPS | recomendação de produção (regra da casa) |
| Strict (SSL-Only Origin Pull) | HTTPS validado mesmo quando o visitante usa HTTP | origem que só aceita HTTPS |

- Proxy laranja só para HTTP e HTTPS. Correio, SSH e protocolo binário ficam em
  DNS only.
- Confira o modo TLS efetivo da zona, inclusive seleção automática e regras que
  o substituem por hostname.
- O certificado de borda autentica a Cloudflare para o visitante. No setup
  completo, Universal SSL cobre o domínio raiz e o primeiro nível. Para
  hostnames mais profundos, confirme cobertura com certificado avançado ou
  personalizado na borda. Em setup parcial a cobertura segue outras regras.
- O certificado de servidor autentica a origem para a Cloudflare. Use uma CA
  pública aceita ou Origin CA. Para CA privada, confirme disponibilidade e
  configure a confiança no Custom Origin Trust Store da Cloudflare.
- O certificado de cliente autentica a Cloudflare para a origem. Use
  Authenticated Origin Pulls (AOP) e exija a verificação no servidor. Com o
  certificado compartilhado, a origem autentica a rede Cloudflare. Para
  restringir à sua implantação, use certificado de cliente próprio.
- Ative HSTS depois de verificar HTTPS em todos os subdomínios que a política
  inclui. Um `max-age` longo demora a reverter.

## Mudança segura

1. Registrar estado atual: registro, modo de proxy, modo TLS, regra existente.
2. Aplicar em ambiente de teste ou em uma rota específica.
3. Observar requisição real, log e métrica por janela declarada.
4. Promover para produção.
5. Manter o caminho de reversão aberto até o fim da janela de observação.

## Fontes oficiais

- Documentação Cloudflare: https://developers.cloudflare.com/
- DNS: https://developers.cloudflare.com/dns/
- Criar registro: https://developers.cloudflare.com/dns/manage-dns-records/how-to/create-dns-records/
- Status de proxy: https://developers.cloudflare.com/dns/proxy-status/
- SSL/TLS: https://developers.cloudflare.com/ssl/
- Modos SSL: https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/
- AOP: https://developers.cloudflare.com/ssl/origin-configuration/authenticated-origin-pull/
- CA de origem privada: https://developers.cloudflare.com/ssl/origin-configuration/custom-origin-trust-store/
- Cobertura Universal SSL: https://developers.cloudflare.com/ssl/edge-certificates/universal-ssl/limitations/
- Certificados de borda: https://developers.cloudflare.com/ssl/edge-certificates/
- Cache e Cache Rules: https://developers.cloudflare.com/cache/
- Regras (Redirect / Transform): https://developers.cloudflare.com/rules/
- R2: https://developers.cloudflare.com/r2/
- Domínios públicos em R2: https://developers.cloudflare.com/r2/buckets/public-buckets/
- Limites do R2: https://developers.cloudflare.com/r2/platform/limits/
- WAF: https://developers.cloudflare.com/waf/
- Regras personalizadas: https://developers.cloudflare.com/waf/custom-rules/
- Rate limiting: https://developers.cloudflare.com/waf/rate-limiting-rules/
- Parâmetros de rate limiting: https://developers.cloudflare.com/waf/rate-limiting-rules/parameters/
- Zero Trust: https://developers.cloudflare.com/cloudflare-one/
- Políticas de Access: https://developers.cloudflare.com/cloudflare-one/access-controls/policies/
- Tunnel: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/
- Configurar túnel: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/configure-tunnels/
