# Interface da Agenda Clara

As páginas autenticadas da **Agenda Clara** usam o layout com menu lateral
recolhível (`resources/js/components/app-sidebar.tsx`), cabeçalho com
breadcrumb (`resources/js/components/app-sidebar-header.tsx`), contêiner
principal centralizado (`max-w-7xl` / `80rem`) e navegação por links Inertia.
Os tokens de cor, tipografia, raio e densidade de `.specsfy/theme.json` vivem
em `resources/css/tokens.css`, importado em `resources/css/app.css`.

## Regras visuais rápidas

- Densidade confortável (`comfortable`), cartões com borda sutil (`border`) e sombra leve (`shadow-xs`).
- Cor primária verde-água (`#0d9488`, curva OKLCH nos modos claro e escuro); destaque violeta (`#7c3aed`) reservado para ações e marcações de agenda.
- `PageHeader` único por tela com título, descrição e ação primária à direita.
- `Switch` no lugar de checkbox em formulários de configuração, cadastro e autenticação.
- Todo estado vazio explica o contexto e oferece o próximo passo (`EmptyState`).
- Resoluções conferidas: 1440, 1024 e 390 px (além de 1920, 1366, 820, 717 e 344 px em revisões completas), nos modos claro e escuro.

## Telas e componentes

| Tela | Rota | Componentes e estados |
| --- | --- | --- |
| [Boas-vindas](resources/js/pages/welcome.tsx) | `/` | Hero da Agenda Clara, prévia real da agenda do dia com `Badge` semântico e ações de entrada/cadastro. |
| [Agenda do dia](resources/js/pages/dashboard.tsx) | `/dashboard`, `/:current_team/dashboard` | `PageHeader`, 4 indicadores com `Card` e `tabular-nums`, tabela de horários do dia com `Badge`, `EmptyState`, `Alert` e `Skeleton`. |
| [Lista de clientes](resources/js/pages/customers/index.tsx) | `/customers` | `PageHeader`, busca com `Input` e `Select`, `DataGrid` de largura total com coluna `ID`, linha clicável por mouse e teclado, ações independentes e estados `default`, `empty`, `loading` e `error`. |
| [Detalhe de cliente](resources/js/pages/customers/show.tsx) | `/customers/:id` | `PageHeader` com retorno e badge, `CustomerCard`, `Button` de editar e exclusão protegida por `AlertDialog`. |
| [Formulário de cliente](resources/js/pages/customers/form.tsx) | `/customers/create`, `/customers/:id/edit` | `PageHeader` e `CustomerForm` em página própria com duas colunas largas, `Switch` de situação e erros por campo. |
| [Diretório de profissionais](resources/js/pages/directory/users/index.tsx) | `/directory/users` | `PageHeader`, busca com `Input`, `DataGrid` com coluna `ID` e linha clicável, paginação no rodapé e `EmptyState`. |
| [Perfil de profissional](resources/js/pages/directory/users/show.tsx) | `/directory/users/:id` | `PageHeader` com retorno, resumo público em `dl`, cartões de clínicas vinculadas e `EmptyState`. |
| [Diretório de clínicas](resources/js/pages/directory/teams/index.tsx) | `/directory/teams` | `PageHeader`, `DataGrid` com coluna `ID` e linha clicável, paginação no rodapé e `EmptyState`. |
| [Detalhe de clínica](resources/js/pages/directory/teams/show.tsx) | `/directory/teams/:id` | `PageHeader` com retorno, resumo da clínica e `DataGrid` de membros com linha clicável. |
| [Minhas clínicas](resources/js/pages/teams/index.tsx) | `/settings/teams` | `SettingsLayout`, `Heading`, lista de clínicas em cartões limpos, `CreateTeamModal`, `LeaveTeamModal` e `EmptyState`. |
| [Gerenciar clínica](resources/js/pages/teams/edit.tsx) | `/settings/teams/:team` | `SettingsLayout`, edição do nome, lista de membros com papéis, convites pendentes e zona destrutiva em tokens semânticos. |
| [Configurações (perfil, segurança, aparência)](resources/js/pages/settings/profile.tsx) | `/settings/profile`, `/settings/security`, `/settings/appearance` | `SettingsLayout` com `PageHeader`, formulários em cartões, `AppearanceTabs` e `DeleteUser`. |
| [Autenticação](resources/js/pages/auth/login.tsx) | `/login`, `/register`, `/forgot-password`, `/reset-password/:token`, `/user/confirm-password`, `/two-factor-challenge` | `AuthSimpleLayout` em cartão centralizado, `Switch` para manter sessão conectada, `PasskeyVerify` e `InputOTP`. |

## Registro de origem dos componentes

| Componente | Caminho | Sistema / origem | Licença |
| --- | --- | --- | --- |
| `Button`, `Input`, `Label`, `Card`, `Badge`, `Select`, `Dialog`, `AlertDialog`, `Alert`, `Switch`, `Breadcrumb`, `Sidebar`, `Skeleton`, `Separator`, `Tooltip`, `DropdownMenu`, `InputOTP` | `resources/js/components/ui/` | shadcn/ui (adaptados aos tokens OKLCH) | MIT |
| `DataGrid` | `resources/js/components/ui/data-grid.tsx` | ReUI (composição adaptada) | MIT |
| `EmptyState` | `resources/js/components/ui/empty-state.tsx` | Kokonut UI (composição adaptada) | MIT |
| `PageHeader` | `resources/js/components/page-header.tsx` | Projeto Agenda Clara | Proprietário |
| `CustomerCard`, `CustomerForm` | `resources/js/components/customer-card.tsx`, `customer-form.tsx` | Projeto Agenda Clara (com stories em Storybook) | Proprietário |
