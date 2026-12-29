# Deploy no Cloudflare Workers

O Specsfy publica no Cloudflare Workers pelo CLI oficial `cf` ou, em projeto
que já usa `wrangler.*` sem `cloudflare.config.ts`, pelo `wrangler` do
próprio projeto. O destino fica em `deploy/deploy.json` (`target:
"cloudflare"`); sem o campo, o destino continua sendo o
[Docker Swarm](deploy.md).

## Sumário

- [Quando usar](#quando-usar)
- [Preparar](#preparar)
- [Conferir e publicar](#conferir-e-publicar)
- [Versões, segredos e banco](#versões-segredos-e-banco)
- [Segurança](#segurança)

## Quando usar

O Workers serve a stack `cloudflare-workers` (React com Hono) e também
Next.js, TanStack Start e React Router quando o projeto usa o
`@cloudflare/vite-plugin` ou o adaptador do framework. A detecção sugere o
destino quando encontra `cloudflare.config.ts`, `wrangler.*`, o plugin Vite
oficial, `vinext` ou `@opennextjs/cloudflare`. Para Next.js, a documentação
da Cloudflare recomenda o `vinext` (em beta) e mantém o OpenNext para quem já
o usa.

## Preparar

```bash
specsfy deploy cloudflare status --project .
specsfy deploy cloudflare init --project .
```

`status` mostra a ferramenta encontrada, a versão, se há login (sem expor
email nem token), a configuração e a última versão publicada. O binário local
(`node_modules/.bin`) tem preferência sobre o global; sem nenhum dos dois, o
Specsfy mostra o comando de instalação e para. `init` gera a configuração
para React com Worker e nunca sobrescreve um arquivo existente.

## Conferir e publicar

```bash
specsfy deploy cloudflare check --project .
specsfy deploy cloudflare deploy --confirm --project .
```

`check` roda o build e o ensaio (`--dry-run`) sem publicar. `deploy` mostra
conta, Worker, ambiente e ação antes de publicar e exige `--confirm` no CLI e
na tool, ou a confirmação no diálogo do painel. Um agente nunca publica sem o
seu pedido.

## Versões, segredos e banco

| Ação | Comando |
| --- | --- |
| listar versões | `specsfy deploy cloudflare versions` |
| voltar uma versão | `specsfy deploy cloudflare rollback --confirm` |
| listar e gravar segredos | `specsfy deploy cloudflare secrets` (o valor entra pela entrada padrão) |
| migrations do D1 | `specsfy deploy cloudflare migrations` (local por padrão) |
| registros | `specsfy deploy cloudflare logs` |

O rollback volta o código, mas não desfaz migration nem segredo: a saída
avisa isso. Aplicar migration remota também pede `--confirm`.

## Segurança

- O token vem só de `CLOUDFLARE_API_TOKEN` ou do login do `cf`, nunca de
  argumento, log, erro ou JSON.
- Os comandos rodam sem shell, com argumentos em lista.
- O `specsfy gate database` recusa comando de D1 com `--remote` durante os
  testes: o banco publicado nunca recebe teste.
- A página da stack [Cloudflare Workers](stacks/cloudflare-workers.md) mostra
  o projeto do início ao deploy.
