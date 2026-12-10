# Interface da Agenda Clara

As páginas autenticadas da **Agenda Clara** usam o layout com menu lateral
recolhível (`resources/js/components/app-sidebar.tsx`) e navegação por links
Inertia. A página pública de agendamento (`/booking/:slug`) usa layout limpo
otimizado para celular (344–390 px).

## Regras visuais rápidas

- Densidade confortável (`comfortable`), cartões com borda sutil e sombra leve.
- Cor primária verde-água (`#0d9488`); destaque violeta (`#7c3aed`) reservado para ações de agenda.
- Todo estado vazio explica o contexto e oferece o próximo passo.
- Resoluções conferidas: 1920, 1366, 820, 717, 390 e 344 px (claro e escuro).

## Telas e componentes

| Tela | Rota | Componentes e estados |
| --- | --- | --- |
| [Lista de clientes](resources/js/pages/customers/index.tsx) | `/customers` | `Heading`, busca com `Input` e `Label`, filtro de situação, `CustomerCard` nos estados `default`, `empty`, `loading` e `error`. |
| [Detalhe de cliente](resources/js/pages/customers/show.tsx) | `/customers/:id` | `Heading`, `CustomerCard`, `Button` de editar e de apagar com confirmação (`AlertDialog`). |
| [Formulário de cliente](resources/js/pages/customers/form.tsx) | `/customers/create`, `/customers/:id/edit` | `Heading` e `CustomerForm` (`Input`, `Label`, seletor de situação e `Button`) com erros por campo. |
| [Lista de usuários](resources/js/pages/directory/users/index.tsx) | `/directory/users` | `Head`, tabela de profissionais, busca com `Input` e `Label`, `Link` de perfil, `Button` de paginação e estado vazio. |
| [Perfil de usuário](resources/js/pages/directory/users/show.tsx) | `/directory/users/:id` | `Head`, resumo público, cartões com clínica/equipe e papel, `Link` e estado vazio. |
| [Lista de equipes](resources/js/pages/directory/teams/index.tsx) | `/directory/teams` | `Head`, tabela de clínicas/equipes, `Link`, `Button` de paginação e estado vazio. |
| [Detalhe de equipe](resources/js/pages/directory/teams/show.tsx) | `/directory/teams/:id` | `Head`, resumo da equipe, tabela de membros com rótulos de papel, `Link` para cada perfil e estado vazio. |
| Grade semanal (M01) | `/schedule` | `WeekGrid`, `BlockDrawer`, `Badge` nos estados `default`, `empty`, `many` e `error`. |
| Agendamento público (M01) | `/booking/:slug` | `SlotPicker`, `ScheduleSummary`, `Button` nos estados `default`, `empty` e `error`. |
| Configuração de lembretes (M02) | `/settings/reminders` | `MessagePreview`, `EmptyState`, `Button` nos estados `default`, `empty` e `error`. |

## Registro de origem dos componentes

| Componente | Sistema / origem | Licença |
| --- | --- | --- |
| `Button`, `Input`, `Label`, `Card`, `Badge`, `Dialog`, `AlertDialog`, `Breadcrumb` | shadcn/ui | MIT |
| `DataGrid` | ReUI | MIT |
| `EmptyState` | Kokonut UI | MIT |
| `CustomerCard`, `CustomerForm` | Projeto Agenda Clara (com stories em Storybook) | Proprietário |
