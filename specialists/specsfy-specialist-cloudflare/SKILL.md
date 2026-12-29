---
name: specsfy-specialist-cloudflare
description: "Configurar e diagnosticar DNS, cache de zona, R2 e segurança de borda na Cloudflare com proxy, TLS e política explícitos. Use no modo dns para registro, zona, proxy laranja, SSL/TLS, certificado de origem, cache de borda, bucket R2 e domínio customizado, regra de redirecionamento, CAA e CNAME pendente; no modo security para WAF, rate limiting, bot, Zero Trust, Access, Tunnel, origem protegida e token de API. Para desenvolvimento de aplicações em Workers, bindings de app, @cloudflare/vite-plugin e CLI cf, use specsfy-specialist-cloudflare-workers."
---

# Cloudflare

Cobre a camada de borda e infraestrutura de zona que resolve nomes, faz cache,
armazena objetos em R2 e filtra tráfego. O modo `dns` decide zona, registro,
proxy, TLS, cache de borda e exposição pública de R2; o modo `security` decide
regra de bloqueio (WAF), rate limiting, Access e Tunnel. Aplicações e código
executado em Workers pertencem a `specsfy-specialist-cloudflare-workers`.

## Quando usar

| Situação | Modo | Abra |
| --- | --- | --- |
| Criar ou revisar registro DNS, zona, proxy laranja, modo SSL/TLS, certificado de origem, cache de borda (Cache Rules / Tiered Cache), bucket R2 e domínio público, redirecionamento, DNSSEC, CAA ou CNAME órfão | dns | [Zona, proxy, TLS e regras](references/dns.md) |
| Configurar WAF, regra gerenciada, rate limiting, bot, Zero Trust, Access, Tunnel, origem autenticada ou token de API | security | [WAF, Access e Tunnel](references/security.md) |

Não use para:

- Aplicações full-stack e APIs em Cloudflare Workers, `@cloudflare/vite-plugin`,
  bindings da aplicação (D1, KV, Queues, Durable Objects, Workflows), CLI `cf`,
  `wrangler` ou testes com `@cloudflare/vitest-plugin` (`cloudflareTest`;
  `@cloudflare/vitest-pool-workers` em legados). Use
  `specsfy-specialist-cloudflare-workers` (veja o encaminhamento em
  [references/workers.md](references/workers.md)).
- Framework Next.js, rota, cache de framework e fronteira server/client. Use
  `specsfy-specialist-nextjs`; aqui o trabalho é a zona, DNS, cache de borda
  e segurança.
- Release, versionamento de artefato, ordem de publicação e rollback. Use
  `specsfy-specialist-delivery`.
- Estado do host Debian, systemd, nftables e serviço que responde na origem.
  Use `specsfy-specialist-server`.
- Modelo de ameaça, autorização de aplicação e segredo fora do edge. Use
  `specsfy-specialist-application-security` e traga só a política de borda
  correspondente.

Combine com `specsfy-specialist-cloudflare-workers` quando uma aplicação em
Workers precisa de domínio customizado, regra de cache, WAF ou Access na zona;
com `specsfy-specialist-docker` quando o `cloudflared` roda em container; com
`specsfy-specialist-typescript` quando houver código tipado; e com
`specsfy-specialist-observability` quando o sinal de borda entrar no SLO do
serviço.

## No Specsfy

1. **Fonte de entrada por fase**
   - Em `specsfy-02-backlog`, leia o item em `specs/backlog/` e registre ali
     as decisões e sinais do especialista, além das dúvidas abertas.
   - Em `specsfy-03-specify` e `specsfy-04-validate`, use a
     spec aberta e devolva a conclusão à seção trabalhada pela fase.
   - Em `specsfy-05-tasks`, ajude a sugerir e sincronizar especialistas e modos
     entre o cabeçalho, a seção 8 e as tarefas. Só essa fase escreve a seção 14.
   - Em `specsfy-06-implement`, limite-se à tarefa indicada e ao passo carregado.

   Nas fases com spec, leia a spec aberta indicada pela skill chamadora ou
   localizada por `specsfy status`. Consulte a linha `| Especialistas |`,
   a subseção `#### Especialistas` em `### 8. Plano técnico` e a seção
   pertinente à fase.
   Leia também `.specsfy/STACK.md` e `.specsfy/RULES.md`.
2. Siga o modo indicado na spec ou na tarefa:
   `Especialista: specsfy-specialist-cloudflare (dns)` ou `(security)`. Sem
   indicação, confirme conta, zona, ambiente e objetivo. Se o pedido for
   desenvolvimento de aplicação em Workers, encaminhe para
   `specsfy-specialist-cloudflare-workers`.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Inclua na devolutiva, quando aplicável, conta, zona, ambiente, modo de
   proxy e TLS, política de cache ou R2, regras de WAF/Access/Tunnel,
   comandos de verificação e caminho de reversão.

## Fluxo

1. Leia [references/standards.md](references/standards.md) e descubra conta,
   zona, domínio raiz, ambiente, plano contratado e o que responde na origem
   antes de recomendar.
2. Classifique o pedido: `dns` para nome, proxy, TLS, cache de zona e R2;
   `security` para WAF, rate limiting, Access e Tunnel. Se o pedido tratar de
   código de aplicação em Workers, encaminhe a
   `specsfy-specialist-cloudflare-workers`.
3. Verifique o estado atual com consulta real (`dig`, `curl -I`, `cf auth
   whoami` ou API da zona).
4. Prepare nome e TLS, confira proxy, cache e R2, e valide regras de
   segurança em staging antes de bloquear tráfego de produção.
5. Valide com as comprovações da seção Validação e só então entregue o texto
   para a spec, com o efeito colateral e a reversão declarados.

### Modo dns

1. Liste os registros existentes da zona e identifique o registro que aponta para
   cada origem, incluindo CNAME para serviço de terceiro.
2. Decida proxy por tipo de tráfego: HTTP e HTTPS podem ser proxiados; SMTP, SSH
   e protocolo não HTTP usam DNS only.
3. Confira o modo TLS efetivo da zona. Recomende Full (strict) com certificado
   de origem válido (regra da casa). Confira o certificado de borda para cada
   hostname e configure AOP separadamente se a origem exigir certificado cliente.
4. Defina política de cache de borda (Cache Rules, `Cache-Control`, purge por
   tag/URL, nunca cachear resposta autenticada) e exposição de buckets R2
   (domínio customizado para mídia pública; assinatura ou Worker autenticado
   para bucket privado).
5. Aplique redirecionamento e cabeçalho no lugar certo: Redirect Rule para URL,
   Transform Rule para cabeçalho, HSTS só depois de confirmar HTTPS em todos
   os subdomínios.
6. Confirme CAA, DNSSEC e registro órfão. Detalhe de cada tipo e comando em
   [references/dns.md](references/dns.md).

### Modo security

1. Identifique o ativo: site público, painel administrativo, API, webhook ou
   serviço interno exposto por Tunnel.
2. Escolha o controle pelo objetivo: regra de WAF para requisição maliciosa,
   rate limiting para abuso de volume, Access para acesso restrito, Tunnel para
   serviço sem IP público.
3. Escreva a expressão com campos disponíveis no plano. Valide no hostname de
   staging e use ação de log quando o plano oferecer.
4. Defina resposta e observabilidade: status, página, contador e alerta quando a
   regra dispara.
5. Garanta que existe um caminho de administração fora da regra e que o token de
   API tem escopo mínimo. Sintaxe e política em
   [references/security.md](references/security.md).

## Padrões

- Full (strict) com certificado de origem válido em produção (regra da casa).
  Flexible mantém em claro o trecho Cloudflare até a origem.
- Registro que não é HTTP nem HTTPS fica em DNS only. Proxiar protocolo não
  suportado quebra o serviço de forma silenciosa.
- CNAME que aponta para serviço removido é risco de tomada de subdomínio. Revise
  registro órfão e remova antes de perder o controle do destino.
- CAA restringe quem emite certificado para a zona. Sem CAA, qualquer CA pública
  pode emitir para o seu domínio.
- Regras de cache de borda respeitam `Cache-Control` e nunca armazenam
  respostas com `Set-Cookie` ou conteúdo privado por usuário sem separação de
  chave explícita.
- Bucket R2 público usa domínio customizado (evitando URL `.r2.dev` em
  produção); bucket privado exige URL assinada ou Worker autenticado.
- WAF e rate limiting passam por teste com escopo restrito antes de produção.
  Ação Log em regras personalizadas requer Enterprise.
- A expressão de rate limiting define quais requisições contam. A
  característica escolhida no plano define quem compartilha a cota.
- Cloudflare Tunnel dispensa porta pública na origem. No Docker Swarm, rode
  `cloudflared` como serviço do stack na rede overlay pública apontando para
  `http://app:<porta>` e entregue o token exclusivamente via Docker Secret do
  Swarm (`--token-file /run/secrets/cloudflare_tunnel_token_vN`), nunca em
  variável de ambiente ou YAML versionado. Proteja a credencial JSON no modo
  local e o token no modo remoto.
- Access protege o painel por identidade. Rotas de máquina têm política
  `Service Auth` que seleciona o token. Webhooks públicos validam a credencial
  ou assinatura prevista no contrato.
- Token de API tem escopo mínimo, validade e rotação. Token global em CI é acesso
  total à conta em um arquivo.

## Antipadrões

- Modo Flexible com redirecionamento para HTTPS: o visitante entra em HTTPS, o
  edge busca a origem em HTTP e o redirecionamento da origem devolve laço.
- Wildcard DNS apontando para IP interno ou serviço sem autenticação: expõe
  origem que não deveria ser pública.
- CNAME para provedor que saiu do ar: terceiro pode registrar o destino e servir
  conteúdo no seu subdomínio.
- Regra de Cache Everything aplicada sobre rotas autenticadas sem excluir
  cookies de sessão: vaza página de um usuário para outro.
- Usar URL pública `.r2.dev` em produção em vez de domínio customizado com
  regras de cache e WAF da zona.
- Rate limit aplicado em `/*` com contagem por IP único: bloqueia escritório
  inteiro atrás de NAT e não contém bot distribuído.
- WAF em bloqueio sem teste prévio de casos legítimos e de controle.
- Access configurado apenas em um hostname, com outro nome do mesmo serviço
  aberto: a política protege a porta da frente e deixa a lateral livre.
- `cloudflared` com token no `docker-compose.yml` versionado.

## Validação

- `dig +short <nome>` e `dig <nome> CAA` confirmando registro e restrição de
  autoridade certificadora.
- `curl -sI https://<host>` conferindo status, `server: cloudflare`, `cf-ray`,
  `cf-cache-status` (quando houver regra de cache ou R2 público) e ausência de
  redirecionamento em laço.
- `curl -sv` mostrando TLS válido e versão mínima aplicada, sem certificado
  expirado.
- WAF testado em staging, com requisições legítimas e de controle e eventos
  disponíveis. Quando houver ação Log, registre a janela e os disparos.
- Teste de rate limiting com laço controlado, confirmando o status de bloqueio e
  a recuperação depois da janela.
- No Tunnel local, valide o arquivo efetivo com `ingress validate` e confira
  cada rota com `ingress rule`. Em ambos os modos, confirme conexão, resposta
  de cada hostname e isolamento das portas da origem.
- `curl -i` no endpoint administrativo sem credencial, confirmando que Access
  devolve desafio e não conteúdo.
- Não declare zona segura, cache correto ou túnel estável sem essas
  comprovações; painel verde não substitui requisição real.

## Skills relacionadas

- `specsfy-specialist-cloudflare-workers` para aplicações full-stack em
  Workers, `@cloudflare/vite-plugin`, bindings (D1, KV, R2 na app, Queues,
  Durable Objects, Workflows), CLI `cf`, `wrangler` e Vitest.
- `specsfy-deploy` orquestra a área Deploy no Specsfy 2.0 e inclui o serviço
  `cloudflared` com token por Docker Secret como acesso público padrão do stack.
- `specsfy-specialist-ansible` guarda `vault_cloudflare_tunnel_token` no
  Ansible Vault e o sincroniza como Docker Secret versionado (`_vN`).
- `specsfy-specialist-delivery` coordena release, artefato e ordem de
  publicação; este especialista entrega a zona, a rota e a política de borda que
  a entrega consome.
- `specsfy-specialist-docker` cuida da imagem e do Compose que executam
  `cloudflared` e serviços de origem; a configuração do túnel fica aqui.
- `specsfy-specialist-server` define o host Debian e o serviço que responde na
  origem; aqui se decide como a borda alcança esse host.
- `specsfy-specialist-nextjs` decide rota, cache e runtime do framework; aqui se
  decide DNS, cache de zona, WAF e Tunnel.
- `specsfy-specialist-typescript` define tipo e configuração de código
  TypeScript integrado à borda.
- `specsfy-specialist-observability` define SLO, métrica e alerta; este
  especialista entrega os sinais de borda que entram neles.
- `specsfy-specialist-application-security` define ameaça e autorização da
  aplicação; WAF, Access e Tunnel materializam a parte que vive no edge.
- `specsfy-specialist-n8n` configura a instância e o webhook que ficam atrás do
  Tunnel; a política de borda continua aqui.
- `specsfy-specialist-hono` para rotas, middlewares, validação, RPC `hc<AppType>` e OpenAPI quando o Worker usar o framework Hono.

Leia [references/standards.md](references/standards.md) para o índice dos modos,
regras de cache, R2 e fontes oficiais, [references/dns.md](references/dns.md)
para zona, proxy, TLS e regras, [references/security.md](references/security.md)
para WAF, rate limiting, Access e Tunnel, e
[references/workers.md](references/workers.md) para o encaminhamento de
aplicações Workers para `specsfy-specialist-cloudflare-workers`.
