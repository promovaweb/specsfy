# Cloudflare

O especialista Cloudflare orienta a camada de zona e borda da Cloudflare em
dois modos: **DNS** (zona, registros, proxy, SSL/TLS, cache de borda, R2 e
regras de redirecionamento) e **Segurança** (WAF, rate limiting, Zero Trust,
Access e Tunnel).

Para desenvolvimento de aplicações em Workers, bindings de aplicação,
`@cloudflare/vite-plugin` e CLI `cf`, use o especialista
[Cloudflare Workers](cloudflare-workers.md).

## Quando usar

- Você vai criar ou revisar registro DNS, ativar proxy, corrigir modo SSL/TLS,
  instalar certificado de origem, configurar CAA ou DNSSEC.
- Existe redirecionamento em laço, domínio não resolve ou subdomínio aponta
  para serviço que saiu do ar.
- Você precisa configurar Cache Rules, `Cache-Control` na borda ou domínio
  customizado para bucket R2.
- Você vai configurar WAF, rate limiting, bot, Access, Tunnel ou origem
  autenticada, ou revisar token de API e escopo da conta.

## Fluxo

1. Descobre conta, zona, domínio raiz, ambiente, plano e estado da origem.
2. Classifica o pedido em DNS (incluindo cache e R2) ou Segurança; se for
   aplicação em Workers, encaminha para [Cloudflare Workers](cloudflare-workers.md).
3. Lê o estado atual com comando real (`dig`, `curl -I`, `cf auth whoami`).
4. Prepara nome e TLS antes da publicação, verifica HTTPS antes de habilitar
   HSTS e testa regras em staging antes de bloquear tráfego.
5. Valida com requisição real e só então entrega o texto para a spec.

## DNS

- Proxy ligado só em HTTP e HTTPS. Correio, SSH e banco ficam em DNS only.
- Full (strict) com certificado de origem válido é a recomendação de produção
  (regra da casa).
- CAA restringe autoridades certificadoras e DNSSEC segue a ordem segura de
  publicação e remoção de registros DS.
- Cache Rules nunca armazenam rotas autenticadas sem separação explícita;
  valide com `cf-cache-status`.
- Buckets R2 públicos usam Custom Domain na zona em vez de `.r2.dev`; buckets
  privados usam URL assinada ou Worker autenticado.
- Redirecionamento usa Redirect Rule; cabeçalho usa Transform Rule.

## Segurança

- Ação Log em regras personalizadas de WAF exige Enterprise; nos demais
  planos, valide expressão restrita em staging antes de ativar bloqueio.
- Caminho e método filtram o rate limiting; evite contar apenas por IP em
  `/*`.
- Proteja painéis com Access e rotas de máquina com `Service Auth`; webhooks
  públicos validam a assinatura do provedor na aplicação.
- No Docker Swarm, `cloudflared` recebe o token via Docker Secret
  (`--token-file /run/secrets/cloudflare_tunnel_token_vN`), nunca em YAML
  versionado.

## Padrões e antipadrões

- Prepare a reversão de registros e regras antes da publicação e restrinja
  tokens de API à conta e zona necessárias.
- Evite modo Flexible em produção, wildcard para IP interno, CNAME órfão,
  Cache Everything em rotas autenticadas, `.r2.dev` em produção, token de
  túnel no Compose e token global em CI.

## Como conferir o resultado

- `dig +short <nome>` e `dig <nome> CAA` confirmam DNS e CAA.
- `curl -sI https://<host>` confirma status, `server: cloudflare`, `cf-ray`,
  `cf-cache-status` e ausência de redirecionamento em laço.
- WAF, rate limiting, Tunnel (`ingress validate`) e Access (desafio sem
  credencial) validados com requisições reais.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-cloudflare --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [Cloudflare Workers](cloudflare-workers.md) cuida de aplicações full-stack
  em Workers, bindings, `@cloudflare/vite-plugin`, CLI `cf` e Vitest.
- [Delivery](delivery.md), [Docker](docker.md) e [Server](server.md) cuidam
  da publicação e do host de origem atrás do Tunnel.
- [Next.js](nextjs.md) decide rota, cache e runtime do framework.
- [Observabilidade](observability.md) e
  [Segurança de Aplicações](application-security.md) completam alertas e
  autorização.

## Referência técnica

As instruções completas ficam em
[SKILL.md](../../../specialists/specsfy-specialist-cloudflare/SKILL.md), com
[standards.md](../../../specialists/specsfy-specialist-cloudflare/references/standards.md),
[dns.md](../../../specialists/specsfy-specialist-cloudflare/references/dns.md)
e [security.md](../../../specialists/specsfy-specialist-cloudflare/references/security.md).
