# Colaboração, usuários e chat

No Specsfy 2.0, todo o histórico de colaboração pertence ao repositório do projeto, salvo em `.specsfy/`. Fora do projeto fica apenas o cofre global em `~/.specsfy/`, onde vivem as contas de usuário com senhas cifradas e as credenciais sensíveis.

Isso permite trabalhar em equipe no painel web (`specsfy serve`) sem depender de um serviço externo e levar o histórico de conversas, comentários e anexos pelo próprio Git.

## Usuários no cofre global

Os usuários são cadastrados no cofre local da máquina (`~/.specsfy/users.json`), protegido pela mesma cifra AES-256-GCM usada para segredos. As senhas recebem hash seguro antes de serem gravadas e nunca aparecem em logs, respostas JSON ou tools MCP.

Cada usuário tem nome, e-mail, papel global (`admin` ou `user`), avatar opcional e senha. Para gerenciar contas pelo terminal:

```bash
specsfy users create ana@empresa.com --name "Ana Silva" --role admin
specsfy users list
specsfy users show ana@empresa.com
specsfy users update ana@empresa.com --name "Ana Maria Silva"
specsfy users password ana@empresa.com
specsfy users deactivate ana@empresa.com
```

Para passar a senha sem digitar de forma interativa (em automações), use `--stdin`. Ao desativar um usuário, todas as sessões abertas dele no painel são encerradas imediatamente.

## Login no `specsfy serve`

O comportamento do servidor web depende da existência de usuários no cofre:

- **Sem usuários cadastrados:** o painel abre normalmente sem pedir login, ideal para uso individual na própria máquina. Ao subir, o `specsfy serve` avisa no terminal como criar o primeiro administrador.
- **Com pelo menos um usuário cadastrado:** todas as telas e rotas do painel passam a exigir login com e-mail e senha. A sessão usa cookie HTTP seguro com validade padrão de 7 dias e fica cifrada em `~/.specsfy/sessions.json`.

Para colaborar em equipe, uma pessoa roda `specsfy serve` na máquina do projeto e compartilha o acesso por Tailscale ou túnel seguro. Cada participante entra com seu próprio login. As alterações gravadas nos arquivos de `.specsfy/` seguem para os demais desenvolvedores pelo fluxo normal do Git.

Apenas usuários com papel global `admin` podem criar, editar ou desativar contas globais.

## Participantes e papéis no projeto

Cada projeto registra quem participa dele e qual papel exerce em `.specsfy/members.json`. Esse arquivo entra no Git do projeto sem expor senhas.

| Papel | O que pode fazer no projeto |
| --- | --- |
| `owner` | Controle completo do projeto, configurações, participantes e arquivos sensíveis (como `.env` no editor) |
| `manager` | Gestão de specs, milestones, tarefas, agentes e edição de arquivos do projeto (incluindo `.env` no editor) |
| `member` | Trabalho diário em specs, tarefas, chat, comentários e anexos |
| `guest` | Participação restrita para revisão, leitura e comentários |

Comandos de participantes no terminal:

```bash
specsfy members list
specsfy members add ana@empresa.com --role owner
specsfy members role bruno@empresa.com manager
specsfy members remove carlos@empresa.com
```

No painel, a gestão fica em **Projeto > Participantes**.

## Chat do projeto

A área **Projeto** inclui um chat organizado por canais, gravado em JSON dentro do projeto em `.specsfy/chat/<canal>.json`.

Pessoas e agentes participam nos mesmos canais. As mensagens aceitam `@menções`, respostas encadeadas e anexos. Esse chat é separado das conversas individuais com cada agente em `.specsfy/agents/<nome>/conversations/`.

Pelo terminal:

```bash
specsfy chat channels
specsfy chat create lancamento --topic "Checklist da M01"
specsfy chat send lancamento --text "Revisão do mockup fechada @specs"
specsfy chat read lancamento --limit 20
```

## Comentários em qualquer item

Além dos comentários ancorados em seções de `spec.md` (descritos em [Comentários e revisão](./comments.md)), o Specsfy 2.0 permite comentar em qualquer alvo do projeto: specs, tarefas, telas do mockup, documentos, itens de marca, seções do MVP e milestones.

Os comentários ficam salvos em `.specsfy/discussions/`, suportam respostas em sequência e `@menções`, e aparecem na [Caixa de atenção](./areas.md#caixa-de-atenção) enquanto estiverem abertos.

## Anexos no Git e Git LFS

Arquivos de apoio, imagens, PDFs e referências externas podem ser anexados a specs, tarefas, mensagens de chat ou qualquer outro item do projeto.

- Arquivos e imagens são copiados para `.specsfy/attachments/<id>/` com registro de tamanho e hash SHA-256 em `.specsfy/attachments.json`.
- Links externos (`http://` e `https://`) entram no mesmo índice para facilitar a consulta.
- **Arquivos acima de 5 MB:** o Specsfy adiciona automaticamente a regra de **Git LFS** no `.gitattributes` da raiz do repositório, evitando inflar o histórico do Git.

Comandos no terminal:

```bash
specsfy attachments add ./contrato.pdf --target task:TASK-0001 --description "Escopo aprovado"
specsfy attachments link https://figma.com/file/exemplo --name "Referência visual" --target spec:0003
specsfy attachments list --target-type task --target-id TASK-0001
specsfy attachments remove <id>
```

## Perguntas dos agentes

Quando uma skill ou um agente precisa de uma decisão sua, a pergunta é gravada em `.specsfy/questions/<id>.json` pelo protocolo de perguntas. O formato é o mesmo no Claude Code, no Codex, no Antigravity CLI e no OpenCode, com opções numeradas, suporte a múltipla escolha e texto livre.

Você pode responder direto pelo painel (na Caixa de atenção) ou pelo terminal:

```bash
specsfy questions list --status open
specsfy questions show <id>
specsfy questions answer <id> --select 1
specsfy questions answer <id> --text "Usar cobrança anual com 2 meses de desconto"
```
