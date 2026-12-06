/**
 * TUI screen registry, in tab order.
 *
 * `createScreens` builds a fresh set of screens for one TUI instance, bound
 * to the project store, so two mounts (or two tests) never share selection
 * or renderables. `SCREEN_IDS` lists the stable ids accepted by
 * `tui.initialTab` and `tui --tab`. To add a tab: create
 * `screens/<id>.ts`, append it here and to `SCREEN_IDS`, and update the
 * setting and the command option. The v2 modules (spec 0037) and Home
 * come after About with `inTabBar: false`: the tab bar keeps the nine tabs
 * and their digits, `0` opens Time, `Backspace` opens Home, and Agents,
 * Servers and every other module open from the Home cards.
 */
import { aboutScreen } from "./about.ts";
import { createOverviewScreen } from "./overview.ts";
import { createSpecsScreen, type SpecFocus } from "./specs.ts";
import { createBacklogScreen } from "./backlog.ts";
import { createMilestonesScreen } from "./milestones.ts";
import { createContextScreen } from "./context.ts";
import { createGatesScreen } from "./gates.ts";
import { createTestsScreen } from "./tests.ts";
import { createSkillsScreen } from "./skills.ts";
import { createTimeScreen } from "./time.ts";
import { createAgentsScreen } from "./agents.ts";
import { createServersScreen } from "./servers.ts";
import { createHomeScreen, type HomeModule } from "./home.ts";
import { createProjectStore, type ProjectStore } from "../store.ts";
import { defaultServices } from "../services.ts";
import type { Screen } from "../screen.ts";

/** Stable tab ids, in tab order. */
export const SCREEN_IDS = ["overview", "specs", "backlog", "milestones", "context", "gates", "tests", "skills", "about", "time", "agents", "servers", "home"] as const;

/** Digit that opens the tab at `index` from any tab: `1`…`9`, then `0` for the tenth. */
export function tabKey(index: number): string {
  if (index < 9) return String(index + 1);
  return index === 9 ? "0" : "";
}

/** Builds the screens of one TUI instance. */
export function createScreens(store: ProjectStore): Screen[] {
  const focus: SpecFocus = {};
  const list: Screen[] = [];
  const modules = (): HomeModule[] => list
    .map((screen, index) => ({ id: screen.id, title: screen.title, description: screen.description, key: tabKey(index) }))
    .filter((module) => module.id !== "home");
  list.push(
    createOverviewScreen(store, focus),
    createSpecsScreen(store, focus),
    createBacklogScreen(store),
    createMilestonesScreen(store),
    createContextScreen(store),
    createGatesScreen(store, focus),
    createTestsScreen(store),
    createSkillsScreen(store),
    aboutScreen,
    createTimeScreen(store),
    createAgentsScreen(store),
    createServersScreen(store),
    createHomeScreen(store, modules),
  );
  return list;
}

/**
 * Default screen set bound to an idle store (never started, so it reads
 * nothing). Used by `scripts/check-docs.ts` to list ids and titles;
 * `mountTui` always builds its own set with `createScreens`.
 */
export const screens: readonly Screen[] = createScreens(createProjectStore(process.cwd(), defaultServices()));
