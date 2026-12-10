# Aplicação e implementações

<!-- specsfy:documentator:start -->
## Superfícies

Categorias: Serviços, Rotas e APIs, Páginas, Componentes, Testes e Outras fontes.

Relação: relaciona cada arquivo observado à sua superfície.

| Categoria | Arquivo | Símbolos |
| --- | --- | --- |
| Outras fontes | .storybook/main.ts | — |
| Outras fontes | .storybook/preview.tsx | — |
| Outras fontes | app/Actions/Fortify/CreateNewUser.php | CreateNewUser, __construct, create |
| Outras fontes | app/Actions/Fortify/ResetUserPassword.php | ResetUserPassword, reset |
| Outras fontes | app/Actions/Teams/CreateTeam.php | CreateTeam, handle |
| Outras fontes | app/Concerns/GeneratesUniqueTeamSlugs.php | generateUniqueTeamSlug |
| Outras fontes | app/Concerns/HasTeams.php | teams, ownedTeams, teamMemberships, currentTeam, personalTeam, switchTeam, belongsToTeam, isCurrentTeam |
| Outras fontes | app/Concerns/PasswordValidationRules.php | passwordRules, currentPasswordRules |
| Outras fontes | app/Concerns/ProfileValidationRules.php | profileRules, nameRules, emailRules |
| Outras fontes | app/Data/TeamPermissions.php | TeamPermissions, __construct |
| Outras fontes | app/Data/UserTeam.php | UserTeam, __construct |
| Outras fontes | app/Enums/CustomerStatus.php | CustomerStatus |
| Outras fontes | app/Enums/TeamPermission.php | TeamPermission |
| Outras fontes | app/Enums/TeamRole.php | TeamRole, label, permissions, hasPermission, level, isAtLeast, assignable |
| Outras fontes | app/Http/Controllers/Controller.php | Controller |
| Outras fontes | app/Http/Controllers/CustomerController.php | CustomerController, index, create, store, show, edit, update, destroy |
| Outras fontes | app/Http/Controllers/DashboardController.php | DashboardController, __invoke |
| Outras fontes | app/Http/Controllers/Directory/TeamDirectoryController.php | TeamDirectoryController, index, show, paginate |
| Outras fontes | app/Http/Controllers/Directory/UserDirectoryController.php | UserDirectoryController, index, show, paginate |
| Outras fontes | app/Http/Controllers/Settings/ProfileController.php | ProfileController, edit, update, destroy |
| Outras fontes | app/Http/Controllers/Settings/SecurityController.php | SecurityController, edit, update |
| Outras fontes | app/Http/Controllers/Teams/TeamController.php | TeamController, index, store, edit, update, switch, leave, destroy |
| Outras fontes | app/Http/Controllers/Teams/TeamInvitationController.php | TeamInvitationController, store, destroy, accept, decline |
| Outras fontes | app/Http/Controllers/Teams/TeamMemberController.php | TeamMemberController, update, destroy |
| Outras fontes | app/Http/Middleware/EnsureTeamMembership.php | EnsureTeamMembership, handle, ensureTeamMemberHasRequiredRole, team |
| Outras fontes | app/Http/Middleware/HandleAppearance.php | HandleAppearance, handle |
| Outras fontes | app/Http/Middleware/HandleInertiaRequests.php | HandleInertiaRequests, version, share |
| Outras fontes | app/Http/Middleware/SetTeamUrlDefaults.php | SetTeamUrlDefaults, handle |
| Outras fontes | app/Http/Requests/CustomerRequest.php | CustomerRequest, authorize, rules |
| Outras fontes | app/Http/Requests/Settings/PasswordUpdateRequest.php | PasswordUpdateRequest, rules |
| Outras fontes | app/Http/Requests/Settings/ProfileDeleteRequest.php | ProfileDeleteRequest, rules |
| Outras fontes | app/Http/Requests/Settings/ProfileUpdateRequest.php | ProfileUpdateRequest, rules |
| Outras fontes | app/Http/Requests/Settings/TwoFactorAuthenticationRequest.php | TwoFactorAuthenticationRequest, rules |
| Outras fontes | app/Http/Requests/Teams/CreateTeamInvitationRequest.php | CreateTeamInvitationRequest, rules |
| Outras fontes | app/Http/Requests/Teams/DeleteTeamRequest.php | DeleteTeamRequest, authorize, rules, after, team |
| Outras fontes | app/Http/Requests/Teams/RespondToTeamInvitationRequest.php | RespondToTeamInvitationRequest, rules, validationData |
| Outras fontes | app/Http/Requests/Teams/SaveTeamRequest.php | SaveTeamRequest, rules |
| Outras fontes | app/Http/Requests/Teams/UpdateTeamMemberRequest.php | UpdateTeamMemberRequest, rules |
| Outras fontes | app/Http/Responses/Concerns/RedirectsToCurrentTeam.php | redirectPathForCurrentTeam, currentTeam |
| Outras fontes | app/Http/Responses/LoginResponse.php | LoginResponse, toResponse |
| Outras fontes | app/Http/Responses/PasskeyLoginResponse.php | PasskeyLoginResponse, toResponse |
| Outras fontes | app/Http/Responses/RegisterResponse.php | RegisterResponse, toResponse |
| Outras fontes | app/Http/Responses/TwoFactorLoginResponse.php | TwoFactorLoginResponse, toResponse |
| Outras fontes | app/Models/Customer.php | Customer, casts, toPageProps |
| Outras fontes | app/Models/Membership.php | Membership, team, user, casts |
| Outras fontes | app/Models/Team.php | Team, boot, owner, members, memberships, invitations, casts, getRouteKeyName |
| Outras fontes | app/Models/TeamInvitation.php | TeamInvitation, boot, team, inviter, isAccepted, isPending, isExpired, casts |
| Outras fontes | app/Models/User.php | User, casts |
| Outras fontes | app/Notifications/Teams/TeamInvitation.php | TeamInvitation, __construct, via, toMail, toArray |
| Outras fontes | app/Policies/TeamPolicy.php | TeamPolicy, viewAny, view, create, update, leave, addMember, updateMember |
| Outras fontes | app/Providers/AppServiceProvider.php | AppServiceProvider, register, boot, configureDefaults |
| Outras fontes | app/Providers/FortifyServiceProvider.php | FortifyServiceProvider, register, boot, configureActions, configureViews, configureRateLimiting, teamInvitation |
| Outras fontes | app/Rules/TeamName.php | TeamName, validate, reservedNames, routesPrefixes |
| Outras fontes | app/Rules/UniqueTeamInvitation.php | UniqueTeamInvitation, __construct, validate |
| Outras fontes | app/Rules/ValidTeamInvitation.php | ValidTeamInvitation, __construct, validate |
| Outras fontes | bootstrap/app.php | — |
| Outras fontes | bootstrap/providers.php | — |
| Outras fontes | config/app.php | — |
| Outras fontes | config/auth.php | — |
| Outras fontes | config/cache.php | — |
| Outras fontes | config/database.php | — |
| Outras fontes | config/filesystems.php | — |
| Outras fontes | config/fortify.php | — |
| Outras fontes | config/inertia.php | — |
| Outras fontes | config/logging.php | — |
| Outras fontes | config/mail.php | — |
| Outras fontes | config/queue.php | — |
| Outras fontes | config/services.php | — |
| Outras fontes | config/session.php | — |
| Outras fontes | database/factories/CustomerFactory.php | CustomerFactory, definition, inactive |
| Outras fontes | database/factories/TeamFactory.php | TeamFactory, definition, personal, trashed |
| Outras fontes | database/factories/TeamInvitationFactory.php | TeamInvitationFactory, definition, accepted, expired, expiresIn |
| Outras fontes | database/factories/UserFactory.php | UserFactory, definition, configure, unverified, withTwoFactor |
| Outras fontes | database/migrations/0001_01_01_000000_create_users_table.php | extends, up, down |
| Outras fontes | database/migrations/0001_01_01_000001_create_cache_table.php | extends, up, down |
| Outras fontes | database/migrations/0001_01_01_000002_create_jobs_table.php | extends, up, down |
| Outras fontes | database/migrations/2024_01_01_000000_create_passkeys_table.php | extends, up, down |
| Outras fontes | database/migrations/2025_08_14_170933_add_two_factor_columns_to_users_table.php | extends, up, down |
| Outras fontes | database/migrations/2026_01_27_000001_create_teams_table.php | extends, up, down |
| Outras fontes | database/migrations/2026_01_27_000002_add_current_team_id_to_users_table.php | extends, up, down |
| Outras fontes | database/migrations/2026_12_06_132110_create_customers_table.php | extends, up, down |
| Outras fontes | database/seeders/DatabaseSeeder.php | DatabaseSeeder, run |
| Outras fontes | eslint.config.js | — |
| Outras fontes | mockup/data/customers.ts | per, RouteContext, Customer, CUSTOMERS_OFFSET, buildCustomers, filtersOf, index, show |
| Outras fontes | mockup/data/welcome.ts | per, RouteContext, index |
| Outras fontes | mockup/shared.ts | DEFAULT_MOCKUP_SEED, DEFAULT_REF_DATE, SharedTeam, SharedProps, createFaker, createSharedProps |
| Outras fontes | public/index.php | — |
| Outras fontes | resources/css/app.css | — |
| Outras fontes | resources/js/app.tsx | — |
| Componentes | resources/js/components/alert-error.tsx | AlertError |
| Componentes | resources/js/components/app-content.tsx | AppContent |
| Componentes | resources/js/components/app-header.tsx | AppHeader |
| Componentes | resources/js/components/app-logo-icon.tsx | AppLogoIcon |
| Componentes | resources/js/components/app-logo.tsx | AppLogo |
| Componentes | resources/js/components/app-shell.tsx | AppShell |
| Componentes | resources/js/components/app-sidebar-header.tsx | AppSidebarHeader |
| Componentes | resources/js/components/app-sidebar.tsx | AppSidebar |
| Componentes | resources/js/components/appearance-tabs.tsx | AppearanceToggleTab |
| Componentes | resources/js/components/breadcrumbs.tsx | Breadcrumbs |
| Componentes | resources/js/components/cancel-invitation-modal.tsx | CancelInvitationModal |
| Componentes | resources/js/components/create-team-modal.tsx | CreateTeamModal |
| Componentes | resources/js/components/customer-card.stories.tsx | Default, Inactive, Empty, Loading, Error |
| Componentes | resources/js/components/customer-card.tsx | formatDate, CustomerCard |
| Componentes | resources/js/components/customer-form.stories.tsx | Default, Editing, Error, Submitting |
| Componentes | resources/js/components/customer-form.tsx | CustomerForm, handleSubmit |
| Componentes | resources/js/components/delete-team-modal.tsx | DeleteTeamModal |
| Componentes | resources/js/components/delete-user.tsx | DeleteUser |
| Componentes | resources/js/components/heading.tsx | Heading |
| Componentes | resources/js/components/input-error.tsx | InputError |
| Componentes | resources/js/components/invite-member-modal.tsx | InviteMemberModal |
| Componentes | resources/js/components/leave-team-modal.tsx | LeaveTeamModal |
| Componentes | resources/js/components/manage-passkeys.tsx | EmptyState, ManagePasskeys |
| Componentes | resources/js/components/manage-two-factor.tsx | ManageTwoFactor |
| Componentes | resources/js/components/nav-footer.tsx | NavFooter |
| Componentes | resources/js/components/nav-main.tsx | NavMain |
| Componentes | resources/js/components/nav-user.tsx | NavUser |
| Componentes | resources/js/components/passkey-item.tsx | PasskeyItem |
| Componentes | resources/js/components/passkey-register.tsx | PasskeyRegistration |
| Componentes | resources/js/components/passkey-verify.tsx | PasskeyVerify |
| Componentes | resources/js/components/password-input.tsx | PasswordInput |
| Componentes | resources/js/components/pending-invitations-modal.tsx | PendingInvitationsModal |
| Componentes | resources/js/components/remove-member-modal.tsx | RemoveMemberModal |
| Componentes | resources/js/components/team-invitation-alert.tsx | TeamInvitationAlert |
| Componentes | resources/js/components/team-switcher.tsx | TeamSwitcher |
| Componentes | resources/js/components/text-link.tsx | TextLink |
| Componentes | resources/js/components/two-factor-recovery-codes.tsx | TwoFactorRecoveryCodes, RecoveryCodeIconComponent |
| Componentes | resources/js/components/two-factor-setup-modal.tsx | GridScanIcon, TwoFactorSetupStep, IconComponent, TwoFactorVerificationStep, TwoFactorSetupModal |
| Componentes | resources/js/components/ui/alert.tsx | Alert, AlertTitle, AlertDescription |
| Componentes | resources/js/components/ui/avatar.tsx | Avatar, AvatarImage, AvatarFallback |
| Componentes | resources/js/components/ui/badge.tsx | Badge, Comp |
| Componentes | resources/js/components/ui/breadcrumb.stories.tsx | Default |
| Componentes | resources/js/components/ui/breadcrumb.tsx | Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, Comp, BreadcrumbPage, BreadcrumbSeparator, BreadcrumbEllipsis |
| Componentes | resources/js/components/ui/button.tsx | Button, Comp |
| Componentes | resources/js/components/ui/card.tsx | Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter |
| Componentes | resources/js/components/ui/checkbox.tsx | Checkbox |
| Componentes | resources/js/components/ui/collapsible.tsx | Collapsible, CollapsibleTrigger, CollapsibleContent |
| Componentes | resources/js/components/ui/dialog.tsx | Dialog, DialogTrigger, DialogPortal, DialogClose, DialogOverlay, DialogContent, DialogHeader, DialogFooter |
| Componentes | resources/js/components/ui/dropdown-menu.tsx | DropdownMenu, DropdownMenuPortal, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuCheckboxItem, DropdownMenuRadioGroup |
| Componentes | resources/js/components/ui/icon.tsx | IconProps, Icon |
| Componentes | resources/js/components/ui/input-otp.tsx | InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator |
| Componentes | resources/js/components/ui/input.tsx | Input |
| Componentes | resources/js/components/ui/label.tsx | Label |
| Componentes | resources/js/components/ui/navigation-menu.tsx | NavigationMenu, NavigationMenuList, NavigationMenuItem, NavigationMenuTrigger, NavigationMenuContent, NavigationMenuViewport, NavigationMenuLink, NavigationMenuIndicator |
| Componentes | resources/js/components/ui/placeholder-pattern.tsx | PlaceholderPatternProps, PlaceholderPattern |
| Componentes | resources/js/components/ui/select.tsx | Select, SelectGroup, SelectValue, SelectTrigger, SelectContent, SelectLabel, SelectItem, SelectSeparator |
| Componentes | resources/js/components/ui/separator.tsx | Separator |
| Componentes | resources/js/components/ui/sheet.tsx | Sheet, SheetTrigger, SheetClose, SheetPortal, SheetOverlay, SheetContent, SheetHeader, SheetFooter |
| Componentes | resources/js/components/ui/sidebar.tsx | SIDEBAR_COOKIE_NAME, SIDEBAR_COOKIE_MAX_AGE, SIDEBAR_WIDTH, SIDEBAR_WIDTH_MOBILE, SIDEBAR_WIDTH_ICON, SIDEBAR_KEYBOARD_SHORTCUT, SidebarContext, useSidebar |
| Componentes | resources/js/components/ui/skeleton.tsx | Skeleton |
| Componentes | resources/js/components/ui/sonner.tsx | Toaster |
| Componentes | resources/js/components/ui/spinner.tsx | Spinner |
| Componentes | resources/js/components/ui/toggle-group.tsx | ToggleGroupContext, ToggleGroup, ToggleGroupItem |
| Componentes | resources/js/components/ui/toggle.tsx | Toggle |
| Componentes | resources/js/components/ui/tooltip.tsx | TooltipProvider, Tooltip, TooltipTrigger, TooltipContent |
| Componentes | resources/js/components/user-info.tsx | UserInfo |
| Componentes | resources/js/components/user-menu-content.tsx | UserMenuContent |
| Outras fontes | resources/js/hooks/use-appearance.tsx | initializeTheme, useAppearance |
| Outras fontes | resources/js/hooks/use-clipboard.ts | useClipboard |
| Outras fontes | resources/js/hooks/use-current-url.ts | useCurrentUrl |
| Outras fontes | resources/js/hooks/use-flash-toast.ts | useFlashToast |
| Outras fontes | resources/js/hooks/use-initials.tsx | getInitial, useInitials |
| Outras fontes | resources/js/hooks/use-mobile-navigation.ts | useMobileNavigation |
| Outras fontes | resources/js/hooks/use-mobile.tsx | MOBILE_BREAKPOINT, mediaQueryListener, isSmallerThanBreakpoint, getServerSnapshot, useIsMobile |
| Outras fontes | resources/js/hooks/use-two-factor-auth.ts | OTP_MAX_LENGTH |
| Outras fontes | resources/js/layouts/app-layout.tsx | AppLayout |
| Páginas | resources/js/layouts/app/app-header-layout.tsx | AppHeaderLayout |
| Páginas | resources/js/layouts/app/app-sidebar-layout.tsx | AppSidebarLayout |
| Outras fontes | resources/js/layouts/auth-layout.tsx | AuthLayout |
| Outras fontes | resources/js/layouts/auth/auth-card-layout.tsx | AuthCardLayout |
| Outras fontes | resources/js/layouts/auth/auth-simple-layout.tsx | AuthSimpleLayout |
| Outras fontes | resources/js/layouts/auth/auth-split-layout.tsx | AuthSplitLayout |
| Outras fontes | resources/js/layouts/settings/layout.tsx | SettingsLayout |
| Outras fontes | resources/js/lib/utils.ts | cn, toUrl |
| Páginas | resources/js/pages/auth/confirm-password.tsx | ConfirmPassword |
| Páginas | resources/js/pages/auth/forgot-password.tsx | ForgotPassword |
| Páginas | resources/js/pages/auth/login.tsx | Login |
| Páginas | resources/js/pages/auth/register.tsx | Register |
| Páginas | resources/js/pages/auth/reset-password.tsx | ResetPassword |
| Páginas | resources/js/pages/auth/two-factor-challenge.tsx | TwoFactorChallenge |
| Páginas | resources/js/pages/customers/form.tsx | CustomersForm, submit |
| Páginas | resources/js/pages/customers/index.tsx | CustomersIndex, applyFilters, handleSubmit, retry |
| Páginas | resources/js/pages/customers/show.tsx | CustomersShow, destroy |
| Páginas | resources/js/pages/dashboard.tsx | Dashboard |
| Páginas | resources/js/pages/directory/teams/index.tsx | formatDate, TeamDirectoryIndex |
| Páginas | resources/js/pages/directory/teams/show.tsx | formatDate, TeamDirectoryShow |
| Páginas | resources/js/pages/directory/users/index.tsx | formatDate, UserDirectoryIndex |
| Páginas | resources/js/pages/directory/users/show.tsx | formatDate, UserDirectoryShow |
| Páginas | resources/js/pages/settings/appearance.tsx | Appearance |
| Páginas | resources/js/pages/settings/profile.tsx | Profile |
| Páginas | resources/js/pages/settings/security.tsx | Security |
| Páginas | resources/js/pages/teams/edit.tsx | TeamEdit |
| Páginas | resources/js/pages/teams/index.tsx | TeamsIndex |
| Páginas | resources/js/pages/welcome.tsx | Welcome |
| Outras fontes | resources/js/types/auth.ts | — |
| Outras fontes | resources/js/types/customers.ts | — |
| Outras fontes | resources/js/types/directory.ts | — |
| Outras fontes | resources/js/types/global.d.ts | InputHTMLAttributes, InertiaConfig |
| Outras fontes | resources/js/types/index.ts | — |
| Outras fontes | resources/js/types/navigation.ts | — |
| Outras fontes | resources/js/types/teams.ts | — |
| Outras fontes | resources/js/types/ui.ts | — |
| Outras fontes | resources/js/types/vite-env.d.ts | — |
| Páginas | resources/views/app.blade.php | — |
| Outras fontes | routes/console.php | — |
| Outras fontes | routes/settings.php | — |
| Outras fontes | routes/web.php | — |
| Outras fontes | vite.config.ts | — |
<!-- specsfy:documentator:end -->
