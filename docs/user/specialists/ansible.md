# Ansible

O especialista Ansible orienta a camada de automação de infraestrutura e entrega em Docker Swarm da área Deploy: estrutura do inventário com `group_vars` dentro de `inventory/`, Ansible Vault com senha fora do repositório, playbooks idempotentes, conferência prévia em `--check` e sincronização versionada (`_vN`) de Docker Secrets.

## Quando usar

- Você vai estruturar ou revisar `deploy/ansible/` (`ansible.cfg`, `inventory/hosts.yml`, `inventory/group_vars/all/vars.yml` e `vault.yml`).
- Precisa configurar o Ansible Vault mantendo a senha no cofre do binário `specsfy`, nunca dentro do repositório Git.
- Vai escrever ou auditar os playbooks `setup.yml`, `swarm.yml`, `secrets.yml` e `deploy.yml` com idempotência comprovada.
- Precisa sincronizar segredos do Vault para Docker Secrets no Swarm com rotação versionada por sufixo `_vN`.

## Como ele trabalha

1. Inspeciona `deploy/ansible/`, o `ansible.cfg` e o resultado de `specsfy deploy doctor`.
2. Confirma que `group_vars/` permanece dentro de `deploy/ansible/inventory/`, onde o Ansible carrega as variáveis de grupo.
3. Confirma que a senha do Vault está fora do repositório (no cofre do binário ou em arquivo/script externo não versionado).
4. Mantém os playbooks declarativos com FQCN, `become` restrito às tarefas necessárias e `no_log: true` em toda tarefa que toca segredo.
5. Executa `ansible-playbook --syntax-check` e `specsfy deploy ansible check` (`--check --diff`) antes de qualquer aplicação remota.
6. Sincroniza secrets do Vault para Docker Secrets versionados (`_vN`) via `specsfy deploy vault sync` ou `secrets.yml` e só aplica `deploy.yml` após autorização explícita.

## Padrões principais

- `group_vars/` sempre dentro de `deploy/ansible/inventory/`.
- Senha do Vault sempre fora do Git.
- `no_log: true` em toda tarefa com segredo ou token de join do Swarm.
- Docker Secrets versionados com sufixo `_vN` para permitir rotação sem erro de imutabilidade.
- Duas execuções consecutivas no mesmo alvo terminam sem tarefas `changed` na segunda rodada.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-ansible --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [Servidor](server.md) define o baseline Debian do host, systemd, nftables e relatório somente leitura.
- [Docker](docker.md) cuida de Dockerfile, imagem, redes overlay e especificação do stack Swarm.
- [Entrega](delivery.md) coordena `SEMVER`, digest imutável e pipelines CI/CD.
- [Cloudflare](cloudflare.md) configura o Cloudflare Tunnel cujo token entra no Vault.
- [Segurança de Aplicações](application-security.md) orienta política de rotação e auditoria de segredos.

## Referência técnica

As instruções completas que o agente segue estão no [SKILL.md do especialista](../../../specialists/specsfy-specialist-ansible/SKILL.md) e em [standards.md](../../../specialists/specsfy-specialist-ansible/references/standards.md).
