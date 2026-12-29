# Modo servidor: o back-end pelo contrato do mockup

Leia esta referência quando o projeto estiver no fluxo `mockup-first`, na
fase `backend`, e a tarefa pertencer à `#### Fase de servidor` da seção 14.
O modo segue o ciclo do modo `implement` ([implement.md](implement.md)),
incluindo a proteção do banco e as tarefas `[MIGRATION]`.

A fase `backend` só existe depois de `specsfy mockup approve`. As páginas,
os componentes e os tipos das props aprovados são o contrato: o servidor
entrega exatamente as props que os dados falsos entregavam.

## Antes de começar

1. `specsfy project show --project <raiz>` confirma a fase `backend` e a
   data da aprovação do mockup. Sem aprovação, volte ao modo `mockup` ou à
   skill `specsfy-mockup-review`.
2. Leia o contrato com `specsfy backend contract <spec> --json` (tool
   `backend_contract`): página, props com os tipos JSON de cada chave,
   props compartilhadas e ações com método, redirecionamento e campos
   validados. Ele vem da função de dados de `mockup/data/` e dos tipos da
   página na pasta de páginas de `stack.paths` (`resources/js/pages/` no
   Laravel), e é o formato que o servidor entrega.
3. Siga o `Registro de trabalho` de `.specsfy/Spec.md`: `agents roles resolve`
   (as tarefas de servidor resolvem para o papel `code`) e
   `tasks status <spec> TNNN in_progress`.

## Regras

- O servidor entrega à mesma página da rota do mockup props de mesmos nomes
  e tipos. Com Inertia: `Inertia::render('Customers/Index', [...])` no Laravel
  em PHP, `render inertia: 'customers/index', props: {...}` no Rails (o nome é o caminho do arquivo em `app/frontend/pages/`) e o
  equivalente em Laravel for Go, Laravel for Rust e Django. Sem Inertia: o
  loader no React Router e no TanStack Start, o Server Component no Next.js
  ou o endpoint JSON que a página da SPA consome.
- Cada ação de `mockup/routes.json` vira rota de servidor com o mesmo
  método, o mesmo redirecionamento e a mesma mensagem de flash. A validação
  fica no mecanismo da stack (Form Request no Laravel, strong parameters e
  validações do model no Rails, schema no FastAPI, Zod no Node).
- O predecessor TDD de cada controller ou handler é um teste que confere a
  página e o formato das props (teste de página Inertia quando há Inertia).
- Não reescreva página nem componente aprovado. Diferença necessária nas
  props volta à spec pela skill `specsfy-update-spec`; componente alterado
  perde a aprovação do Storybook e precisa de nova aprovação da pessoa.
- **Build do frontend antes do teste HTTP:** quando o servidor e os testes HTTP
  dependem do manifesto de assets do bundler (por exemplo, `public/build/manifest.json`
  do Vite no Laravel ou o build de frontend da stack), gere o build do frontend
  (`npm run build` ou `stack.commands.build`) depois de criar ou alterar páginas
  do mockup e **antes** de rodar `specsfy test`. Sem esse build, o teste HTTP
  falha por página ausente no manifesto.
- Use o especialista da stack de servidor que `specsfy skills detect`
  recomenda (por exemplo `specsfy-specialist-laravel`,
  `specsfy-specialist-rails` ou `specsfy-specialist-nextjs`) e
  `specsfy-specialist-inertia` quando a stack usa Inertia.

## Comparar

Com a aplicação no ar (`specsfy serve` sobe a aplicação na fase `backend`
pelo comando da stack, ou `servers.app.url` em `.specsfy/servers.json`
aponta para ela), rode `specsfy compare --spec <spec>` (tool
`compare_routes`). Para cada rota ele confere a página que a aplicação
renderiza e as chaves e tipos das props contra o contrato, e grava o
resultado em `.specsfy/compare.json`.

| Resultado | O que fazer |
| --- | --- |
| `match` | siga para o fechamento |
| `different` (saída 10) | corrija o controller pelas chaves listadas (`missing`, `extra`, `type`, `page`) e rode de novo; diferença que precisa ficar volta à spec pela `specsfy-update-spec` |
| `skipped` | a rota pede sessão: configure `servers.app.login` (rota de login de desenvolvimento) ou `.specsfy/run/app-cookie` e rode de novo |
| `skipped` sem Inertia | o frontend não é `inertia-react`: o `compare` não lê as props da resposta; registre a revisão visual da tela contra o mockup aprovado no item `VISUAL` |
| sem endereço (saída 11) | suba a aplicação ou passe `--url` |

### Sessão autenticada para `compare` em rota protegida

Quando a rota redireciona para login e não há rota `servers.app.login`
configurada:

1. Crie uma pessoa de teste verificada no banco local de desenvolvimento
   (usando o console, seeder ou ferramenta da stack — por exemplo, `php artisan
   tinker` ou um seeder local no Laravel, `bin/rails runner` no Rails, ou o
   script de seed do projeto). Nunca use dados reais nem credenciais de produção.
2. Com a aplicação local no ar, autentique-se pela rota de login (por exemplo,
   via Playwright ou cliente HTTP) e grave o cabeçalho `Cookie` da sessão em
   `.specsfy/run/app-cookie`.
3. Rode `specsfy compare --spec <spec>` novamente e confirme `match` para a rota
   protegida.

O Delivery Gate do `mockup-first`, nas fases `backend` e `delivered`,
reprova enquanto a última comparação de uma rota da spec tiver diferença.
Depois, abra a rota no modo Comparar do painel, com o mockup e a aplicação
lado a lado e a mesma lista de rotas, e registre a conferência visual no
item `VISUAL`.
