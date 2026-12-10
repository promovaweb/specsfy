# Perfil de interação do Specsfy

Este arquivo guarda somente o nível de conhecimento e as respostas confirmadas
durante o setup. Ele orienta a forma da conversa e não substitui `PROJECT.md`,
`STACK.md`, `RULES.md`, `DATABASE.md`, `INTERFACE.md`, `DESIGNSYSTEM.MD` ou uma
spec.

## Nível de conhecimento

| Campo | Valor |
| --- | --- |
| Nível atual | experiente |
| Fonte da confirmação | Setup inicial com Ana Silva e Carlos Mendes |
| Última confirmação | 2026-12-10 |

Valores permitidos: `iniciante`, `intermediário` e `experiente`.

## Respostas confirmadas

Registre somente respostas dadas pela pessoa ou declarações inequívocas já
presentes nas fontes lidas. Não registre segredos, tokens, senhas ou dados de
produção.

| Área | Pergunta ou assunto | Resposta normalizada | Fonte | Confirmado em |
| --- | --- | --- | --- | --- |
| Fluxo | Fluxo de interface adotado na Agenda Clara | `mockup-first`, validando telas com a Dra. Paula Nogueira (Clínica Sorriso) antes do backend | `MVP.md` / `project.json` | 2026-12-10 |
| Idioma | Idioma do projeto e idiomas do produto | Projeto em `pt-BR`; documentação e interface bilíngues (`pt-BR` e `en`) | `project.json` | 2026-12-10 |
| Stack | Stack principal da aplicação | Laravel + Inertia React + Tailwind 4 com componentes shadcn/ui, ReUI e Kokonut UI | `STACK.md` / `project.json` | 2026-12-10 |
| Agendamento | Regras do link público `/booking/{slug}` | Sem criação de conta, reserva temporária (`hold`) de 10 minutos, cancelamento até 2 horas antes | `MVP.md` / `0011-agendamento-online-clinica` | 2026-12-10 |

## Uso pelo setup

- Antes de perguntar, leia este arquivo, a conversa atual e os contextos do
  projeto disponíveis.
- Uma resposta já registrada ou explicitamente declarada em outra fonte não
  volta a ser perguntada.
- Se fontes divergirem, pergunte apenas para resolver a divergência e registre
  a nova fonte e o alcance da resposta.
