/**
 * TUI assembly.
 *
 * Screen layout:
 *
 *   ┌ header: title, version and project root ───────────────────────────┐
 *   │ tabs (TabSelect)                                                   │
 *   │ active tab content (flexGrow)                                      │
 *   └ status bar: available keys ────────────────────────────────────────┘
 *
 * Global keys: Left/Right or [ ] switch tabs, 1..9 jump to the tab with
 * that number and 0 to the tenth, Tab moves forward, Backspace opens the
 * Home cards, q or Esc quit, ? toggles the help box. The header is a band
 * with the brand (a click opens Home), the trail of the active tab, the
 * project phase when `.specsfy/project.json` exists, and the project root.
 * Each screen adds its own keys to the bottom bar. The host owns the
 * project store: it starts polling after the first tab is shown and stops
 * it when the renderer is destroyed. The renderer is destroyed on every
 * exit path to hand the terminal back.
 */
import {
  BoxRenderable,
  TabSelectRenderable,
  TabSelectRenderableEvents,
  TextRenderable,
  TextAttributes,
  createCliRenderer,
  type CliRenderer,
  type KeyEvent,
  type Renderable,
} from "@opentui/core";
import { manifest } from "../app/manifest.ts";
import { createInstalledVersionWatcher, type InstalledVersionDeps, runningCompiledBinary, systemInstalledVersionDeps } from "../domain/installed-version.ts";
import { readSettings, getPath } from "../config/settings.ts";
import { glyphs, currentTheme, resolveTheme, type Theme } from "./theme.ts";
import { createScreens } from "./screens/index.ts";
import { resolveProject } from "../core/project.ts";
import { defaultServices, type TuiServices } from "./services.ts";
import { createProjectStore, type ProjectStore } from "./store.ts";
import { hasPhase } from "./v2.ts";
import type { ScreenContext, Screen } from "./screen.ts";

export interface TuiOptions {
  /** Tab id to open first; defaults to `tui.initialTab`. */
  initialTab?: string;
  /** Project root (already resolved or a `--project` value); defaults to the nearest project. */
  project?: string;
  /** Services used by the screens; tests replace slow or remote parts. */
  services?: TuiServices;
  /** Screens to show instead of the default set (tests and derived tools). */
  screens?: Screen[];
  /** Store to use instead of creating one (tests). */
  store?: ProjectStore;
  /**
   * How to notice a newer specsfy installed while the TUI is open. Defaults
   * to the system check when running the compiled binary and to none under
   * `bun src/...` (development, tests and the showcase); tests inject one.
   */
  installedVersion?: InstalledVersionDeps | false;
  /** Interval of the installed-version check in ms (default 30000). */
  installedVersionInterval?: number;
}

function defaultInitialTab(screens: readonly Screen[]): string {
  try {
    const value = getPath(readSettings(), "tui.initialTab");
    if (typeof value === "string") return value;
  } catch {
    // Without settings, use the first tab.
  }
  return screens[0]?.id ?? "overview";
}

/** One key hint of the bottom bar; `divider` draws the `│` between the screen keys and the global ones. */
type KeyHint = { key: string; action: string; divider?: boolean };

/** Divider between the screen keys and the global keys. */
const DIVIDER: KeyHint = { key: "", action: "", divider: true };

function keyBar(renderer: CliRenderer, theme: Theme, pairs: ReadonlyArray<KeyHint>): BoxRenderable {
  const bar = new BoxRenderable(renderer, {
    height: 1,
    flexDirection: "row",
    backgroundColor: theme.barBackground,
    paddingLeft: 1,
    gap: 2,
  });
  for (const { key, action, divider } of pairs) {
    if (divider) {
      bar.add(new TextRenderable(renderer, { content: glyphs.separator, fg: theme.textDim, selectable: false }));
      continue;
    }
    const item = new BoxRenderable(renderer, { flexDirection: "row" });
    item.add(new TextRenderable(renderer, { content: ` ${key} `, fg: theme.keyText, bg: theme.keyBackground, selectable: false }));
    item.add(new TextRenderable(renderer, { content: ` ${action}`, fg: theme.barText, selectable: false }));
    bar.add(item);
  }
  return bar;
}

/**
 * Opens the TUI on a real terminal and returns only when the user quits.
 * With the `terminal` theme, the palette query runs before mounting so the
 * first frame already uses the slots chosen for the terminal colors.
 */
export async function startTui(options: TuiOptions = {}): Promise<void> {
  const renderer = await createCliRenderer({ exitOnCtrlC: true, backgroundColor: currentTheme().background, targetFps: 30 });
  const theme = await resolveTheme(renderer);
  await mountTui(renderer, options, theme);
}

/**
 * Mounts the interface on an existing renderer and returns when it is
 * destroyed. Separated from `startTui` so tests can use the renderer from
 * `@opentui/core/testing` and capture frames without a real terminal.
 */
export async function mountTui(renderer: CliRenderer, options: TuiOptions = {}, theme: Theme = currentTheme()): Promise<void> {
  const closed = new Promise<void>((resolve) => renderer.once("destroy", () => resolve()));
  const store = options.store ?? createProjectStore(resolveProject(options.project), options.services ?? defaultServices());
  const screens: readonly Screen[] = options.screens ?? createScreens(store);
  const quit = () => renderer.destroy();

  const app = new BoxRenderable(renderer, {
    width: "100%",
    height: "100%",
    flexDirection: "column",
    backgroundColor: theme.background,
  });

  const header = new BoxRenderable(renderer, {
    height: 1,
    flexDirection: "row",
    paddingLeft: 1,
    paddingRight: 1,
    gap: 2,
    backgroundColor: theme.barBackground,
  });
  const brand = new BoxRenderable(renderer, { flexDirection: "row", flexShrink: 0 });
  brand.add(new TextRenderable(renderer, { content: `${glyphs.block} `, fg: theme.accent, selectable: false }));
  brand.add(new TextRenderable(renderer, { content: manifest.title, fg: theme.textStrong, attributes: TextAttributes.BOLD }));
  brand.add(new TextRenderable(renderer, { content: ` v${manifest.version}`, fg: theme.textDim }));
  header.add(brand);
  // Trail of the active tab and the project phase, filled by show() and the store.
  const trail = new TextRenderable(renderer, { content: "", fg: theme.accent, flexShrink: 0, wrapMode: "none", height: 1 });
  header.add(trail);
  const phase = new TextRenderable(renderer, { content: "", fg: theme.accentSecondary, flexShrink: 0, wrapMode: "none", height: 1 });
  header.add(phase);
  const drawPhase = () => {
    const state = store.state();
    const v2 = state.status === "loading" ? undefined : state.snapshot?.v2;
    const next = hasPhase(v2) && v2.project.next.phase ? ` ${glyphs.arrow} ${v2.project.next.phase}${v2.project.next.ready ? " ready" : ""}` : "";
    phase.content = hasPhase(v2) ? `${glyphs.here} ${v2.project.phase ?? "no phase"}${next}` : "";
  };
  const unsubscribePhase = store.subscribe(drawPhase);
  header.add(
    new TextRenderable(renderer, {
      content: `${glyphs.separator}  ${store.project}`,
      fg: theme.textDim,
      wrapMode: "none",
      flexGrow: 1,
      flexShrink: 1,
      minWidth: 0,
      height: 1,
    }),
  );
  // Filled when a newer specsfy is installed while this process runs: the
  // process keeps its old code until it is reopened.
  const updateNotice = new TextRenderable(renderer, { content: "", fg: theme.warn, flexShrink: 0, wrapMode: "none", height: 1 });
  header.add(updateNotice);
  header.add(
    new TextRenderable(renderer, {
      content: `${process.platform}-${process.arch} ${glyphs.bullet} Bun ${Bun.version}`,
      fg: theme.textDim,
      flexShrink: 0,
      wrapMode: "none",
    }),
  );
  app.add(header);

  const rule = new BoxRenderable(renderer, { height: 1, paddingLeft: 1, paddingRight: 1 });
  rule.add(new TextRenderable(renderer, { content: "─".repeat(400), fg: theme.border, wrapMode: "none", height: 1, selectable: false }));
  app.add(rule);

  // Every tab has the same width with its title centered, so the gaps
  // between titles look even; the selected tab is marked by its background
  // only (no underline row, which rendered as a dashed line one column off).
  // TabSelect keeps two cells of padding and cuts longer names with "…",
  // so the centering works on the inner width and never pads the end.
  // Up to three cells of air on each side, but never wider than the
  // terminal can show for all tabs (80 columns fit seven tabs of 11).
  // Screens marked `inTabBar: false` (the v2 modules and Home) open from the
  // Home cards and replace the tab bar with a module bar while active.
  const tabScreens = screens.filter((s) => s.inTabBar !== false);
  const longest = Math.max(...tabScreens.map((s) => s.title.length));
  const tabWidth = Math.max(longest + 2, Math.min(longest + 6, Math.floor((renderer.width - 2) / tabScreens.length)));
  const centered = (title: string) => `${" ".repeat(Math.floor((tabWidth - 2 - title.length) / 2))}${title}`;
  const tabs = new TabSelectRenderable(renderer, {
    width: "100%",
    height: 1,
    tabWidth,
    showUnderline: false,
    options: tabScreens.map((s) => ({ name: centered(s.title), description: s.description })),
    backgroundColor: theme.background,
    textColor: theme.textDim,
    focusedBackgroundColor: theme.background,
    focusedTextColor: theme.textDim,
    selectedBackgroundColor: theme.tabActive,
    selectedTextColor: theme.tabActiveText,
    selectedDescriptionColor: theme.textDim,
    showDescription: false,
    showScrollArrows: false,
    wrapSelection: true,
  });
  // A click on a tab selects it while every tab fits the bar (when the bar
  // scrolls, the keys and the digits still reach every tab).
  tabs.onMouseDown = (event) => {
    if (tabWidth * tabScreens.length > renderer.width) return;
    const index = Math.floor((event.x - tabs.x) / tabWidth);
    if (index >= 0 && index < tabScreens.length) openTab(index);
  };
  app.add(tabs);

  // Module bar: back chip, title and subtitle of a screen outside the tab bar.
  const moduleBar = new BoxRenderable(renderer, { height: 1, flexDirection: "row", paddingLeft: 1, gap: 2, visible: false });
  const backChip = new TextRenderable(renderer, { content: " ⌫ Home ", fg: theme.keyText, bg: theme.keyBackground, selectable: false });
  const moduleTitle = new TextRenderable(renderer, { content: "", fg: theme.textStrong, attributes: TextAttributes.BOLD, flexShrink: 0, wrapMode: "none" });
  const moduleSubtitle = new TextRenderable(renderer, { content: "", fg: theme.textDim, wrapMode: "none", flexShrink: 1, minWidth: 0 });
  moduleBar.add(backChip);
  moduleBar.add(moduleTitle);
  moduleBar.add(moduleSubtitle);
  backChip.onMouseDown = () => context.goTo("home");
  app.add(moduleBar);

  const content = new BoxRenderable(renderer, { flexGrow: 1, flexDirection: "column", paddingLeft: 1, paddingRight: 1 });
  app.add(content);

  const globalKeys: KeyHint[] = [
    { key: "←/→", action: "tab" },
    { key: "1-9", action: "go" },
    { key: "?", action: "help" },
    { key: "q", action: "quit" },
  ];
  let footer = keyBar(renderer, theme, globalKeys);
  app.add(footer);
  renderer.root.add(app);

  const mounted = new Map<string, Renderable>();
  let active: Screen | undefined;
  let helpVisible = false;
  let helpBox: BoxRenderable | undefined;

  const context: ScreenContext = {
    renderer,
    theme,
    goTo: (id) => {
      const index = tabScreens.findIndex((s) => s.id === id);
      if (index >= 0) return openTab(index);
      const screen = screens.find((s) => s.id === id);
      if (screen) show(screen);
    },
    quit,
    prompt: (label, onSubmit) => {
      typing = { label, value: "", onSubmit };
      if (active) refreshFooter(active);
    },
  };

  // Typing modes. Filter (`/`): printable keys go to the query, which the
  // screen applies on every change; Enter keeps it, Esc clears it. Prompt
  // (`ctx.prompt`): the text goes to the screen on Enter; Esc cancels. In
  // both, no global key fires while typing.
  let filtering = false;
  let query = "";
  let typing: { label: string; value: string; onSubmit: (text: string) => void } | undefined;
  const filterKeys = [
    { key: "type", action: "filter" },
    { key: "Enter", action: "keep" },
    { key: "Esc", action: "clear" },
  ];
  const promptKeys = [
    { key: "Enter", action: "confirm" },
    { key: "Esc", action: "cancel" },
  ];
  /**
   * Screen keys plus the global ones that fit the width. When they do not
   * fit, the global keys shrink to help and quit; `?` lists all of them.
   */
  const fitKeys = (own: KeyHint[], screen?: Screen) => {
    const width = (pairs: KeyHint[]) => pairs.reduce((sum, { key, action, divider }) => sum + (divider ? 3 : key.length + action.length + 5), 1);
    const join = (left: KeyHint[], right: KeyHint[]) => (left.length ? [...left, DIVIDER, ...right] : right);
    // Home owns the arrows; a module outside the tab bar shows the way back.
    const global = globalKeys
      .filter(({ key }) => !(screen?.ownsArrows && key === "←/→"))
      .flatMap((hint) => (hint.key === "1-9" && screen && screen.inTabBar === false && screen.id !== "home" ? [{ key: "⌫", action: "home" }, hint] : [hint]));
    const all = join(own, global);
    if (width(all) <= renderer.width) return all;
    const essential = globalKeys.filter(({ key }) => key === "?" || key === "q");
    const kept = [...own];
    // Still too wide: drop the screen's own hints from the end; `?` lists them.
    while (kept.length > 1 && width(join(kept, essential)) > renderer.width) kept.pop();
    return join(kept, essential);
  };
  const refreshFooter = (screen: Screen) => {
    app.remove(footer);
    // `/ filter` comes right after the first hint, so a narrow bar drops the
    // screen's rarer keys first and keeps the filter visible.
    const keys = [...(screen.keys ?? [])];
    const own = screen.filter ? [...keys.slice(0, 1), { key: "/", action: "filter" }, ...keys.slice(1)] : keys;
    footer = keyBar(
      renderer,
      theme,
      typing
        ? [{ key: `${typing.label}: ${typing.value}▏`, action: "" }, ...promptKeys]
        : filtering
          ? [{ key: `/${query}`, action: "" }, ...filterKeys]
          : fitKeys(own, screen),
    );
    app.add(footer);
  };
  const setQuery = (next: string) => {
    query = next;
    active?.filter?.(query);
    if (active) refreshFooter(active);
  };
  /** Printable text of a key press, or undefined for control keys. */
  const printable = (key: KeyEvent): string | undefined => {
    const text = key.sequence ?? "";
    return !key.ctrl && !key.meta && text.length === 1 && text >= " " ? text : undefined;
  };
  /** Handles a key in prompt mode; returns true when consumed. */
  const promptKey = (key: KeyEvent): boolean => {
    if (!typing) return false;
    const current = typing;
    if (key.name === "escape") typing = undefined;
    else if (key.name === "return" || key.name === "enter") {
      typing = undefined;
      const text = current.value.trim();
      if (text) current.onSubmit(text);
    } else if (key.name === "backspace") current.value = current.value.slice(0, -1);
    else {
      const text = printable(key);
      if (text) current.value += text;
    }
    if (active) refreshFooter(active);
    return true;
  };
  /** Handles a key in filter mode; returns true when consumed. */
  const filterKey = (key: KeyEvent): boolean => {
    if (!filtering) return false;
    if (key.name === "escape") {
      filtering = false;
      setQuery("");
      return true;
    }
    if (key.name === "return" || key.name === "enter") {
      filtering = false;
      if (active) refreshFooter(active);
      return true;
    }
    if (key.name === "backspace") {
      setQuery(query.slice(0, -1));
      return true;
    }
    if (["up", "down", "pageup", "pagedown"].includes(key.name)) return false;
    const text = printable(key);
    if (text) setQuery(query + text);
    return true;
  };

  /** Selects the tab at `index` of the tab bar and shows its screen. */
  function openTab(index: number): void {
    const screen = tabScreens[index];
    if (!screen) return;
    tabs.setSelectedIndex(index);
    show(screen);
  }

  function show(screen: Screen | undefined): void {
    if (!screen || screen === active) return;
    const inBar = screen.inTabBar !== false;
    tabs.visible = inBar;
    moduleBar.visible = !inBar;
    backChip.visible = screen.id !== "home";
    moduleTitle.content = screen.title;
    moduleSubtitle.content = screen.description;
    if (active) {
      if (query) active.filter?.("");
      filtering = false;
      query = "";
      typing = undefined;
      active.onLeave?.(context);
      const previous = mounted.get(active.id);
      if (previous) content.remove(previous);
    }
    let node = mounted.get(screen.id);
    if (!node) {
      node = screen.mount(context);
      mounted.set(screen.id, node);
    }
    content.add(node);
    active = screen;
    trail.content = `${glyphs.trail} ${screen.title}`;
    screen.onEnter?.(context);
    refreshFooter(screen);
  }

  const toggleHelp = () => {
    helpVisible = !helpVisible;
    if (helpVisible) {
      helpBox = new BoxRenderable(renderer, {
        position: "absolute",
        right: 2,
        top: 4,
        width: 46,
        flexDirection: "column",
        borderStyle: "rounded",
        borderColor: theme.borderActive,
        backgroundColor: theme.surfaceHigh,
        title: " Keys ",
        titleColor: theme.accent,
        paddingLeft: 1,
        paddingRight: 1,
        zIndex: 10,
      });
      const rows: Array<[string, string]> = [
        ["←  →  [  ]", "previous / next tab"],
        ["Tab", "next tab"],
        ["1 … 9  0", "go to the tab with that number"],
        ["Backspace", "Home: the cards of every module"],
        ["?", "show or hide this help"],
        ["q  Esc  Ctrl+C", "quit"],
        ["↑ ↓  PgUp PgDn", "move or scroll in a tab"],
      ];
      const box = helpBox;
      const add = (k: string, v: string, strong = false) => {
        const row = new BoxRenderable(renderer, { flexDirection: "row" });
        row.add(new TextRenderable(renderer, { content: k.padEnd(16), fg: strong ? theme.textStrong : theme.accent }));
        row.add(new TextRenderable(renderer, { content: v, fg: theme.text }));
        box.add(row);
      };
      // The keys of the tab come first when the terminal is tall enough for them.
      const own = active?.keys ?? [];
      const room = renderer.height - 8 - rows.length - 3;
      if (active && own.length && room >= own.length + 1) {
        add(active.title, "", true);
        for (const { key, action } of own) add(key, action);
        add("Global", "", true);
      }
      for (const [k, v] of rows) add(k, v);
      if (renderer.height >= 24) add("Mouse", "click selects, wheel scrolls");
      renderer.root.add(helpBox);
    } else if (helpBox) {
      renderer.root.remove(helpBox);
      helpBox = undefined;
    }
  };

  // A screen that owns the arrows (Home) receives Left and Right instead of the tab bar.
  const tabKeys = tabs.handleKeyPress.bind(tabs);
  tabs.handleKeyPress = (key: KeyEvent) => {
    if (active?.ownsArrows && (key.name === "left" || key.name === "right")) return false;
    return tabKeys(key);
  };
  const goHome = () => context.goTo("home");
  brand.onMouseDown = () => goHome();

  tabs.on(TabSelectRenderableEvents.SELECTION_CHANGED, (index: number) => show(tabScreens[index]));
  tabs.on(TabSelectRenderableEvents.ITEM_SELECTED, (index: number) => show(tabScreens[index]));

  const onKey = (key: KeyEvent) => {
    if (promptKey(key)) return;
    if (filterKey(key)) return;
    if (key.name === "/" || key.sequence === "/") {
      if (active?.filter) {
        filtering = true;
        refreshFooter(active);
        return;
      }
    }
    if (active?.onKey?.(key.name, context)) return;
    switch (key.name) {
      case "q":
      case "escape":
        quit();
        return;
      case "?":
        toggleHelp();
        return;
      case "tab":
        // From a module outside the bar, Tab returns to the selected tab.
        openTab(active?.inTabBar === false ? tabs.getSelectedIndex() : (tabs.getSelectedIndex() + 1) % tabScreens.length);
        return;
      case "backspace":
        goHome();
        return;
      case "0": {
        // The tenth screen: the first one outside the tab bar (Time).
        const tenth = screens.find((s) => s.inTabBar === false && s.id !== "home");
        if (tenth) show(tenth);
        return;
      }
      default:
        break;
    }
    if (/^[1-9]$/.test(key.name)) {
      const index = Number(key.name) - 1;
      if (index < tabScreens.length) openTab(index);
    }
  };
  renderer.keyInput.on("keypress", onKey);
  const versionDeps = options.installedVersion ?? (runningCompiledBinary() ? systemInstalledVersionDeps() : false);
  let versionTimer: ReturnType<typeof setInterval> | undefined;
  if (versionDeps) {
    const watcher = createInstalledVersionWatcher(manifest.version, versionDeps, (version) => {
      updateNotice.content = `${glyphs.bullet} v${version} installed: press q and reopen`;
    });
    void watcher.check();
    versionTimer = setInterval(() => void watcher.check(), options.installedVersionInterval ?? 30_000);
  }
  renderer.once("destroy", () => {
    renderer.keyInput.off("keypress", onKey);
    store.stop();
    unsubscribePhase();
    if (versionTimer) clearInterval(versionTimer);
  });

  const initial = options.initialTab ?? defaultInitialTab(screens);
  tabs.focus();
  const initialTab = tabScreens.findIndex((s) => s.id === initial);
  const initialModule = screens.find((s) => s.id === initial && s.inTabBar === false);
  if (initialModule) show(initialModule);
  else openTab(Math.max(0, initialTab));
  store.start();

  await closed;
}
