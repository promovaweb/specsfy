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
Specsfy mostra o comando de instalação e para. Antes do `init`, o status
diz que o destino ainda não foi escolhido e qual destino os arquivos sugerem.

`init` age conforme o framework:

- **React com Vite:** grava `cloudflare.config.ts` e `worker/index.ts` e
  põe o plugin no `vite.config.ts`. Um `cloudflare.config.ts` que já existe
  fica como está; se ele não tiver `entrypoint`, o `init` acrescenta
  `entrypoint: "./worker/index.ts"` quando dá para fazer isso com segurança e
  avisa quando não dá, sem criar arquivo que ninguém carrega.
- **Next.js:** não cria arquivo. Mostra o comando do vinext
  (`npx vinext init --platform=cloudflare`) ou o caminho do OpenNext, e
  avisa quando o `vite.config.ts` do vinext vai quebrar o Storybook, que
  precisa de um `.storybook/vite.config.ts` próprio.

Nos dois casos, o `deploy/deploy.json` novo guarda só o que a Cloudflare usa
(nada de Postgres, Redis, túnel ou nós do Swarm), `.cloudflare/` entra no
`.gitignore` e a lista de pacotes a instalar traz só o que falta. App que usa
SQLite em arquivo, `node:sqlite` ou `better-sqlite3` recebe o aviso de que
isso não roda no Workers e de que o banco é o D1; `deploy detect` e
`check` repetem o aviso.

## Conferir e publicar

```bash
specsfy deploy cloudflare check --project .
specsfy deploy cloudflare deploy --confirm --project .
```

`check` roda o build e o ensaio (`--dry-run`) sem publicar; se o build ou o
ensaio falhar, o comando sai com erro. Sem `--confirm`, `deploy`,
`rollback`, `secrets set` e `migrations apply --remote` não rodam nada e
mostram o plano: ação, conta, Worker, ambiente (o mesmo rótulo em todas as
ações, `padrão` quando o projeto não define um) e o comando. Quando o login
tem mais de uma conta e `CLOUDFLARE_ACCOUNT_ID` não está definido, o plano
avisa que o `cf` vai recusar fora do modo interativo. A confirmação vale no
CLI e na tool, ou no diálogo do painel. Um agente nunca publica sem o seu
pedido.

No painel, com o destino Cloudflare, o menu Deploy mostra só o que serve ao
Workers e o cartão da Home descreve esse caminho; os itens do Swarm voltam
quando o destino é o Swarm.

## Versões, segredos e banco

| Ação | Comando |
| --- | --- |
| listar versões | `specsfy deploy cloudflare versions` |
| voltar uma versão | `specsfy deploy cloudflare rollback --confirm` |
| listar e gravar segredos | `specsfy deploy cloudflare secrets` (o valor entra pela entrada padrão) |
| migrations do D1 | `specsfy deploy cloudflare migrations` (local por padrão) |
| registros | `specsfy deploy cloudflare logs` |

O banco do D1 vem de `--database`, do `deploy.json` ou do binding `d1`
do `cloudflare.config.ts` (`d1_databases` no `wrangler.jsonc`); com mais
de um binding, o Specsfy pede `--database` em vez de adivinhar. As migrations
locais sempre passam `--local`, e uma falha ao listar sai como erro, nunca
como "0 pending".

O rollback volta o código, mas não desfaz migration nem segredo: a saída
avisa isso. Aplicar migration remota também pede `--confirm`.

## Segurança

- O token vem só de `CLOUDFLARE_API_TOKEN` ou do login do `cf`, nunca de
  argumento, log, erro ou JSON.
- Os comandos rodam sem shell, com argumentos em lista.
- O `specsfy gate database` recusa, durante os testes, todo comando de D1
  que escreve sem `--local` explícito, porque no `cf` o padrão é o banco
  publicado: o banco publicado nunca recebe teste.
- O Specsfy chama `versions`, `deployments` e `secrets` só com as opções
  que o `cf` 1.4.0 aceita; o próprio `cf` já devolve JSON.
- A página da stack [Cloudflare Workers](stacks/cloudflare-workers.md) mostra
  o projeto do início ao deploy.
