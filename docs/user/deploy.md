# Como funciona o Deploy da aplicação

Deploy não começa no servidor. Ele começa quando a entrega recebe um número
que acompanha o código, a imagem e o manifesto até o ambiente de destino.

O Specsfy usa um arquivo chamado `SEMVER` na raiz do projeto para manter essa
identidade. As skills de Docker, servidor e entrega consultam o mesmo valor.
Assim, você consegue responder qual código foi compilado, qual imagem chegou ao
registry e qual versão está ativa no cluster.

Este capítulo acompanha o percurso completo. A aplicação sai de uma mudança
validada, vira uma imagem imutável, passa pela preparação do servidor e chega
ao Docker Swarm com um caminho conhecido de rollback.

## Área Deploy no Specsfy 2.0

No Specsfy 2.0, a área **Deploy** centraliza esse percurso na pasta `deploy/` do projeto a partir de `deploy/deploy.json` (gerenciado apenas pelos commands `specsfy deploy` e pelas tools MCP `deploy_*`). A skill `specsfy-deploy` orquestra detecção de runtime, `Dockerfile` multi-stage, `deploy dockerfile explain`, build com log em `deploy/builds/`, `deploy image layers`, variáveis e Docker Secrets em `/run/secrets/`, Ansible Vault (`deploy/ansible/inventory/group_vars/all/vault.yml`), playbooks em `--check` e topologia com Cloudflare Tunnel (ou Traefik). No kit de agentes, `deploy` conduz a área inteira e `docker` atua sobre `Dockerfile`, build, logs e camadas de imagem.

## O arquivo SEMVER

`SEMVER` contém uma única linha com a versão preparada. Você pode abrir o
arquivo a qualquer momento e comparar esse valor com a imagem que será
publicada:

```text
1.4.0
```

O formato segue `MAJOR.MINOR.PATCH`. Cada parte comunica um tipo diferente de
mudança e impede que uma correção pareça uma quebra de compatibilidade:

- aumente `PATCH` para uma correção compatível, como `1.4.0` para `1.4.1`.
- aumente `MINOR` para uma capacidade nova e compatível, como `1.4.1` para
  `1.5.0`.
- aumente `MAJOR` quando a interface pública perde a compatibilidade, como
  `1.5.0` para `2.0.0`.

A skill `specsfy-specialist-delivery` analisa o alcance da entrega, propõe o
incremento e explica a consequência. Durante a preparação autorizada, ela
atualiza o arquivo. Publicar imagem, criar tag, abrir uma GitHub Release ou
alterar um servidor continua dependendo de autorização explícita.

Se o projeto ainda não tiver o arquivo, informe a versão inicial:

```bash
node .agents/skills/specsfy-specialist-delivery/scripts/semver.mjs \
  init --initial 1.0.0 --project .
```

O mesmo utilitário permite consultar a versão antes de qualquer alteração e
incrementá-la depois que o alcance da entrega estiver confirmado:

```bash
node .agents/skills/specsfy-specialist-delivery/scripts/semver.mjs \
  current --project .

node .agents/skills/specsfy-specialist-delivery/scripts/semver.mjs \
  bump patch --project .
```

O caminho pode mudar conforme a biblioteca de skills do agente. O contrato
permanece o mesmo: `SEMVER` fica na raiz do projeto do usuário.

## Uma identidade, vários pontos de conferência

A versão preparada precisa aparecer nos artefatos que representam a entrega:

| Ponto | Exemplo para a versão `1.4.0` |
| --- | --- |
| Fonte local | `SEMVER` contém `1.4.0` |
| Changelog | seção da versão `1.4.0` |
| Imagem | `registry.example/app:1.4.0` |
| Anotação OCI | `org.opencontainers.image.version=1.4.0` |
| Manifesto | serviço aponta para `1.4.0` ou para seu digest |
| Git | tag `v1.4.0` |
| GitHub | release `v1.4.0` |

O commit também pode gerar uma tag de imagem, como `git-a1b2c3d`. Depois da
publicação, o digest `sha256:...` identifica o conteúdo exato promovido. O
número explica a evolução de forma legível, enquanto o digest garante que todos os nodes
baixem os mesmos bytes.

```mermaid
flowchart TD
  P[Solicitação em linguagem natural] --> D[specsfy-specialist-delivery]
  D --> I[Lista dos servidores]
  I --> C[Teste das conexões]
  C --> K[Chaves públicas para deploy]
  D --> S[SEMVER]
  D --> V[Secrets no Ansible Vault]
  S --> T[Testes da aplicação]
  T --> B[Build único]
  B --> R[Registry e digest]
  R --> G[Tag Git e GitHub Release]
  K --> A[Ansible]
  V --> A
  R --> A
  A --> W[Managers e workers do Docker Swarm]
  W --> O[Stack, réplicas e healthchecks]
```

## Como as skills trabalham juntas

Você não precisa chamar cada especialista manualmente durante um fluxo de
deploy. O catálogo declara as relações necessárias.

Use a skill `specsfy-specialist-delivery` como entrada única para um release ou deploy
completo. Ela gera a base operacional com:

```bash
node .agents/skills/specsfy-specialist-delivery/scripts/scaffold.mjs \
  --project . \
  --image registry.example/org/aplicacao
```

O comando lê `SEMVER` na raiz e cria o `Dockerfile`, o `compose.yaml` para
desenvolvimento, o `stack.yaml` para produção e a pasta `ansible/`. Em
Laravel em PHP, a imagem usa Open Swoole e a aplicação executa Octane com
`--server=swoole`. Em Laravel for Go e Laravel for Rust, a imagem leva o
binário compilado e a stack ganha os serviços `worker` (`queue:work`) e
`scheduler` (`schedule:work`). O gerador detecta a stack pelo projeto e aceita
`--stack php|go|rust`. O
playbook cria o usuário `deploy`, instala o Docker Engine, ativa o Docker
Swarm e publica a stack pelo manager. Se algum desses arquivos já existir, o gerador
encerra sem sobrescrever o conteúdo.

Por padrão, a stack também cria o serviço `cloudflared`. Ele participa da
mesma rede overlay da aplicação e encaminha o hostname público para
`http://app:8000`. A conexão parte do container para o Cloudflare, por isso o
serviço Laravel não publica a porta `8000` no host de produção.

```mermaid
flowchart LR
  C[Cloudflare] <-->|conexões de saída| T[cloudflared]
  T -->|rede overlay: http://app:8000| A[Laravel Octane]
  S[Docker Secret] -->|arquivo montado| T
```

O token do túnel entra no Ansible Vault como
`vault_cloudflare_tunnel_token`. O playbook o converte no Docker Secret
externo `cloudflare_tunnel_token`, montado em arquivo no container. A stack
usa `--token-file`; o valor não aparece no YAML, nos argumentos do processo ou
no repositório.

Para usar Nginx, Traefik, HAProxy ou outro ingresso, informe essa escolha ao
solicitar o deploy. A geração usa `--proxy external`, não cria `cloudflared` e
deixa a configuração pública para a alternativa escolhida. O Cloudflare Tunnel só é
omitido depois dessa escolha explícita.

### Opções do scaffold

| Opção | Obrigatória | Padrão | Resultado |
| --- | --- | --- | --- |
| `--project <caminho>` | sim | nenhum | define a raiz que contém `SEMVER` |
| `--image <nome>` | sim | nenhum | define a imagem sem tag nem digest |
| `--proxy <tipo>` | não | `cloudflare-tunnel` | aceita o padrão ou `external` |

O gerador grava os arquivos no projeto indicado e encerra sem alterações se
algum destino já existir. Ele também recusa `SEMVER` inválido, imagem com tag
ou digest e valor de proxy desconhecido. Estes exemplos mostram as formas de
uso da interface:

```bash
node scripts/scaffold.mjs --project . --image registry.example/app

node scripts/scaffold.mjs --project /srv/minha-app --image ghcr.io/org/app

node scripts/scaffold.mjs --project . --image registry.example/app \
  --proxy cloudflare-tunnel

node scripts/scaffold.mjs --project . --image registry.example/app \
  --proxy external

node scripts/scaffold.mjs --project ../api --image ghcr.io/org/api \
  --proxy external
```

Depois da geração, a skill pergunta quais senhas, tokens e chaves a aplicação
consome e registra os nomes em `ansible/vault-fields.txt`. O utilitário
solicita cada valor com entrada oculta. A senha do Vault vem da configuração
externa ou do terminal, conforme o modo escolhido:

```bash
./deploy secrets
```

Cada resposta é adicionada automaticamente ao `vault.yml` como variável
criptografada. O playbook transforma essas variáveis em Docker Secrets. A
stack mantém somente os nomes externos e não recebe os valores protegidos.
Quando você repete o comando, ele preserva os campos existentes e pergunta
apenas pelos que ainda faltam.

O próximo capítulo, [Servidores, conexões e comandos de
deploy](deploy-operations.md), mostra a árvore criada no projeto, o cadastro de
máquinas, o usuário `deploy`, a sincronização das chaves públicas e os comandos
curtos para outro painel do Herdr.

### Versionamento prepara a entrega

`specsfy-specialist-delivery` lê o estado atual, propõe `patch`, `minor` ou
`major` e atualiza `SEMVER`. Ela compara o valor com a publicação anterior e
recusa reutilizar um número já publicado.

### Docker produz a imagem

`specsfy-specialist-docker` carrega a versão quando a imagem deixa de servir
apenas ao desenvolvimento local. O build recebe a tag SemVer, a tag do commit
e as anotações OCI. A mesma imagem serve HTTP, filas, scheduler ou outros
processos, com comandos próprios.

A imagem é compilada uma única vez. Staging e produção recebem o mesmo digest,
sem um novo build por ambiente.

### Servidor e Ansible preparam os hosts

`specsfy-specialist-server` confere `SEMVER`, imagem e manifestos no
preflight. Depois, prepara o Debian, autentica no registry, instala os arquivos
versionados e valida a stack antes da escrita no cluster.

Comece pelo check mode com a opção `--check`. Limite os hosts com `--limit` e
aplique lotes com `serial` quando a alteração alcançar várias máquinas. Os
segredos ficam no Ansible Vault ou em um cofre externo, fora do repositório.

### Docker Swarm aplica a versão

`specsfy-specialist-docker` recebe uma imagem já publicada. O arquivo de
stack aponta para a tag conferida ou, de preferência, para o digest. O Swarm
distribui as réplicas, respeita healthchecks e executa `update_config`.

O retorno de `docker stack deploy` apenas confirma que o comando foi aceito.
A entrega termina quando as réplicas convergem e os sinais da aplicação
permanecem saudáveis.

## Sequência de uma entrega

### 1. Prepare a versão

Revise a mudança concluída, escolha o incremento e atualize o changelog junto
com `SEMVER`. Confirme que a versão é superior à tag mais recente.

```bash
VERSION=$(tr -d '\n' < SEMVER)
git tag --list "v${VERSION}"
```

Esse comando consulta o Git sem criar a tag. Uma linha vazia confirma que a
versão ainda não foi usada no repositório local.

### 2. Teste e compile uma vez

Rode a suíte do projeto antes do build e informe a versão e o commit como
metadados da imagem:

```bash
VERSION=$(tr -d '\n' < SEMVER)
COMMIT=$(git rev-parse --short=12 HEAD)

docker build \
  --label "org.opencontainers.image.version=${VERSION}" \
  --label "org.opencontainers.image.revision=${COMMIT}" \
  --tag "registry.example/app:${VERSION}" \
  --tag "registry.example/app:git-${COMMIT}" \
  .
```

Antes do push, confirme que a tag SemVer ainda não existe no registry, porque
uma tag publicada é imutável. Para corrigir o conteúdo, prepare um novo
`PATCH`.

### 3. Publique o artefato antes da tag Git

Com autorização explícita, envie a imagem e confira o digest retornado. Só
depois crie `v1.4.0` no Git e a GitHub Release correspondente.

Essa ordem evita uma release pública sem imagem disponível. Ela também mantém
um caminho simples para repetir o deploy sem recompilar.

### 4. Valide os hosts e a stack

O preflight do Ansible reúne as condições que precisam estar visíveis antes da
escrita no cluster. A leitura deve confirmar:

- acesso aos hosts e ao registry.
- versão do Docker Engine e papel de cada node.
- presença das redes externas necessárias.
- existência dos Docker Secrets esperados.
- serviço `cloudflared` na rede overlay, salvo quando outro proxy foi escolhido.
- token do túnel entregue por Docker Secret, sem valor literal na stack.
- versão do manifesto igual ao conteúdo de `SEMVER`.
- acesso ao digest publicado.
- sintaxe aceita por `docker stack config`.

Check mode prepara essa leitura sem implantar a stack. Depois da autorização,
o playbook copia os manifestos e chama o deploy na ordem das dependências.

### 5. Observe a convergência

Depois de `docker stack deploy`, acompanhe cada serviço até que a quantidade de
réplicas ativas corresponda à quantidade desejada:

```bash
docker stack services minha-stack
docker service ps minha-stack_web
docker service logs --since 10m minha-stack_web
```

Compare réplicas desejadas e ativas, healthchecks, taxa de erro, latência e
consumo de recursos. Defina um prazo máximo para a convergência. Se o serviço
não estabilizar, interrompa a promoção e use a versão anterior já publicada.

## Migrations durante o rollout

Em um rolling update, versões antiga e nova podem executar ao mesmo tempo. A
alteração do banco precisa aceitar essa convivência.

Use o percurso expand/contract para separar a mudança compatível da remoção do
formato anterior:

1. adicione coluna, tabela ou índice sem remover o contrato antigo.
2. publique código que entende os dois formatos.
3. migre ou preencha os registros necessários.
4. confirme que nenhum processo antigo depende do formato anterior.
5. remova o contrato antigo em outra versão.

Execute a migration por uma única tarefa ou réplica. Se dois containers
tentarem alterar o mesmo schema, o rollout pode parar no meio da atualização.
Os serviços HTTP e os workers não devem disputar a mesma migration.

## Rollback faz parte da preparação

Registre a versão anterior e seu digest no início do deploy. O rollback de
código volta a stack para essa imagem, enquanto o rollback do banco de dados é
outro procedimento, porque algumas migrations não podem ser desfeitas sem
perda.

Um plano mínimo deixa registrada a imagem que voltará ao ar, a relação com o
banco e os sinais usados para interromper o rollout. Ele informa:

- versão e digest anteriores.
- comando para restaurar a referência da stack.
- compatibilidade do banco com a versão anterior.
- sinais que interrompem o rollout.
- pessoa responsável por acompanhar a recuperação.

No Swarm, `rollback_config` define paralelismo, intervalo, ordem e resposta a
falhas. Teste esse percurso em um ambiente representativo antes da primeira
execução em produção.

## Exemplo completo

Considere uma aplicação na versão `1.3.2` cuja entrega adiciona um endpoint
sem quebrar clientes existentes. A skill propõe `minor` e o `SEMVER` vai para
`1.4.0`.

O pipeline testa o commit, cria `app:1.4.0` e `app:git-a1b2c3d`, publica ambas
e registra o digest. A tag Git `v1.4.0` é criada depois dessa confirmação. O
Ansible valida os nodes e instala o manifesto. O Swarm promove o digest com
`start-first`, observa a convergência e mantém `1.3.2` disponível para
rollback.

Ao final, o `SEMVER` e o changelog registram a mesma versão da imagem, do
manifesto, da tag Git e da GitHub Release.

## Antes de considerar o deploy concluído

- `SEMVER` contém a versão preparada.
- A versão é superior à última publicação.
- Testes e build partiram do mesmo commit.
- A imagem SemVer e a imagem do commit apontam para o mesmo digest.
- O manifesto usa a imagem conferida.
- A tag Git foi criada depois da publicação da imagem.
- O preflight do Ansible passou no ambiente correto.
- A stack convergiu e os sinais permaneceram saudáveis.
- A versão anterior continua disponível para rollback.
- O resultado foi registrado na especificação e no changelog.

Para conhecer cada especialista, continue em [Skills
especialistas](specialists.md). O capítulo [Uso avançado](advanced-usage.md)
reúne pipelines e automações adicionais para levar o Specsfy à integração
contínua.

## Justificativa de tamanho

Este capítulo mantém no mesmo percurso a versão, o artefato, a preparação dos
hosts e o funcionamento do cluster. A leitura conjunta permite conferir a passagem
do `SEMVER` ao runtime sem separar etapas que dependem umas das outras.
