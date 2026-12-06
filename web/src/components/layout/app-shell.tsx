/**
 * App shell: ink sidebar with the menu and live counters, top bar with the
 * project, phase, connection state and theme switch. On small screens the
 * sidebar becomes a drawer.
 */
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Menu, Monitor, Moon, Sun, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router";
import { api, keys } from "@/api/client";
import { useEvents } from "@/api/events";
import { PHASE } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { LogoMark } from "../logo";
import { useTheme, type ThemeChoice } from "../theme";
import { Tooltip } from "../ui/tooltip";
import { NAV } from "./nav";
import { LiveToasts } from "./live-toasts";

function useCounters() {
  const project = useQuery({ queryKey: keys.project, queryFn: api.project });
  const storybook = useQuery({ queryKey: keys.storybook, queryFn: api.storybook });
  const gaps = useQuery({ queryKey: keys.gaps, queryFn: api.gaps });
  const data = project.data;
  return {
    project: data,
    counts: {
      "/specs": data ? data.progress.tasks.in_progress + data.progress.tasks.error : 0,
      "/mockup": data ? data.feedback.open : 0,
      "/storybook": storybook.data ? storybook.data.components.filter((item) => item.state !== "approved").length : 0,
      "/timesheet": gaps.data?.length ?? 0,
    } as Record<string, number>,
  };
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { project, counts } = useCounters();
  const groups = [...new Set(NAV.map((item) => item.group))];
  return (
    <div className="flex h-full flex-col bg-ink text-ink-foreground">
      <div className="flex items-center gap-2.5 px-4 pb-4 pt-4">
        <LogoMark className="size-8 shrink-0" />
        <div className="min-w-0">
          <div className="font-heading text-[15px] font-extrabold leading-tight text-white">
            Specs<span className="text-[#b780ff]">fy</span>
          </div>
          <div className="truncate text-[11.5px] text-ink-foreground/60">{project?.name ?? "Painel"}</div>
        </div>
      </div>
      <nav aria-label="Menu principal" className="flex-1 overflow-y-auto px-2.5 pb-4 scrollbar-thin">
        {groups.map((group) => (
          <div key={group} className="mt-3 first:mt-0">
            <div className="px-2.5 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-foreground/40">{group}</div>
            {NAV.filter((item) => item.group === group).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13.5px] font-medium transition-colors",
                    isActive ? "bg-white/[0.08] text-white" : "text-ink-foreground/70 hover:bg-white/[0.05] hover:text-white",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive ? <motion.span layoutId="nav-active" className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-[#37e1d0]" /> : null}
                    <item.icon className={cn("size-4 shrink-0", isActive ? "text-[#37e1d0]" : "text-ink-foreground/50 group-hover:text-ink-foreground/80")} />
                    <span className="flex-1 truncate">{item.label}</span>
                    {counts[item.to] ? <span className="rounded-full bg-white/10 px-1.5 text-[11px] font-semibold tabular text-white/90">{counts[item.to]}</span> : null}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      {project ? (
        <div className="m-2.5 rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
          <div className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-foreground/45">Fase</div>
          <div className="mt-1 flex items-center gap-1">
            {(["mvp", "specification", "mockup", "backend", "delivered"] as const).map((phase) => {
              const order = ["mvp", "specification", "mockup", "backend", "delivered"];
              const current = project.phase ? order.indexOf(project.phase) : -1;
              const index = order.indexOf(phase);
              return <span key={phase} title={PHASE[phase].label} className={cn("h-1.5 flex-1 rounded-full", index < current ? "bg-[#37e1d0]/70" : index === current ? "bg-[#b780ff]" : "bg-white/10")} />;
            })}
          </div>
          <div className="mt-1.5 text-[13px] font-semibold text-white">{project.phase ? PHASE[project.phase].label : "Fluxo clássico"}</div>
          <div className="text-[11.5px] text-ink-foreground/55">Specsfy {project.version}</div>
        </div>
      ) : null}
    </div>
  );
}

function ThemeSwitch() {
  const { choice, setChoice } = useTheme();
  const next: Record<ThemeChoice, ThemeChoice> = { system: "light", light: "dark", dark: "system" };
  const label = { system: "Tema do sistema", light: "Tema claro", dark: "Tema escuro" }[choice];
  const Icon = { system: Monitor, light: Sun, dark: Moon }[choice];
  return (
    <Tooltip content={`${label}. Clique para trocar.`} side="bottom">
      <button type="button" aria-label={`${label}. Trocar tema`} onClick={() => setChoice(next[choice])} className="grid size-9 place-items-center rounded-lg border border-border bg-surface text-muted hover:text-foreground">
        <Icon className="size-4" />
      </button>
    </Tooltip>
  );
}

function Connection() {
  const { state } = useEvents();
  const info = { live: ["Ao vivo", "bg-success"], connecting: ["Conectando", "bg-warning"], offline: ["Sem eventos", "bg-subtle"] }[state];
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-2.5 py-1 text-[12px] font-medium text-muted" role="status" aria-live="polite">
      <span className={cn("size-2 rounded-full", info[1], state === "live" && "live-dot text-success")} />
      {info[0]}
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const reduced = useReducedMotion();
  const projectName = useQuery({ queryKey: keys.project, queryFn: api.project }).data?.name;
  const current = NAV.find((item) => (item.to === "/" ? location.pathname === "/" : location.pathname.startsWith(item.to)));
  useEffect(() => setOpen(false), [location.pathname]);
  return (
    <div className="flex min-h-dvh">
      <aside className="hidden w-[232px] shrink-0 bg-ink lg:block">
        <div className="sticky top-0 h-dvh">
          <Sidebar />
        </div>
      </aside>
      <AnimatePresence>
        {open ? (
          <motion.div className="fixed inset-0 z-40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button type="button" aria-label="Fechar menu" className="absolute inset-0 bg-ink/60" onClick={() => setOpen(false)} />
            <motion.div className="absolute inset-y-0 left-0 w-[264px] shadow-2xl" initial={reduced ? false : { x: -280 }} animate={{ x: 0 }} exit={reduced ? undefined : { x: -280 }} transition={{ type: "spring", damping: 30, stiffness: 320 }}>
              <Sidebar onNavigate={() => setOpen(false)} />
              <button type="button" aria-label="Fechar menu" onClick={() => setOpen(false)} className="absolute right-2 top-4 rounded-md p-1.5 text-white/70 hover:bg-white/10">
                <X className="size-4" />
              </button>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <button type="button" aria-label="Abrir menu" onClick={() => setOpen(true)} className="grid size-9 place-items-center rounded-lg border border-border bg-surface lg:hidden">
            <Menu className="size-4" />
          </button>
          <div className="flex min-w-0 items-center gap-2 text-[13px]">
            <LogoMark className="size-6 lg:hidden" />
            {projectName ? <><span className="hidden text-subtle sm:inline">{projectName}</span><span className="hidden text-subtle sm:inline">/</span></> : null}
            <span className="truncate font-semibold">{current?.label ?? "Spec"}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Connection />
            <ThemeSwitch />
          </div>
        </header>
        <main id="conteudo" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
      <LiveToasts />
    </div>
  );
}
