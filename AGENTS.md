# Guia do monorepo Specsfy

Este `AGENTS.md` governa o monorepo oficial do Specsfy em
`/home/luizeof/specsfy`, publicado em
[`promovaweb/specsfy`](https://github.com/promovaweb/specsfy).

## Fronteiras Git e ownership

Todo o projeto compartilha uma única raiz Git. Os diretórios abaixo são módulos
com responsabilidades próprias, não repositórios, submódulos ou worktrees
independentes.

<!-- markdownlint-disable MD013 -->
| Caminho | Responsabilidade |
| --- | --- |
| `./` | integração, automação e testes transversais |
| `brand/` | identidade visual e verbal |
| `skills/` | metodologia executável e skills base |
| `docs/user/` | documentação simples e completa para usuários finais |
| `docs/develop/` | metodologia e contexto técnico para agentes e contribuidores |
| `example/` | aplicação interna de validação |
| `specsfy/` | visão geral pública detalhada |
| `specialists/` | skills técnicas opcionais |
| `hermes/` | agentes Hermes opcionais do projeto: perfis, checklists por cron e skills |
<!-- markdownlint-enable MD013 -->

- Execute Git somente na raiz do monorepo.
- Mantenha regras de exclusão somente no `.gitignore` da raiz; módulos não
  possuem `.gitignore` próprio.
- Preserve mudanças preexistentes em qualquer módulo.
- Links internos usam caminhos relativos. Links públicos apontam para
  `https://github.com/promovaweb/specsfy` e, quando necessário, para o caminho
  do módulo em `tree/main/<diretório>`.
- Mudanças transversais formam uma única entrega coerente.

## Fonte da verdade

- Esta raiz desenvolve e integra a metodologia, mas não é um projeto consumidor:
  não crie `specs/` nela.
- `.agents/skills/` e `.claude/skills/` contêm somente a skill local de
  documentação do projeto.
- Para documentar o próprio Specsfy, leia integralmente
  `.agents/skills/specsfy-monorepo-documentator/SKILL.md` e execute seu coletor.
- O binário `specsfy` (CLI, TUI, MCP e painel web) vive no repositório
  próprio [`promovaweb/specsfy-cli`](https://github.com/promovaweb/specsfy-cli),
  com versão, changelog, release e pacote npm `@promovaweb/specsfy` próprios.
  Ele embute skills, especialistas e agentes Hermes deste repositório e usa
  `example/` como fixture. Não há código do binário aqui.
- Para lançar uma versão do framework, use `node scripts/release.mjs X.Y.Z`
  (prepara) e `--publish` (commit, tag e GitHub Release com o ebook), depois de
  escrever `## [X.Y.Z]` no `CHANGELOG.md` da raiz.
- Projetos consumidores mantêm sua fonte normativa em
  `specs/<estado>/<NNNN>-<slug>/spec.md`; capturas imediatas ficam em
  `specs/inbox/` e itens escolhidos para refinamento ficam em
  `specs/backlog/`.
- A metodologia vive em `skills/`; siga também `skills/AGENTS.md`.
- Especialistas vivem em `specialists/`; não os instale na raiz do monorepo.
- O CLI recusa esta raiz como projeto consumidor.
- `example/` recebe as skills locais por `npm run example:sync`; os prints da
  TUI no guia vêm do `specsfy-cli` por `npm run cli:assets`.
- Detalhes operacionais da aplicação interna permanecem em `example/README.md`.
- `VERSION` na raiz é a única fonte da versão do framework. Skills,
  especialistas, agentes Hermes, guia, ebook, tag e GitHub Release usam esse
  mesmo SemVer. O binário (`specsfy-cli`), o Hub e o website ficam fora desse
  ciclo e mantêm versões próprias.

Não crie `plan.md`, `tasks.md`, `research.md`, `data-model.md` ou outra fonte
normativa paralela.

## Disciplina documental

- Toda criação ou alteração atualiza, na mesma entrega, a documentação
  aplicável.
- Documentação deriva das fontes executáveis e não duplica inventários de
  manifests, rotas, schemas ou testes.
- Na primeira camada, `docs/` contém somente `docs/README.md`, `docs/user/` e
  `docs/develop/`. `docs/README.md` é apenas o roteador entre os dois públicos;
  não publique conteúdo temático diretamente em `docs/`.
- `docs/user/` é o percurso do usuário final: use linguagem simples, explique
  termos, ofereça exemplos fáceis, cubra a jornada completa e mantenha uma
  página aprofundada para cada skill base.
- `docs/develop/` é o percurso técnico para agentes e humanos contribuírem,
  implementarem ou modificarem o framework. Mantenha ali metodologia,
  arquitetura, decisões, convenções, validações e contexto transversal.
- Se uma mudança alterar somente a interface pública, atualize `docs/user/`; se
  alterar somente decisões internas, atualize `docs/develop/`; se afetar uso e
  implementação, atualize os dois percursos na mesma entrega.
- Use `docs/develop/context/README.md` como roteador e leia apenas os contextos
  exigidos. A regra completa da topologia documental está em
  `docs/develop/context/documentation.md`.

### ClickUp

Esta regra é local ao monorepo e não deve ser publicada nas skills instaladas
em projetos consumidores.

- Use o MCP ClickUp como caminho principal.
- Use `codex_apps.clickup` apenas como fallback.
- Não repita pelo fallback uma mutação já confirmada.

## Fluxo de uma mudança

1. Identifique os módulos e contextos afetados.
2. Inspecione instruções, status e diff da raiz.
3. Atualize o contrato integrado em BDD/TDD e observe RED.
4. Edite cada arquivo no módulo responsável.
5. Execute testes focais nos módulos e regressão na raiz.
6. Registre evidência nos testes e na documentação.
7. Revise o único diff integrado antes de concluir.

Mudança de comportamento reabre os Atos I–III. Mudança de plano reabre os Atos
II–III.

## Validação

Na raiz:

```bash
npm ci --ignore-scripts
npm test
npm run validate:skills
npm run signals:check
npm run example:sync:check
npm run cli:assets:check
make verify-version
```

Execute também os validadores declarados no `AGENTS.md` de cada módulo alterado.
Para uma skill:

```bash
cd skills
node ../scripts/validate-skills.mjs <nome>
```

## Critério de entrega

- uma única raiz Git e um único remoto `promovaweb/specsfy`;
- um único `.gitignore` central, com regras prefixadas pelo módulo;
- ownership de diretório correto;
- nenhuma referência ao antigo conjunto de repositórios;
- links públicos apontam para o monorepo, e os do binário para
  `promovaweb/specsfy-cli`;
- BDD, TDD, regressão e rastreabilidade verdes;
- nenhum cache, placeholder ou fonte normativa paralela.

## Status das tarefas no ClickUp

Após cada commit bem-sucedido, marque como `pronto` a tarefa ou subtarefa vinculada à entrega. Após o push bem-sucedido desse commit, marque-a como `publicado`. Registre repositório, SHA e destino do push na tarefa e confirme o status pelo ClickUpfy.

| Status | Quando usar |
| --- | --- |
| `nao iniciado` | Demanda registrada que ainda não foi priorizada. |
| `triagem` | Esclareça o pedido, confira duplicidades e identifique o responsável. |
| `proxima etapa` | Trabalho priorizado que já tem próxima ação e condição de aceite. |
| `em andamento` | Há alguém executando a tarefa, com plano e cronômetro. |
| `refazer` | A revisão pediu ajustes. Registre o que corrigir e retome em `em andamento` ao começar. |
| `revisar` | A entrega está disponível e validada para revisão. Registre como conferi-la. |
| `pronto` | O commit da entrega foi criado. Registre o repositório e o SHA. |
| `publicado` | O push do commit foi confirmado. Registre remoto, branch e versão ou release quando aplicável. |
| `concluido` | Encerramento por orientação do usuário após conferir a entrega em produção ou o aceite da entrega interna. |
