# 0034 Storybook: servidor, rotinas e gate

Status: draft

## Goal

Todo componente de interface do projeto é documentado no Storybook. O
Specsfy sobe o Storybook, cria as stories que faltam e só deixa a spec
avançar com as stories aprovadas.

## Behavior

- `specsfy storybook init` instala e configura o Storybook do projeto para
  React com Vite e Tailwind (`.storybook/main.ts`, `preview.tsx` com o CSS
  da aplicação e os temas claro e escuro), mostrando o plano antes.
- `specsfy serve` sobe o Storybook na porta dele (4312 ou a próxima livre),
  com `--no-open`, e o painel web mostra o Storybook num frame.
- `specsfy storybook scan` lista os componentes de
  `resources/js/components/` com a story de cada um, as variações cobertas e
  o estado da aprovação.
- `specsfy storybook scaffold <componente>` cria a story inicial ao lado do
  componente (`<nome>.stories.tsx`), com uma story por variação declarada
  nas props e as stories de estado vazio, carregando e erro quando o
  componente tem esses estados. A skill de implementação completa a story.
- A pessoa aprova no painel web, componente por componente, ou por
  `specsfy storybook approve <componente>`. A aprovação guarda o hash do
  componente e da story. Mudança em qualquer um dos dois reabre a aprovação.
- `gate storybook <spec>` reprova quando um componente criado ou alterado
  pela spec não tem story, tem story sem as variações mínimas ou não tem
  aprovação válida. Em projeto de fluxo `classic` o gate só roda quando o
  projeto tem Storybook.
- Componentes de terceiros copiados para o projeto (shadcn, ReUI, Kokonut
  UI em `components/ui/`) pedem story, mas uma story por componente basta.

## Design

### `.specsfy/storybook.json`

```json
{
  "schema": "specsfy.storybook/1",
  "components": {
    "resources/js/components/customer-card.tsx": {
      "story": "resources/js/components/customer-card.stories.tsx",
      "stories": ["Default", "Empty", "Loading", "Error"],
      "hash": "sha256:…",
      "approvedAt": "2026-12-06T14:00:00Z",
      "approvedBy": "luiz",
      "spec": "0004"
    }
  }
}
```

- O `scan` lê os arquivos por análise de texto das exportações
  (`export const X: Story`), sem executar o Storybook.
- O vínculo entre spec e componente vem da seção de interface da spec e das
  tarefas que citam o arquivo; o gate usa esse vínculo e o diff do Git.
- O processo do Storybook é filho do `serve` (spec 0030); o comando padrão
  é `npx storybook dev -p <porta> --no-open --ci` e pode ser trocado em
  `.specsfy/servers.json`.
- `src/domain/v2/storybook.ts` e `src/cli/commands/storybook.ts`.

## Surface

- Commands `storybook init|scan|scaffold|approve|revoke`, `gate storybook`.
- Tools MCP `storybook_scan`, `storybook_scaffold`, `storybook_approve`,
  `gate_storybook`.
- `verify` inclui o gate do Storybook.

## Tasks

- [x] `init`, `scan` e `scaffold`.
- [x] Aprovação com hash e reabertura.
- [x] Gate do Storybook e entrada no `verify`.
- [x] Processo do Storybook no `serve`.
- [x] Rotina de stories nas skills (spec 0036).

## Tests

- [x] `scan` em projeto de teste com componente com e sem story.
- [x] Aprovação reaberta depois de alterar o componente.
- [x] Gate reprova sem story, sem variação mínima e sem aprovação.

## Notes

- 2026-12-06: o Luiz pediu suporte total ao Storybook: todo componente
  documentado, specs com rotina de criação e conferência da aprovação.
