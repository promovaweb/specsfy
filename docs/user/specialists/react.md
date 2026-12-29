# React

O especialista React orienta interfaces React com React 19, React Compiler,
Actions (`useActionState`, `useFormStatus`, `useOptimistic`), composição,
estado, efeitos, acessibilidade e testes, funcionando de forma agnóstica ao
servidor (SPA Vite, Inertia, Next.js, TanStack Start, React Router ou
Cloudflare Workers).

## Quando usar

- A tarefa envolve componentes, hooks, Context API, formulários com Actions,
  listas, efeitos ou estado em React.
- Um componente renderiza vezes demais, um efeito roda em loop ou você
  precisa decidir onde um estado deve morar.
- Você precisa integrar componentes React puros ao modelo de dados do
  servidor escolhido na stack.

Fronteiras server/client, cache e roteamento ficam com o especialista do
framework ou servidor ([Next.js](nextjs.md),
[TanStack Start](tanstack-start.md), [React Router](react-router.md),
[Vite](vite.md), [Inertia](inertia.md) ou
[Cloudflare Workers](cloudflare-workers.md)).

## Como ele trabalha

1. Lê `INTERFACE.md` e a seção de interface da spec, retornando ao
   especialista [Interface](interface.md) se esse material faltar.
2. Confirma no manifesto a versão do React, se o React Compiler está ativo, o
   servidor da stack e, quando houver shadcn/ui, a base de primitives via
   [Componentes de UI](ui-components.md).
3. Modela os estados visíveis (nominal, loading, empty, error, stale e
   optimistic) e quem é dono de cada dado.
4. Desenha componentes pequenos com composição (`children`, slots) e mantém
   componentes reutilizáveis desacoplados do servidor.
5. Usa Actions (`useActionState`, `useFormStatus`, `useOptimistic`) para
   formulários assíncronos e reserva `useEffect` apenas para sincronização
   externa (com `useEffectEvent` quando suportado).
6. Implementa semântica HTML, teclado e testes pelo comportamento observável.
7. Mede performance apenas diante de sintoma real, evitando memoização manual
   especulativa quando o React Compiler está ativo.

## Padrões aplicados

- Componentes reutilizáveis recebem dados e callbacks por props, sem presumir
  Inertia nem Laravel.
- Estados de formulário e mutação modelados com Actions do React 19
  (`useActionState`, `useFormStatus`, `useOptimistic`).
- Prop nunca é copiada para `state`; valores derivados são calculados no
  render.
- Listas usam `key` estável vinda dos dados, nunca índice mutável.
- Com React Compiler ativo, `memo`, `useMemo` e `useCallback` manuais só
  entram com medição de profiler.
- `<Activity mode="hidden">` preserva estado e DOM de abas e painéis
  reabertos (com cleanup em mídia e `<iframe>`).

## Erros que ele evita

- Acoplar componentes visuais a `usePage()` ou APIs de um único framework.
- `useEffect(() => setX(prop), [prop])` e cadeias de effects.
- Dependências omitidas em `useEffect` ou uso indevido de `useEffectEvent`.
- God-context contendo todo o estado da aplicação.
- Memoização manual por hábito com React Compiler habilitado.

## Como conferir o resultado

- Navegação por teclado e leitor de tela verificados na superfície alterada.
- Todos os estados modelados têm teste cobrindo recuperação de erro.
- Console limpo de warnings de keys, hooks e hydration.
- Build confirma ausência de violações das Rules of React quando o React
  Compiler está ativo.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-react --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [Componentes de UI](ui-components.md) e [Interface](interface.md) cuidam
  da galeria visual, base de primitives e acessibilidade aprofundada.
- [Tailwind CSS](tailwind-css.md) estiliza os componentes.
- [Vite](vite.md), [Next.js](nextjs.md), [TanStack Start](tanstack-start.md),
  [React Router](react-router.md), [Inertia](inertia.md) e
  [Cloudflare Workers](cloudflare-workers.md) cuidam da ligação com cada
  servidor.
- [TypeScript](typescript.md) tipa props e estados.

## Referência técnica

As instruções completas ficam em
[SKILL.md](../../../specialists/specsfy-specialist-react/SKILL.md) e
[standards.md](../../../specialists/specsfy-specialist-react/references/standards.md).
