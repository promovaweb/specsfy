---
name: specsfy-specialist-delivery
description: Coordenar deploy em Docker Swarm via Ansible, versioning com SEMVER, desenho de CI/CD e modo pipeline para automatizar testes, build, staging, promoção por tag Git, verificação e rollback no GitHub Actions. Use para release, deploy, versão, tag, promoção e estratégias de rollout. Acione Server para Debian, Docker para imagem e Swarm, Testing para as suítes e Observability para os sinais de rollout.
---

# Entrega

Coordena versão, artefato, servidor, cluster e promoção com a mesma referência
imutável. O modo deploy executa o release, o versioning prepara e confere o
número, o ci-cd desenha a estratégia, e o pipeline integra o fluxo executável
desde o pull request até a produção.

## Quando usar

| Situação | Modo | Abra |
| --- | --- | --- |
| Fazer release ou deploy de aplicação em servidor, preparar servidor que receberá stacks Docker Swarm via Ansible, cadastrar, adicionar ou conferir máquina do ambiente | deploy | [Contrato do servidor de deploy](references/deploy.md) e [senha do Vault](references/vault.md) |
| Preparar ou conferir versão, `SEMVER`, incremento `patch`/`minor`/`major`, tag Git e alinhamento entre imagem, manifesto e deploy | versioning | [SemVer, artefatos e ordem de publicação](references/versioning.md) |
| Desenhar pipeline CI/CD, artefato e promoção entre ambientes, migrations, rollout e rollback, ou escolher entre rolling, blue-green, canary e feature flag | ci-cd | [Etapas de pipeline, estratégias e supply chain](references/ci-cd.md) e [GitHub Actions](references/github-actions.md) |
| Automatizar testes, build Docker, deploy Ansible em staging e promoção para produção | pipeline | [Pipeline de deploy](references/pipeline.md) |

Não use para:

- Estado Debian do host, playbook, role, Vault operacional ou relatório de
  servidor. Use a skill `specsfy-specialist-server`.
- `Dockerfile`, Compose, Swarm, secrets de cluster e mecânica de
  `update_config`. Use a skill `specsfy-specialist-docker`.
- Branch, merge, conflito e ciclo de release. Use a skill `specsfy-specialist-git`.
- Sinais objetivos de erro, latência e saturação que continuam, pausam ou
  revertem um rollout. Use a skill `specsfy-specialist-observability`.
- Hardening de credencial de pipeline, assinatura e supply chain. Use
  `specsfy-specialist-application-security`.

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
   Leia também `.specsfy/STACK.md` e `.specsfy/RULES.md`. Abrir
   `.specsfy/DATABASE.md` quando a entrega envolver migration ou banco.
2. Seguir o modo indicado na spec ou na tarefa
   (`Especialista: specsfy-specialist-delivery (deploy)`, `(versioning)` ou
   `(ci-cd)`, ou `(pipeline)`); sem indicação, escolher pelo "Quando usar".
3. Devolver as conclusões e dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Nunca mudar o estado da spec nem marcar gates: isso é de
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase registrar a entrega na spec, incluir o `SEMVER` (patch, minor ou major e o efeito), o commit e o
   digest, a ordem artefato → imagem → tag → release e o comando de rollback; a
   spec cita o número e o digest, não a conversa.

## Fluxo

1. Confirmar a raiz do sistema e o alvo alcançado, apresentar o plano, informar
   o progresso por etapa e encerrar com arquivos alterados, validações e
   pendências. Push, provisionamento e mudança remota só com alvo e autorização
   explícitos; a preparação local pode criar ou atualizar `SEMVER`.
2. Identificar o modo: deploy para executar a entrega, versioning para preparar
   ou conferir a versão, ci-cd para desenhar a estratégia e pipeline para
   automatizar a entrega no GitHub Actions.
3. Inspecionar `Dockerfile`, Compose, stack e `ansible/` existentes, comparando
   PHP, extensões, dependências, assets, entrypoint, usuário interno, portas,
   healthcheck e comando da aplicação. Preservar trechos personalizados e
   apresentar o diff antes de substituir arquivo sem marcações gerenciadas.
4. Acionar a skill `specsfy-specialist-server` para o estado do host e
   `specsfy-specialist-docker` para imagem, Compose e Swarm.
5. Executar a validação do modo antes de declarar a entrega concluída.

### Modo deploy

1. Ler ou preparar o `SEMVER` no modo versioning e confirmar a raiz do sistema.
2. Executar o gerador somente na primeira preparação, quando todos os destinos
   estiverem ausentes:

   ```bash
   node scripts/scaffold.mjs --project <raiz> --image <registry>/<aplicacao>
   ```

   O padrão inclui Cloudflare Tunnel na stack. Para outro proxy, gerar sem
   `cloudflared` com `--proxy external` e configurar a alternativa em etapa
   própria.

3. Levantar as máquinas uma por pergunta e registrar hostname, endereço, porta
   SSH, usuário de conexão e papel `manager` ou `worker` em
   `ansible/inventory.yml`, preservando os hosts já cadastrados.
4. Testar todos os hosts declarados antes de qualquer alteração remota:

   ```bash
   ./deploy check-hosts
   ```

5. Localizar somente chaves públicas `~/.ssh/*.pub` no controlador e
   adicioná-las ao `authorized_keys` do usuário `deploy`; nunca ler, copiar ou
   transmitir chave privada e nunca remover acessos existentes.
6. Perguntar quais senhas, tokens, chaves e keys a aplicação consome, registrar
   os nomes em `ansible/vault-fields.txt` e solicitar os valores com entrada
   oculta:

   ```bash
   ./deploy secrets
   ```

   A repetição mantém campos existentes e pergunta só os ausentes. No padrão
   Cloudflare Tunnel, incluir `vault_cloudflare_tunnel_token`, lido pelo serviço
   em `/run/secrets/cloudflare_tunnel_token`.

7. Gerar a referência da imagem com `docker-tag` e recusar tag diferente do
   `SEMVER`.
8. Revisar roles idempotentes que criam o usuário `deploy`, instalam Docker
   Engine, configuram daemon, firewall, permissões e diretórios. O playbook roda
   `docker swarm init` somente quando o manager ainda não participa de um swarm
   e usa tokens protegidos para joins.
9. Validar Ansible em syntax check, lint, check mode e duas execuções em alvo
   descartável, e a stack com `docker stack config`.
10. Com autorização para o alvo, usar `./deploy run --non-interactive` quando o
    agente executar o deploy, com senha vinda de fonte externa já configurada.
    Na ausência dela, orientar `./deploy configure-vault` no terminal da pessoa;
    preservar `./deploy run` como caminho manual. Aplicar o playbook, publicar a
    imagem versionada e executar `docker stack deploy` pelo manager.
11. Conferir réplicas, healthchecks, logs, versão e digest, e guardar o comando
    de rollback para a versão anterior.

### Modo versioning

1. Localizar a raiz do projeto e ler `SEMVER`, tags Git, changelog e artefatos
   da entrega.
2. Criar `SEMVER` somente quando ausente e a versão inicial estiver confirmada.
3. Classificar a alteração como `patch`, `minor` ou `major`, explicar o efeito e
   propor a próxima versão antes de escrever.
4. Atualizar `SEMVER` na preparação autorizada e propagar o mesmo valor para
   metadados, imagem e manifestos da entrega.
5. Executar testes e conferir que a versão é superior à publicação anterior.
6. Com autorização para publicar, enviar primeiro o artefato imutável; criar tag
   Git e GitHub Release somente depois que o artefato estiver disponível.
7. Entregar versão, digest, commit, ambientes alcançados e comandos de reversão.

O utilitário executa as operações determinísticas da versão:

```bash
node scripts/semver.mjs current --project .
node scripts/semver.mjs bump patch --project .
node scripts/semver.mjs verify 1.4.1 --project .
node scripts/semver.mjs docker-tag registry.example/app --project .
node scripts/semver.mjs verify-docker-tag registry.example/app:1.4.1 --project .
```

Depois da instalação, o caminho fica em
`specsfy-specialist-delivery/scripts/semver.mjs` dentro da biblioteca de skills
do agente.

### Modo ci-cd

Para GitHub Actions, leia [a referência de workflows](references/github-actions.md)
e verifique eventos, matriz, cache, artefatos, permissões por job, OIDC,
proteções de ambiente, reuso e concorrência.

1. Mapear commit, artefato, ambientes, aprovações necessárias e owner de cada
   promoção antes de desenhar o pipeline.
2. Tornar build e testes reproduzíveis a partir de lockfiles versionados, nunca
   resolvendo dependência "mais recente" no momento do build.
3. Produzir o artefato imutável uma única vez e promovê-lo, sem recompilação,
   entre ambientes.
4. Separar credenciais, permissões e trust boundaries por job: o job que builda
   não tem a credencial que publica em produção.
5. Coordenar migrations compatíveis entre a versão antiga e a nova durante toda
   a janela de rollout (expand/contract).
6. Definir estratégia de rollout, sinais objetivos de sucesso, condição de pausa
   e mecanismo de rollback antes do primeiro deploy real.
7. Registrar proveniência, versão, comprovação de teste e resultado do rollout
   de forma auditável.

### Modo pipeline

1. Ler [pipeline.md](references/pipeline.md). Escolher os testes com
   `specsfy-specialist-testing`, a imagem e o rollout com
   `specsfy-specialist-docker` e o acesso ao Swarm com
   `specsfy-specialist-server`.
2. Gerar o scaffold com `--pipeline` em um projeto novo. Em um projeto
   existente, comparar com o scaffold gerado em outra pasta e incorporar
   os arquivos e as adaptações necessárias.
3. Configurar inventário, Vault e secrets por ambiente no modo deploy,
   inclusive o acesso SSH e o healthcheck da aplicação.
4. Usar o modo versioning para preparar o `SEMVER`. Exigir os testes no PR,
   a publicação da imagem e a verificação de staging na `main`. Só então
   promover por tag Git, com aprovação em produção.
5. Conferir digest, réplicas, rollout e smoke HTTP. Ensaiar o rollback em
   staging e registrar o resultado junto à execução do workflow.

## Padrões

No modo deploy:

- Ler [references/vault.md](references/vault.md) antes de configurar senha,
  migrar scripts ou executar pelo agente: a fonte explícita vence ambiente e
  `ansible.cfg`, o cadastro local é alternativa e falha de fonte encerra a
  execução. Não executar `configure-vault` pela IA.
- Atualizar projeto existente por diff, preservando personalizações: o scaffold
  só sobrescreve com `--force` e não migra `./deploy` ou `ansible/`.
- Manter `SEMVER` na raiz governando imagem, manifesto, tag Git e release, com
  `compose.yaml` para desenvolvimento e `stack.yaml` para produção em Docker
  Swarm.
- No template do Specsfy para Laravel em PHP, exigir `laravel/octane` com Open
  Swoole: a imagem instala `openswoole` e Compose e stack executam
  `--server=swoole`. (regra da casa)
- Em Laravel for Go e Laravel for Rust, gerar o template do binário
  compilado. O scaffold detecta a stack por `artisan`, por `go.laravel.com`
  no `go.mod` ou por `laravel-rust` no `Cargo.toml`, e aceita
  `--stack php|go|rust`. A stack tem três serviços com a mesma imagem: `app`
  executa o binário, `worker` executa `queue:work` e `scheduler` executa
  `schedule:work`. A migration roda com `migrate --force` num container
  descartável, depois dos secrets e antes do rollout. Octane não se aplica.
- Usar Cloudflare Tunnel como entrada pública padrão, com `cloudflared` na mesma
  rede overlay e sem porta pública no Laravel; o hostname aponta para
  `http://app:8000`. Trocar só a pedido, sem gerar serviço e secret do token.
- Deixar o Ansible configurar servidor e Swarm; sequência manual de SSH não é
  procedimento principal.
- Criar o usuário `deploy`, adicionar somente ele ao grupo `docker` e atribuir a
  ele os diretórios da aplicação; manter `ansible/inventory.yml` como mapa dos
  servidores, com inclusão que preserva hosts, testa a conexão nova e só então
  configura o node e o papel. (regra da casa)
- Em nova chamada, reler a aplicação e reconciliar só o que mudou; o gerador
  serve ao primeiro bootstrap e só sobrescreve com `--force`.
- Usar módulos idempotentes e `community.docker`, com `swarm init` condicionado
  ao estado atual, managers ímpares e portas restritas aos nodes autorizados.
- Publicar uma imagem uma vez e promover o mesmo digest; guardar senhas, tokens
  e chaves em Ansible Vault com senha fora do repositório, sincronizados para
  Docker Secrets versionados por sufixo `_vN` com `no_log: true`, montados em
  `/run/secrets/<nome>` (com `<NOME>_FILE` quando suportado) e com o stack
  guardando só nomes e mounts externos.
- Declarar `update_config` (`order: start-first`, `parallelism: 1`, `delay` e
  `failure_action: rollback`) e `rollback_config` em todo serviço de aplicação
  no Docker Swarm, preservando a tag e o digest anteriores para reversão
  imediata.

No modo versioning:

- Manter `SEMVER` na raiz com uma única versão `MAJOR.MINOR.PATCH` e quebra de
  linha final.
- Usar `patch` para correção compatível, `minor` para capacidade compatível e
  `major` para mudança incompatível.
- Tratar `SEMVER` como fonte: tags Git, anotações OCI, changelog e referência da
  stack reproduzem o mesmo valor.
- Publicar imagens com tag SemVer e commit, registrar o digest e fazer o deploy
  por digest quando a plataforma permitir.
- Conferir se a tag imutável já existe antes do push; nunca substituir imagem ou
  tag publicada.

No modo ci-cd:

- Usar menor privilégio e credenciais temporárias (OIDC/STS). Fixar actions
  externas do GitHub pelo SHA completo de commit. Construir uma vez, registrar
  o digest e promover a mesma referência sem reconstruir por ambiente.
- Impedir dois deploys do mesmo serviço ao mesmo tempo e deploy de commit sem o
  pipeline de teste completo, mantendo a configuração de ambiente fora do
  artefato.
- Exigir smoke check e observabilidade ativa, tratar rollback de código e de
  dados como problemas distintos e preservar trilha auditável sem segredo.
  Detalhes em [references/ci-cd.md](references/ci-cd.md) e
  [references/github-actions.md](references/github-actions.md).

No modo pipeline:

- Usar inventário e Vault do modo deploy em cada ambiente. Guardar no manager
  a última stack verificada para reverter um rollout que falhar.
- Manter publicação sob um único workflow e serializar cada ambiente do deploy
  ao fim da verificação ou do rollback.

## Antipadrões

- Usar `latest` ou tag que não reproduza `SEMVER`.
- Executar `docker swarm init` em toda execução do playbook.
- Expor token de join, senha, chave ou token do Cloudflare Tunnel em log,
  variável aberta, `stack.yaml`, argumento, arquivo versionado ou imagem.
- Conceder `sudo` irrestrito ao usuário `deploy` sem necessidade confirmada.
- Fazer build no servidor, recompilar imagem por ambiente ou considerar o deploy
  concluído só porque o comando retornou zero.
- Alterar `SEMVER` depois da imagem compilada, criar tag Git antes de confirmar
  a imagem no registry ou recompilar o mesmo número para corrigir uma publicação.
  (regra da casa)
- Tratar a preparação local como autorização implícita para publicar.
- Manter feature flag sem owner nem expiração.
- Remover coluna antiga no mesmo deploy da migration nova, quebrando o rollback;
  usar expand e contract separados.
- Liberar secret de produção para job de pull request de fork externo.
- Liberar a promoção por tag sem verificar o staging do mesmo commit.
- Assumir o controle de uma stack existente sem registrar a referência
  anterior que o pipeline consegue restaurar.

## Validação

- Comprovar prompt manual, arquivo externo, script de cofre e configuração
  nativa em alvo descartável: sem senha válida a execução para antes dos hosts,
  com permissões `700`/`600`, confirmação de substituição e nenhum valor secreto
  na saída.
- Executar `current`, `docker-tag` e `verify-docker-tag`; comparar com a tag Git
  anterior e recusar valor igual ou inferior.
- Confirmar o usuário `deploy` no grupo `docker`, dono dos diretórios e com
  acesso ao daemon, e o Docker Engine ativo com manager alcançável e swarm
  `active`.
- Executar o playbook duas vezes; a segunda termina sem mudanças, a imagem de
  cada serviço bate com o `SEMVER` e o digest publicado, a convergência foi
  observada e o rollback ensaiado.
- Conferir que `SEMVER`, tag da imagem, anotações OCI, changelog e manifesto têm
  o mesmo valor, que o digest foi confirmado antes da tag Git e que o rollback
  aponta para versão e digest disponíveis.
- Validar o pipeline com lint, execução completa em branch segura e teste
  deliberado de falha que impede a promoção.
- Para o modo pipeline, rodar `actionlint` e `ansible-playbook --syntax-check`
  segundo [pipeline.md](references/pipeline.md#validação). Testar a promoção
  do digest e provocar uma falha de saúde para confirmar rollback.
- Conferir digest, SBOM e assinatura quando o projeto adota, e ensaiar rollout e
  rollback em ambiente representativo.
- Confirmar gates de aprovação, branch protection e permissões no provedor, não
  só no arquivo de workflow.
- Não declarar pipeline seguro, rollout concluído ou deploy entregue sem essas
  comprovações; ausência de erro no log não é prova de saúde.

## Skills relacionadas

- `specsfy-deploy` orquestra a área Deploy no Specsfy 2.0 pelos commands
  `specsfy deploy`, integrando `deploy.json`, stack, secrets, Vault e Ansible.
- `specsfy-specialist-ansible` cuida do inventário com `inventory/group_vars/`,
  dos playbooks idempotentes em `--check` e da rotação `_vN` de Docker Secrets.
- `specsfy-specialist-server` define o estado Debian do host, executa a
  automação com escrita e produz o relatório somente leitura.
- `specsfy-specialist-docker` prepara imagem, Compose e Swarm, incluindo
  `update_config`, secrets e o rollout dentro do cluster.
- `specsfy-specialist-laravel-go` e `specsfy-specialist-laravel-rust` definem
  o binário, as features e os processos que o template de Go e Rust publica.
- `specsfy-specialist-git` entrega a branch e a tag corretas no Gitflow e
  resolve conflito já aberto.
- `specsfy-specialist-observability` fornece os sinais objetivos que continuam,
  pausam ou revertem um rollout.
- `specsfy-specialist-application-security` revisa credencial de pipeline,
  assinatura de artefato e supply chain.
- `specsfy-specialist-cloudflare` e `specsfy-specialist-n8n` recebem a
  promoção coordenada aqui, e `specsfy-specialist-testing` prova a versão
  promovida antes da tag.
- `specsfy-specialist-rails` para build de imagem, healthcheck `/up`, Solid Queue e deploy de aplicações Rails (Kamal ou Docker Swarm).
- `specsfy-specialist-go` para build multi-stage do binário estático com `embed.FS` e deploy de serviços Go.
- `specsfy-specialist-termfy` para empacotamento estático `CGO_ENABLED=0`, GoReleaser e container de binários Termfy Go com modo web.
- `specsfy-specialist-rust` para build multi-stage release e deploy de serviços `axum`.
- `specsfy-specialist-bun` para empacotamento em container `oven/bun` ou executável único com `bun build --compile`.
- `specsfy-specialist-nestjs` para build multi-stage, processos de API e worker BullMQ e `enableShutdownHooks()` em produção.
- `specsfy-specialist-fastapi` para container multi-stage com `uv sync --frozen`, `uvicorn` e `lifespan` em produção.
- `specsfy-specialist-django` para build de assets `django-vite`/`collectstatic`, Gunicorn/Uvicorn e workers assíncronos.
- `specsfy-specialist-dotnet` para imagem multi-stage .NET, `dotnet ef migrations bundle` e healthchecks em produção.
- `specsfy-specialist-spring-boot` para empacotamento `bootJar`/container JVM, Flyway no deploy e `server.shutdown=graceful`.

Leia [references/standards.md](references/standards.md) para os padrões comuns,
o índice dos modos e as fontes oficiais, [references/deploy.md](references/deploy.md)
para o contrato do servidor, [references/vault.md](references/vault.md) para as
fontes de senha, [references/versioning.md](references/versioning.md) para a
correspondência entre artefatos e [references/ci-cd.md](references/ci-cd.md) para
pipeline, estratégias e supply chain.
