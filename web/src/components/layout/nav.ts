/** Menu of the panel, in the order of spec 0031 plus Versões and Linha do tempo (0040, 0041) and Achados (0042). */
import {
  Activity,
  Boxes,
  CalendarClock,
  FileText,
  Flag,
  FolderTree,
  GalleryVerticalEnd,
  Inbox,
  LayoutDashboard,
  ListChecks,
  MonitorSmartphone,
  Package,
  Server,
  ShieldAlert,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  group: "Projeto" | "Trabalho" | "Interface" | "Operação";
}

export const NAV: NavItem[] = [
  { to: "/", label: "Visão geral", icon: LayoutDashboard, group: "Projeto" },
  { to: "/specs", label: "Specs", icon: ListChecks, group: "Projeto" },
  { to: "/backlog", label: "Backlog", icon: Inbox, group: "Projeto" },
  { to: "/milestones", label: "Milestones", icon: Flag, group: "Projeto" },
  { to: "/timeline", label: "Linha do tempo", icon: GalleryVerticalEnd, group: "Projeto" },
  { to: "/releases", label: "Versões", icon: Package, group: "Projeto" },
  { to: "/files", label: "Arquivos", icon: FolderTree, group: "Trabalho" },
  { to: "/timesheet", label: "Folha de ponto", icon: CalendarClock, group: "Trabalho" },
  { to: "/agents", label: "Agentes", icon: Users, group: "Trabalho" },
  { to: "/findings", label: "Achados", icon: ShieldAlert, group: "Trabalho" },
  { to: "/mockup", label: "Mockup", icon: MonitorSmartphone, group: "Interface" },
  { to: "/storybook", label: "Storybook", icon: Boxes, group: "Interface" },
  { to: "/servers", label: "Servidores", icon: Server, group: "Operação" },
];

export const ICONS = { Activity, FileText };
