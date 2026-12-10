# Diretórios de usuários e equipes

Este documento reúne os contratos técnicos das entregas concluídas de usuários e equipes da Agenda Clara:

- **0001-diretorio-global-usuarios** — Diretório global de usuários com listagem e controle de acesso.
- **0002-busca-paginacao-usuarios** — Busca e paginação de usuários por nome e e-mail.
- **0003-perfil-publico-usuario** — Perfil público de usuário com informações seguras para a equipe.
- **0004-diretorio-global-equipes** — Diretório global de equipes (clínicas e salões cadastrados).
- **0005-detalhe-publico-equipe** — Detalhe público de equipe com membros e papéis ativos.

## Rotas e policies

As permissões são validadas em `app/Policies/TeamPolicy.php` com os papéis `owner`, `admin` e `member`.