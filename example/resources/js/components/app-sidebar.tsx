import { Link, usePage } from '@inertiajs/react';
import {
    Building2,
    CalendarDays,
    Contact,
    Settings,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { TeamSwitcher } from '@/components/team-switcher';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import { index as teamsDirectory } from '@/routes/directory/teams';
import { index as usersDirectory } from '@/routes/directory/users';
import { edit as profileSettings } from '@/routes/profile';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const page = usePage();
    const dashboardUrl = page.props.currentTeam
        ? dashboard(page.props.currentTeam.slug)
        : '/dashboard';

    const mainNavItems: NavItem[] = [
        {
            title: 'Agenda do dia',
            href: dashboardUrl,
            icon: CalendarDays,
        },
        {
            title: 'Clientes',
            href: '/customers',
            icon: Contact,
        },
        {
            title: 'Profissionais',
            href: usersDirectory(),
            icon: Users,
        },
        {
            title: 'Clínicas',
            href: teamsDirectory(),
            icon: Building2,
        },
        {
            title: 'Configurações',
            href: profileSettings(),
            icon: Settings,
        },
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader className="gap-2 pb-3">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboardUrl} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <TeamSwitcher />
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter className="border-t border-sidebar-border/70 pt-2">
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
