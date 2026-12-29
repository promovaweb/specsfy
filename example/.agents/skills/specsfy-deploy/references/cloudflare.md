# Cloudflare Workers pelo terminal

Referência da skill `specsfy-deploy` para o destino `target: "cloudflare"`. O
Specsfy opera o Worker pelo CLI oficial instalado no projeto e nunca guarda
token: a autenticação vem do login da ferramenta ou de `CLOUDFLARE_API_TOKEN`.

## Qual ferramenta o Specsfy usa

| Situação do projeto | Ferramenta | Observação |
| --- | --- | --- |
| Projeto novo | `cf` (pacote npm `cf`) | `deploy cloudflare init` gera `cloudflare.config.ts`. |
| Tem `cloudflare.config.ts` | `cf` | Formato `defineConfig` de `cf/config`. |
| Tem `wrangler.jsonc`, `wrangler.json` ou `wrangler.toml` e não tem `cloudflare.config.ts` | `wrangler` do projeto | A migração para o `cf` é opcional: `cf migrate --dry-run` e depois `cf migrate`. |

O binário de `node_modules/.bin` vem antes do global. Quando a ferramenta
falta, o command para e mostra o comando de instalação do gerenciador do
projeto (`bun add -d cf`, `npm install -D cf`, `pnpm add -D wrangler`). A
skill repassa esse comando à pessoa e não instala nada sem o aceite dela. A
versão da ferramenta sai do `package.json` do projeto.

## Passo a passo

1. **Escolher o destino.** Rode `specsfy deploy detect`. Com sinais de
   Cloudflare (`cloudflare.config.ts`, `wrangler.*`, `@cloudflare/vite-plugin`,
   `vinext` ou `@opennextjs/cloudflare`), o relatório sugere `cloudflare`.
   Confirme com a pessoa e rode `specsfy deploy init --target cloudflare`.
2. **Preparar o projeto.** Rode `specsfy deploy cloudflare init`. Num projeto
   React com Vite, ele cria `cloudflare.config.ts` (SPA nos assets e o Worker
   de `worker/index.ts` respondendo em `/api/*`), cria `worker/index.ts` e
   acrescenta `cloudflare()` ao `vite.config` quando o arquivo é simples.
   Nada é sobrescrito sem `--force`. Grave o banco D1 com
   `--database <id>` quando houver migrations.
3. **Instalar as ferramentas.** Repasse à pessoa o comando que o `init`
   listou, por exemplo `bun add -d cf @cloudflare/vite-plugin`.
4. **Entrar na conta.** A pessoa roda `cf auth login` (ou `wrangler login`)
   no terminal, ou define `CLOUDFLARE_API_TOKEN` e, com mais de uma conta,
   `CLOUDFLARE_ACCOUNT_ID`. Nunca peça o token no chat nem o passe em
   argumento.
5. **Conferir.** `specsfy deploy cloudflare status` mostra ferramenta,
   versão, login, contas, Worker e a versão no ar, sem e-mail nem token.
   `specsfy deploy cloudflare check` roda `cf build` e
   `cf deploy --dry-run --prebuilt` (ou o build do projeto e
   `wrangler deploy --dry-run`) sem enviar nada.
6. **Segredos.** `specsfy deploy cloudflare secrets list` lista os nomes. A
   pessoa grava cada valor no próprio terminal:
   `specsfy deploy cloudflare secrets set API_KEY --confirm`, com o valor no
   prompt oculto ou no stdin. A gravação não existe como tool MCP.
7. **Migrations do D1.** `specsfy deploy cloudflare migrations list` e
   `migrations apply` usam o banco local por padrão. O `cf` exige o ID do
   banco (UUID de `cf d1 list`); nome e binding são recusados. Aplicar no
   remoto pede `--remote --confirm` e autorização da pessoa.
8. **Publicar.** Só quando a pessoa pedir:
   `specsfy deploy cloudflare deploy --confirm --message "<versão>"`. Antes,
   rode o command sem `--confirm` e mostre o plano: conta, Worker, ambiente,
   ação e comando.
9. **Acompanhar.** `specsfy deploy cloudflare versions` mostra as versões e a
   fatia de tráfego. `specsfy deploy cloudflare logs --seconds 30` escuta os
   registros ao vivo e devolve as linhas redigidas.
10. **Voltar versão.** `specsfy deploy cloudflare rollback <version-id>
    --confirm` passa 100% do tráfego para a versão escolhida. O rollback não
    desfaz migrations do D1 nem segredos gravados depois daquela versão: diga
    isso à pessoa antes de confirmar.

## Ambientes

`cloudflare.environment` no `deploy.json` (ou `--env` nos commands) vira
`--mode <nome>` no `cf` e `--env <nome>` no `wrangler`. Vazio usa o padrão do
projeto.

## CI

No pipeline, defina `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` como
segredos do provedor de CI e rode o deploy da própria ferramenta
(`cf deploy` ou `wrangler deploy`) depois do build e dos testes.

## Next.js no Workers

Há três CLIs envolvidas quando o frontend é Next.js:

- **vinext:** a documentação oficial da Cloudflare recomenda o vinext para
  Next.js no Workers. Ele está em beta. `vinext init` faz a migração sem
  apagar a configuração do Next.js.
- **OpenNext** (`@opennextjs/cloudflare`): segue mantido para quem já usa.
  Projeto com ele fica no `wrangler` do projeto.
- **cf** ou **wrangler:** publicam o Worker gerado, pelos commands acima.

Confira a documentação oficial da versão instalada antes de citar outra
opção dessas ferramentas.

## Limites

- Nunca publique, faça rollback, grave segredo ou aplique migration remota
  sem pedido da pessoa e sem mostrar o plano.
- Nunca leia, imprima ou peça o valor de `CLOUDFLARE_API_TOKEN`.
- Não edite `deploy/deploy.json` à mão: use `deploy cloudflare init` e
  `deploy init --target`.
