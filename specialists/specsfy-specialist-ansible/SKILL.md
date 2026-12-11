---
name: specsfy-specialist-ansible
description: Automatizar provisionamento de servidores, Docker Swarm, Ansible Vault e sincronização de Docker Secrets com inventário em `deploy/ansible/inventory/`, `group_vars` dentro de `inventory/`, playbooks idempotentes e execução em `--check` antes de aplicar. Use para estruturar `ansible.cfg`, `hosts.yml`, `inventory/group_vars/all/vault.yml`, playbooks `setup.yml`, `swarm.yml`, `secrets.yml` e `deploy.yml`, rotação de secrets com sufixo `_vN` e conferência por `specsfy deploy ansible` e `specsfy deploy vault`. Não use para hardening Debian isolado ou relatório somente leitura (`specsfy-specialist-server`), para Dockerfile e build de imagem (`specsfy-specialist-docker`) nem para versionamento `SEMVER` e pipelines CI/CD (`specsfy-specialist-delivery`).
---

# Ansible

Governa a camada de automação de infraestrutura e entrega em Docker Swarm via Ansible: inventário com `group_vars` dentro de `inventory/`, Ansible Vault com senha fora do repositório, playbooks idempotentes, conferência prévia em `--check` e sincronização versionada de Docker Secrets com sufixo `_vN`.

## Quando usar

| Situação | Abra |
| --- | --- |
| Estruturar `deploy/ansible/`, `ansible.cfg`, `inventory/hosts.yml` e `inventory/group_vars/all/` | [Padrões de inventário, Vault e playbooks](references/standards.md) |
| Configurar Ansible Vault com senha fora do repositório e sincronizar Docker Secrets versionados (`_vN`) | [Vault e rotação `_vN`](references/standards.md#vault-e-sincronização-de-docker-secrets) |
| Escrever, revisar ou validar playbooks idempotentes (`setup.yml`, `swarm.yml`, `secrets.yml`, `deploy.yml`) com `--check` | [Playbooks idempotentes e validação](references/standards.md#playbooks-idempotentes-e-check-mode) |

Não use para:

- Hardening Debian isolado, unidades systemd, nftables ou relatório somente leitura de servidor. Use a skill `specsfy-specialist-server`.
- `Dockerfile`, camadas de imagem, Compose local ou `update_config` do Swarm. Use a skill `specsfy-specialist-docker`.
- Controle de `SEMVER`, ordem de publicação de artefato e workflows CI/CD. Use a skill `specsfy-specialist-delivery`.
- Configuração de DNS, WAF, Access ou rotas do Cloudflare Tunnel. Use a skill `specsfy-specialist-cloudflare`.
- Modelagem de ameaças, política de rotação e auditoria de credenciais além do Vault. Use a skill `specsfy-specialist-application-security`.

Combine com a skill `specsfy-deploy` para operar todo o fluxo via commands `specsfy deploy ansible` e `specsfy deploy vault`, sem editar `deploy/deploy.json` manualmente.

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
   pertinente à fase. Leia também `.specsfy/STACK.md`, `.specsfy/RULES.md` e
   `deploy/deploy.json` (somente leitura via `specsfy deploy show`).
2. Use o formato `Especialista: specsfy-specialist-ansible` na spec e na tarefa.
3. Devolva a conclusão e as pendências no destino indicado no item 1, no próprio
   backlog, na spec ou na tarefa da fase.
4. Nunca mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a tarefa tocar playbooks, inventário ou Vault, confirme o caminho
   `deploy/ansible/inventory/group_vars/all/vault.yml`, a senha fora do
   repositório e a lista de secrets sincronizados com sufixo `_vN`.

## Fluxo

1. Leia [references/standards.md](references/standards.md) e inspecione a
   árvore `deploy/ansible/`, o `ansible.cfg`, as coleções instaladas e o estado
   retornado por `specsfy deploy doctor`.
2. Confirme o inventário em `deploy/ansible/inventory/hosts.yml` e garanta que
   `group_vars/` permaneça dentro de `inventory/` (`inventory/group_vars/all/vars.yml`
   e `inventory/group_vars/all/vault.yml`). Fora de `inventory/`, o Ansible não
   carrega as variáveis de grupo.
3. Confirme que a senha do Ansible Vault está fora do repositório (no cofre do
   binário `specsfy` via `getCredential` ou em arquivo/script externo não
   versionado). Nunca leia, imprima ou cole a senha em texto na conversa.
4. Modele ou revise os playbooks (`setup.yml`, `swarm.yml`, `secrets.yml`,
   `deploy.yml`) usando módulos declarativos com FQCN, `become` restrito à
   tarefa que precisa e `no_log: true` em toda tarefa que manipule segredo.
5. Para secrets do Docker Swarm, sincronize do Vault criando secrets imutáveis
   com sufixo versionado (`<nome>_v1`, `<nome>_v2`) via `specsfy deploy vault sync`
   ou `secrets.yml`, atualizando a referência no stack antes de remover a versão
   anterior.
6. Execute `ansible-playbook --syntax-check` e `specsfy deploy ansible check`
   (`--check --diff` sem expor segredos) antes de qualquer escrita remota.
7. Somente com `--check` limpo, alvo confirmado e autorização expressa da
   pessoa, aplique o playbook via `specsfy deploy ansible run <playbook>` e
   confirme a idempotência com uma segunda execução sem tarefas `changed`.

## Padrões

- Manter `group_vars/` dentro de `deploy/ansible/inventory/` (`inventory/group_vars/all/vars.yml`
  e `inventory/group_vars/all/vault.yml`). (regra da casa)
- Guardar a senha do Vault fora do repositório Git, usando o cofre do binário
  `specsfy` (`getCredential`) ou fonte externa com permissão `0600`.
- Usar FQCN (`ansible.builtin.*`, `community.docker.*`) e módulos declarativos
  no lugar de `shell` ou `command` sempre que existir módulo nativo.
- Declarar `no_log: true` em toda tarefa que crie, leia ou sincronize secret,
  token de join do Swarm ou credencial do Vault.
- Versionar todo Docker Secret por sufixo numérico (`<swarmName>_vN`) ao
  sincronizar o Vault com o Swarm; nunca tentar editar um secret in-place.
- Rodar `specsfy deploy ansible check` (`--check --diff`) antes de aplicar
  qualquer playbook em staging ou produção.
- Garantir idempotência real: tarefas `command`/`shell` inevitáveis devem
  declarar `creates`, `removes` ou `changed_when` fiel ao estado real.
- Restringir `become: true` apenas às tarefas que exigem privilégio e usar
  `serial` / `--limit` ao aplicar em múltiplos nós.

## Antipadrões

- Colocar `group_vars/` fora de `inventory/`: o Ansible ignora silenciosamente
  as variáveis de grupo e o playbook falha ou aplica defaults errados.
- Salvar senha do Vault em arquivo versionado, comentário, variável de ambiente
  exposta em log ou argumento de linha de comando: compromete todo o cofre.
- Tentar sobrescrever um Docker Secret existente sem versionar com `_vN`: o
  Swarm rejeita a atualização enquanto o secret estiver montado em algum
  serviço.
- Aplicar playbook direto em produção sem `--check` prévio e sem `--limit`:
  propaga erro de sintaxe ou de variável a todos os nós de uma vez.
- Usar `shell` sem `changed_when` ou notificar handler sem mudança real:
  reinicia serviços saudáveis a cada execução e destrói a idempotência.

## Validação

- `ansible-playbook --syntax-check` passa sem erros em todos os playbooks de
  `deploy/ansible/playbooks/`.
- `specsfy deploy ansible check` (ou `ansible-playbook --check --diff`) executa
  sem erros e sem expor valores do Vault no diff ou nos logs.
- Duas execuções consecutivas no ambiente de teste resultam em zero tarefas
  `changed` na segunda rodada, comprovando idempotência.
- `specsfy deploy vault status` mostra todos os secrets com status `in-vault`
  ou `synced`, e `docker secret ls` no manager confirma os nomes versionados
  `<nome>_vN`.
- Não declarar automação idempotente, Vault protegido ou sincronização concluída
  sem executar e conferir os itens acima.

## Skills relacionadas

- `specsfy-deploy` orquestra toda a área Deploy, incluindo `deploy.json`,
  `specsfy deploy vault` e `specsfy deploy ansible`.
- `specsfy-specialist-server` define o baseline Debian do host, systemd,
  nftables e o relatório somente leitura de servidor; este especialista cuida
  da estrutura Ansible, do Vault e dos playbooks de entrega.
- `specsfy-specialist-docker` governa Dockerfile, imagem, redes overlay e
  especificação do stack Swarm consumido por `deploy.yml`.
- `specsfy-specialist-delivery` coordena `SEMVER`, digest imutável e pipelines
  CI/CD que disparam os playbooks.
- `specsfy-specialist-cloudflare` define o Cloudflare Tunnel cujo token entra no
  Vault e vira Docker Secret via `secrets.yml`.
- `specsfy-specialist-application-security` orienta políticas de rotação,
  privilégio mínimo e auditoria de segredos fora do escopo do playbook.

Leia [references/standards.md](references/standards.md) para a árvore canônica,
precedência de variáveis, Vault, rotação `_vN` de Docker Secrets e fontes
oficiais.
