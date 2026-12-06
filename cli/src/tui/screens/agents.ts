/**
 * Agents tab (spec 0037): who executes each role of the project.
 *
 * The list shows the seven roles of `.specsfy/agents.json` with agent, model
 * and effort; `●` marks a role set in the file and `○` a role that falls
 * back to the agent running the command. The detail shows the launch
 * command (without permission flags) and the panel below lists the
 * exceptions of a spec or task. `Enter` edits the selected role: a numbered
 * choice of the four known agents, then the model and the effort typed in
 * the key bar (`-` leaves it empty), then the plan to confirm; `x` removes
 * the assignment. Writes go through `setRole` and `unsetRole` of
 * `src/domain/v2/agents-file.ts`, as `agents set` and `agents unset`.
 */
import { BoxRenderable, type CliRenderer, type Renderable } from "@opentui/core";
import { actionBar, dim, keyValueTable, list, panel, selectList, fit, listWidth, type SelectItem } from "../components.ts";
import { KNOWN_AGENTS } from "../../domain/v2/agents-file.ts";
import { glyphs, type Theme } from "../theme.ts";
import type { Screen, ScreenContext } from "../screen.ts";
import type { ProjectStore } from "../store.ts";
import { errorMessage } from "../store.ts";
import type { AgentsData } from "../services.ts";
import { replaceChildren } from "./shared.ts";

type RoleRow = AgentsData["roles"][number];

/** List rows of the roles. */
export function roleItems(theme: Theme, data: AgentsData): SelectItem[] {
  return data.roles.map((role) => ({
    id: role.role,
    label: `${role.source === "file" ? glyphs.active : glyphs.pending} ${fit(role.role, 13)} ${fit(role.agent, 15)} ${fit(role.model ?? "-", 10)} ${role.effort ?? "-"}`,
    color: role.source === "file" ? theme.text : theme.textDim,
  }));
}

function detailRows(renderer: CliRenderer, theme: Theme, data: AgentsData, role: RoleRow): Renderable[] {
  return [
    keyValueTable(renderer, theme, [
      ["Role", role.role, theme.textStrong],
      ["Agent", role.agent, theme.accent],
      ["Model", role.model ?? "(agent default)"],
      ["Effort", role.effort ?? "(agent default)"],
      ["Source", role.source === "file" ? `${glyphs.active} set in agents.json` : `${glyphs.pending} running agent (no entry in agents.json)`, role.source === "file" ? theme.ok : theme.textDim],
      ["Command", role.command, theme.textStrong],
      ["File", data.exists ? ".specsfy/agents.json" : ".specsfy/agents.json (not created yet)", theme.textDim],
    ]),
  ];
}

function overridesRows(renderer: CliRenderer, theme: Theme, data: AgentsData): Renderable[] {
  if (!data.overrides.length) return [dim(renderer, theme, "No exceptions. Use agents override to give one spec or task to another agent.")];
  return [list(renderer, theme, data.overrides.map((item) =>
    `${item.spec}${item.task ? ` ${item.task}` : ""} ${glyphs.arrow} ${item.role}: ${item.agent}${item.model ? ` ${item.model}` : ""}${item.effort ? ` (${item.effort})` : ""}`))];
}

/** Creates the Agents screen. */
export function createAgentsScreen(store: ProjectStore): Screen {
  let data: AgentsData | undefined;
  let failure: string | undefined;
  let rolesList: ReturnType<typeof selectList> | undefined;
  let actions: ReturnType<typeof actionBar> | undefined;
  let load: () => void = () => {};
  let generation = 0;

  const selected = () => data?.roles.find((role) => role.role === rolesList?.selected()?.id);
  const run = (label: string, work: () => Promise<string>) => {
    actions?.message(`${label}…`);
    work().then(
      (done) => { actions?.message(done, "ok"); void store.reload(); load(); },
      (error) => actions?.message(errorMessage(error).split("\n")[0] ?? "Failed.", "error"),
    );
  };
  const edit = (ctx: ScreenContext) => {
    const role = selected();
    if (!role) return;
    actions?.choose(`Agent for ${role.role}`, [...KNOWN_AGENTS], (index) => {
      const agent = KNOWN_AGENTS[index]!;
      ctx.prompt(`Model for ${role.role} (- for default)`, (modelText) => {
        const model = modelText === "-" ? undefined : modelText;
        ctx.prompt(`Effort for ${role.role} (- for default)`, (effortText) => {
          const effort = effortText === "-" ? undefined : effortText;
          const plan = [agent, model, effort].filter(Boolean).join(" · ");
          actions?.ask(`Set ${role.role} to ${plan} in .specsfy/agents.json`, () =>
            run("Saving", async () => {
              await store.services.setRole(store.project, role.role, { agent, model, effort });
              return `${role.role}: ${plan}`;
            }));
        });
      });
    });
  };
  const remove = () => {
    const role = selected();
    if (!role) return;
    if (role.source !== "file") { actions?.message(`${role.role} has no entry in agents.json; it already follows the running agent.`); return; }
    actions?.ask(`Remove ${role.role} from .specsfy/agents.json (it falls back to the running agent)`, () =>
      run("Removing", async () => {
        await store.services.unsetRole(store.project, role.role);
        return `${role.role}: removed`;
      }));
  };

  return {
    id: "agents",
    title: "Agents",
    description: "Roles with agent, model and effort, and the exceptions",
    inTabBar: false,
    keys: [
      { key: "↑/↓", action: "role" },
      { key: "Enter", action: "edit" },
      { key: "x", action: "remove" },
      { key: "r", action: "reload" },
    ],
    mount: ({ renderer, theme }) => {
      const screenBox = new BoxRenderable(renderer, { flexDirection: "column", flexGrow: 1 });
      const row = new BoxRenderable(renderer, { flexDirection: "row", flexGrow: 1 });
      const right = new BoxRenderable(renderer, { flexDirection: "column", flexGrow: 1, minWidth: 0 });
      const detail = panel(renderer, theme, { title: "Role" });
      detail.flexShrink = 0;
      const overrides = panel(renderer, theme, { title: "Exceptions", flexGrow: 1 });
      overrides.overflow = "hidden";
      const showDetail = () => {
        const role = selected();
        if (!data) {
          replaceChildren(detail, [dim(renderer, theme, failure ? `Unable to read agents.json: ${failure}. Press r to retry.` : "Loading the roles…")]);
          replaceChildren(overrides, []);
          return;
        }
        replaceChildren(detail, role ? detailRows(renderer, theme, data, role) : [dim(renderer, theme, "No role selected.")]);
        overrides.title = ` Exceptions · ${data.overrides.length} `;
        replaceChildren(overrides, overridesRows(renderer, theme, data));
      };
      rolesList = selectList(renderer, theme, { title: "Roles", emptyText: "No roles", active: true, width: listWidth(renderer, 66), onChange: () => showDetail() });
      actions = actionBar(renderer, theme);
      right.add(detail);
      right.add(overrides);
      row.add(rolesList.box);
      row.add(right);
      screenBox.add(row);
      screenBox.add(actions.box);
      load = () => {
        const mine = ++generation;
        store.services.agents(store.project).then(
          (next) => {
            if (mine !== generation) return;
            data = next;
            failure = undefined;
            rolesList?.setItems(roleItems(theme, next));
            const set = next.roles.filter((role) => role.source === "file").length;
            if (rolesList) rolesList.box.title = ` Roles · ${set}/${next.roles.length} set `;
            showDetail();
          },
          (error) => { if (mine === generation) { failure = errorMessage(error); data = undefined; showDetail(); } },
        );
      };
      showDetail();
      const unsubscribe = store.subscribe(() => load());
      renderer.once("destroy", () => { unsubscribe(); generation += 1; rolesList = undefined; actions = undefined; });
      return screenBox;
    },
    onEnter: () => load(),
    filter: (query) => rolesList?.setFilter(query),
    onKey: (name, ctx) => {
      if (actions?.handleKey(name)) return true;
      switch (name) {
        case "up": case "k": rolesList?.move(-1); return true;
        case "down": case "j": rolesList?.move(1); return true;
        case "return": case "enter": edit(ctx); return true;
        case "x": remove(); return true;
        case "r": load(); return true;
        default: return false;
      }
    },
  };
}
