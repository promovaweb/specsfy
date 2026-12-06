/** Shared helpers: class merging and pt-BR formatting of numbers, dates and durations. */
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** "2 h 05 min", "12 min", "48 s". */
export function formatDuration(seconds: number, options: { short?: boolean } = {}): string {
  const total = Math.max(0, Math.round(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (options.short) {
    if (hours) return `${hours}h${minutes ? String(minutes).padStart(2, "0") : ""}`;
    if (minutes) return `${minutes}min`;
    return `${total}s`;
  }
  if (hours) return `${hours} h ${String(minutes).padStart(2, "0")} min`;
  if (minutes) return `${minutes} min`;
  return `${total} s`;
}

/** Running clock "01:07:42". */
export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Hours with one decimal, "3,4 h". */
export function formatHours(seconds: number): string {
  return `${(seconds / 3600).toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: seconds && seconds < 36000 ? 1 : 0 })} h`;
}

const dateTime = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const dateOnly = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
const dayMonth = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });
const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "short" });

export function formatDateTime(value: string | null | undefined): string {
  return value ? dateTime.format(new Date(value)).replace(".", "") : "—";
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = value.length === 10 ? new Date(`${value}T12:00:00Z`) : new Date(value);
  return dateOnly.format(date).replace(".", "");
}

export function formatDayMonth(day: string): string {
  return dayMonth.format(new Date(`${day}T12:00:00Z`));
}

export function formatWeekday(day: string): string {
  return weekday.format(new Date(`${day}T12:00:00Z`)).replace(".", "");
}

/** "há 5 min", "há 3 h", "há 2 dias". */
export function formatRelative(value: string | null | undefined, now: number = Date.now()): string {
  if (!value) return "—";
  const diff = Math.round((now - Date.parse(value)) / 1000);
  if (diff < 45) return "agora";
  if (diff < 3600) return `há ${Math.round(diff / 60)} min`;
  if (diff < 86400) return `há ${Math.round(diff / 3600)} h`;
  const days = Math.round(diff / 86400);
  return days === 1 ? "ontem" : `há ${days} dias`;
}

export function plural(count: number, one: string, many: string): string {
  return `${count.toLocaleString("pt-BR")} ${count === 1 ? one : many}`;
}

/** Strips the `[TAG]` prefixes of a task line for compact display. */
export function taskTitle(text: string): string {
  return text.replace(/^(\[[^\]]+\]\s*)+/, "");
}

/** Tags at the start of a task line, e.g. ["UI", "US-007"]. */
export function taskTags(text: string): string[] {
  const tags: string[] = [];
  const re = /^\[([^\]]+)\]\s*/;
  let rest = text;
  let match = re.exec(rest);
  while (match) {
    tags.push(match[1]!);
    rest = rest.slice(match[0].length);
    match = re.exec(rest);
  }
  return tags;
}

/**
 * Address of a project server as seen from where the panel is open: the URL
 * of the list with the same host as the page, otherwise the first one with
 * the host swapped for the page host (localhost stays localhost).
 */
export function serverUrl(urls: readonly string[] | undefined, pageHost: string = typeof window === "undefined" ? "" : window.location.hostname): string {
  const list = urls ?? [];
  if (!list.length) return "";
  if (!pageHost) return list[0]!;
  const same = list.find((url) => {
    try {
      return new URL(url).hostname === pageHost;
    } catch {
      return false;
    }
  });
  if (same) return same;
  try {
    const url = new URL(list[0]!);
    url.hostname = pageHost;
    return url.toString().replace(/\/$/, "");
  } catch {
    return list[0]!;
  }
}

/** The same list with the address of the page host first. */
export function orderedServerUrls(urls: readonly string[] | undefined, pageHost?: string): string[] {
  const list = [...(urls ?? [])];
  const best = serverUrl(list, pageHost);
  return best ? [best, ...list.filter((url) => url !== best)] : list;
}
