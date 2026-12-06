/** Small live feed of server events (bottom right), so changes on disk are noticed. */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Activity, FileText, MessageSquare, MousePointerClick, Package, Server, Timer } from "lucide-react";
import { useState } from "react";
import type { ServerEvent } from "@/api/contract";
import { useServerEvent } from "@/api/events";
import { FEEDBACK_KIND, SERVER, SERVER_STATE, TASK_STATUS, agentLabel } from "@/lib/labels";

interface Toast {
  id: number;
  icon: typeof Activity;
  text: string;
}

function describe(event: ServerEvent): Omit<Toast, "id"> | null {
  switch (event.type) {
    case "task.status":
      return { icon: Activity, text: `${event.payload.spec} ${event.payload.task}: ${TASK_STATUS[event.payload.status].label.toLowerCase()}${event.payload.agent ? ` por ${agentLabel(event.payload.agent)}` : ""}` };
    case "feedback.created":
      return { icon: MousePointerClick, text: `Sugestão nova (${FEEDBACK_KIND[event.payload.kind].toLowerCase()}) em ${event.payload.route}` };
    case "comment.created":
      return { icon: MessageSquare, text: `Comentário novo${event.payload.spec ? ` na spec ${event.payload.spec}` : ` em ${event.payload.file}`}` };
    case "comment.changed":
      return { icon: MessageSquare, text: `Conversa atualizada${event.payload.spec ? ` na spec ${event.payload.spec}` : ""}` };
    case "files.changed":
      return { icon: FileText, text: `Arquivo alterado: ${event.payload.paths[0]}` };
    case "release.changed":
      return { icon: Package, text: `Versão ${event.payload.version ?? "nova"} ${event.payload.status === "released" ? "lançada" : "atualizada"}` };
    case "servers.changed":
      return event.payload.state === "running" ? null : { icon: Server, text: `${SERVER[event.payload.name].label}: ${SERVER_STATE[event.payload.state].label.toLowerCase()}` };
    case "time.changed":
      return event.payload.open ? null : { icon: Timer, text: `Tempo registrado em ${event.payload.spec ?? "projeto"} ${event.payload.task ?? ""}` };
    default:
      return null;
  }
}

let counter = 0;

export function LiveToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const reduced = useReducedMotion();
  useServerEvent((event) => {
    const toast = describe(event);
    if (!toast) return;
    const id = ++counter;
    setToasts((current) => [...current.slice(-2), { id, ...toast }]);
    setTimeout(() => setToasts((current) => current.filter((item) => item.id !== id)), 4800);
  });
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout={!reduced}
            initial={reduced ? false : { opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, x: 40 }}
            className="pointer-events-auto flex items-start gap-2.5 rounded-xl border border-border bg-surface/95 px-3.5 py-2.5 text-[13px] shadow-xl backdrop-blur"
          >
            <toast.icon className="mt-0.5 size-4 shrink-0 text-accent" />
            <span className="min-w-0">{toast.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
