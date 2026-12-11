# Padrões de Ansible para Docker Swarm e Vault

Referência técnica de `specsfy-specialist-ansible`.

## Árvore canônica em `deploy/ansible/`

```text
deploy/ansible/
├── ansible.cfg
├── inventory/
│   ├── hosts.yml
│   └── group_vars/
│       └── all/
│           ├── vars.yml        # variáveis não secretas (versionadas)
│           └── vault.yml       # variáveis secretas cifradas (ansible-vault)
└── playbooks/
    ├── setup.yml               # pacotes base, usuário operacional, Docker Engine, firewall
    ├── swarm.yml               # docker swarm init/join, labels de nós, redes overlay
    ├── secrets.yml             # Vault -> Docker Secrets versionados (_vN)
    └── deploy.yml              # validação com docker stack config + docker stack deploy
```

### Regra de localização de `group_vars/`

O Ansible carrega `group_vars/` relativo ao diretório do arquivo de inventário passado em `-i`. Quando o inventário está em `deploy/ansible/inventory/hosts.yml`, o diretório `group_vars/` precisa ficar em `deploy/ansible/inventory/group_vars/`. Se ficar na raiz de `deploy/ansible/group_vars/` fora do inventário, execuções com `-i inventory/hosts.yml` deixam de carregar `vars.yml` e `vault.yml`.

## Vault e sincronização de Docker Secrets

1. **Senha fora do repositório:**
   - No Specsfy 2.0, o binário guarda a senha do Vault no cofre global (`getCredential`) e a entrega ao `ansible-vault` / `ansible-playbook` por canal temporário seguro, nunca gravando senha em texto dentro do repositório.
   - Em uso manual fora do binário, use `--vault-password-file` apontando para arquivo `0600` fora do Git ou script de cofre.
2. **Convenção de nomes no Vault:**
   - Prefixe variáveis secretas em `vault.yml` (por exemplo `vault_db_password`, `vault_cloudflare_tunnel_token`) e referencie-as em `vars.yml` quando necessário, mantendo `no_log: true` em todas as tasks que leem esses valores.
3. **Rotação imutável por sufixo `_vN`:**
   - Docker Swarm não permite alterar o conteúdo de um secret em uso.
   - Cada secret sincronizado recebe o nome `<swarmName>_v<version>` (exemplo: `db_password_v1` -> `db_password_v2`).
   - `specsfy deploy vault sync` (ou `playbooks/secrets.yml`) cria o secret novo com `community.docker.docker_secret` e `no_log: true`, atualiza `deploy/stack.yml` via `specsfy deploy stack generate` para apontar o serviço ao novo nome e mantém o target interno constante (`/run/secrets/<nome>`).
   - A versão antiga só é removida depois que todas as réplicas do serviço convergem com o secret novo.

## Playbooks idempotentes e check mode

| Playbook | Responsabilidade | Cuidados de idempotência |
| --- | --- | --- |
| `setup.yml` | Pacotes, usuário operacional, chaves SSH públicas, Docker Engine, firewall | Módulos `ansible.builtin.apt`, `user`, `authorized_key`, `systemd`; nunca revogar acesso atual antes de validar o usuário novo |
| `swarm.yml` | `docker swarm init` no manager primário, `join` nos demais nós, labels de placement, redes `internal` e `public` | Consultar `docker info` antes de `swarm init`/`join`; usar `community.docker.docker_node` e `docker_network` |
| `secrets.yml` | Criar Docker Secrets versionados `_vN` a partir do Vault | `no_log: true` obrigatório; criar versão nova apenas quando o hash/versão mudou |
| `deploy.yml` | Copiar `deploy/stack.yml` ao manager, validar com `docker stack config` e executar `docker stack deploy` | Validar antes de publicar; acompanhar convergência de réplicas após o deploy |

### Sequência obrigatória de conferência

```bash
# 1. Sintaxe dos playbooks
ansible-playbook -i deploy/ansible/inventory/hosts.yml --syntax-check deploy/ansible/playbooks/deploy.yml

# 2. Simulação sem escrita (ou via binário Specsfy)
specsfy deploy ansible check

# 3. Aplicação autorizada
specsfy deploy ansible run setup
specsfy deploy ansible run swarm
specsfy deploy ansible run secrets
specsfy deploy ansible run deploy
```

## Fontes oficiais

- [Ansible Documentation — Organizing host and group variables](https://docs.ansible.com/ansible/latest/inventory_guide/intro_inventory.html#organizing-host-and-group-variables)
- [Ansible Vault — Protecting sensitive data](https://docs.ansible.com/ansible/latest/vault_guide/index.html)
- [Ansible Playbooks — Check Mode (dry run)](https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_checkmode.html)
- [Ansible Collection `community.docker.docker_secret`](https://docs.ansible.com/ansible/latest/collections/community/docker/docker_secret_module.html)
- [Docker Swarm — Manage sensitive data with Docker secrets](https://docs.docker.com/engine/swarm/secrets/)
