/**
 * Single event provider: one `EventSource` on `/api/v1/events` for the whole
 * panel. Each event invalidates the queries listed in `EVENT_INVALIDATES`
 * and is offered to subscribers (toasts, live highlights).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { API_BASE, EVENT_INVALIDATES, EVENT_TYPES, type ServerEvent } from "./contract.ts";

export type ConnectionState = "connecting" | "live" | "offline";

interface EventsValue {
  state: ConnectionState;
  last: ServerEvent | null;
  subscribe: (listener: (event: ServerEvent) => void) => () => void;
}

const EventsContext = createContext<EventsValue>({ state: "offline", last: null, subscribe: () => () => {} });

export function EventsProvider({ children, url = `${API_BASE}/events` }: { children: ReactNode; url?: string }) {
  const client = useQueryClient();
  const [state, setState] = useState<ConnectionState>("connecting");
  const [last, setLast] = useState<ServerEvent | null>(null);
  const listeners = useRef(new Set<(event: ServerEvent) => void>());

  useEffect(() => {
    if (typeof EventSource === "undefined") {
      setState("offline");
      return;
    }
    const source = new EventSource(url);
    source.onopen = () => setState("live");
    source.onerror = () => setState(source.readyState === EventSource.CLOSED ? "offline" : "connecting");
    const onMessage = (message: MessageEvent<string>) => {
      let event: ServerEvent;
      try {
        event = JSON.parse(message.data) as ServerEvent;
      } catch {
        return;
      }
      for (const key of EVENT_INVALIDATES[event.type] ?? []) void client.invalidateQueries({ queryKey: [key] });
      setLast(event);
      for (const listener of listeners.current) listener(event);
    };
    for (const type of EVENT_TYPES) source.addEventListener(type, onMessage as EventListener);
    source.onmessage = onMessage;
    return () => source.close();
  }, [client, url]);

  const subscribe = useCallback((listener: (event: ServerEvent) => void) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);
  const value = useMemo<EventsValue>(() => ({ state, last, subscribe }), [state, last, subscribe]);
  return <EventsContext.Provider value={value}>{children}</EventsContext.Provider>;
}

export function useEvents() {
  return useContext(EventsContext);
}

/** Calls `listener` for every server event while mounted. */
export function useServerEvent(listener: (event: ServerEvent) => void) {
  const { subscribe } = useEvents();
  const ref = useRef(listener);
  ref.current = listener;
  useEffect(() => subscribe((event) => ref.current(event)), [subscribe]);
}
