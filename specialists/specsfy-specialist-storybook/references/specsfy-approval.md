# Ciclo de aprovação do Storybook no Specsfy

No Specsfy v2 (spec 0034), o Storybook faz parte dos gates da spec: um
componente novo ou alterado precisa ter story, cobrir as variações mínimas e
estar com aprovação válida antes de aprovar o mockup ou avançar o `verify`.

## 1. Comandos do CLI e tools MCP

| Ação | Comando CLI | Tool MCP | Quando usar |
| --- | --- | --- | --- |
| Inicializar Storybook | `specsfy storybook init` | (via CLI) | Primeira configuração de `.storybook/main.ts` e `preview.tsx` no projeto |
| Inspecionar cobertura | `specsfy storybook scan` | `storybook_scan` | Listar componentes em `resources/js/components/`, stories encontradas, variações e status de aprovação |
| Criar esqueleto de story | `specsfy storybook scaffold <componente>` | `storybook_scaffold` | Gerar `<nome>.stories.tsx` inicial ao lado do componente; a implementação completa os `args`, estados e `play` |
| Aprovar componente | `specsfy storybook approve <componente>` | `storybook_approve` | Registrar aprovação após revisão visual e funcional (também disponível no painel web) |
| Revogar aprovação | `specsfy storybook revoke <componente>` | (via CLI) | Marcar componente para nova revisão antes de alterar o código |
| Executar gate da spec | `specsfy gate storybook <spec>` | `gate_storybook` | Conferir cobertura, variações mínimas e hash válido para todos os componentes da spec |

## 2. Estrutura de `.specsfy/storybook.json`

O Specsfy guarda o registro de aprovação em `.specsfy/storybook.json`:

```json
{
  "schema": "specsfy.storybook/1",
  "components": {
    "resources/js/components/customer-card.tsx": {
      "story": "resources/js/components/customer-card.stories.tsx",
      "stories": ["Default", "Compact", "Empty", "Loading", "Error"],
      "hash": "sha256:...",
      "approvedAt": "2026-12-06T14:00:00Z",
      "approvedBy": "luiz",
      "spec": "0004"
    }
  }
}
```

### Como funciona a reabertura por hash

- O campo `hash` combina o conteúdo do arquivo do componente e do arquivo de
  story.
- Qualquer mudança no componente ou na story altera o hash calculado e reabre
  automaticamente a aprovação, exigindo nova revisão humana.
- Nunca edite `.specsfy/storybook.json` manualmente nem copie hashes antigos.

## 3. Regras do `specsfy gate storybook <spec>`

O gate cruza os componentes citados na seção de interface da spec, nas tarefas
e no diff do Git, e reprova quando qualquer componente da spec:

1. Não possui arquivo `<nome>.stories.tsx` ao lado do componente.
2. Possui story sem as variações mínimas exigidas (para componentes de domínio:
   `Default` e os estados aplicáveis; para `components/ui/`: ao menos uma story).
3. Não possui aprovação registrada em `.specsfy/storybook.json` ou o hash atual
   diverge do hash aprovado.

Comportamento por fluxo do projeto:
- Em projetos `mockup-first`, `specsfy gate storybook` e `specsfy mockup approve`
  exigem aprovação válida de todos os componentes da spec.
- Em projetos `classic`, o gate do Storybook só roda quando o projeto tem
  Storybook configurado.

## 4. Como o `scan` detecta stories

O `specsfy storybook scan` lê os arquivos `*.stories.tsx` por análise estática
das exportações `export const <Nome>: Story`, sem precisar iniciar o servidor
do Storybook. Por isso, evite gerar stories dinamicamente em laços ou reexportar
objetos opacos que escondam o nome das variações.

## Fontes oficiais

- Spec interna do Specsfy: `docs/legacy/specs/0034-storybook.md`, no repositório `promovaweb/specsfy-cli`
- Spec interna do Specsfy: `docs/legacy/specs/0033-mockup-real.md`, no repositório `promovaweb/specsfy-cli`
- [Storybook CLI](https://storybook.js.org/docs/api/cli-options)
