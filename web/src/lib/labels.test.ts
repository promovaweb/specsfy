/**
 * Translation of the codes the API sends in English (lote G): phase
 * conditions, the source of a suggested end and the timesheet group keys.
 */
import { describe, expect, it } from "vitest";
import { gapReason, mvpItemsText, releaseReason, requirementText, timesheetGroupLabel } from "@/lib/labels";

describe("codes of the API translated in the panel", () => {
  it("the reason of the suggested version comes from cause and item", () => {
    expect(releaseReason({ cause: "added", item: "i-0006-01" })).toBe("funcionalidade nova (i-0006-01)");
    expect(releaseReason({ cause: "patch", item: null })).toBe("só mudanças, correções ou segurança");
  });

  it("an MVP without numbered items does not read 0 de 0", () => {
    expect(mvpItemsText({ delivered: 0, total: 0 })).toBe("nenhum item MVP-NNN no MVP.md");
    expect(mvpItemsText({ delivered: 1, total: 3 })).toBe("1 de 3 itens");
  });

  it("phase conditions use the code, the count and fall back to the binary message", () => {
    expect(requirementText({ id: "no-open-suggestions", label: "2 mockup suggestion(s) open or planned: f-1, f-2.", count: 2 })).toEqual({
      label: "Nenhuma sugestão aberta ou planejada",
      detail: "2 sugestões abertas ou planejadas",
    });
    expect(requirementText({ id: "mockup-approved", label: "The mockup has no recorded approval.", count: null })).toEqual({ label: "Aprovação do mockup registrada", detail: null });
    expect(requirementText({ id: "future-rule", label: "A rule from a newer binary.", count: 1 })).toEqual({ label: "A rule from a newer binary.", detail: null });
  });

  it("the suggested end of a gap is explained by its source and cap", () => {
    expect(gapReason({ source: "git-commit", capped: false })).toBe("Próximo commit que toca a spec ou cita a tarefa");
    expect(gapReason({ source: "file-mtime", capped: true })).toBe("Última modificação dos arquivos da spec depois do início, limitada ao teto de horas");
  });

  it("timesheet keys become words per group", () => {
    expect(timesheetGroupLabel("day", "2026-12-06")).toBe("06/12/2026");
    expect(timesheetGroupLabel("week", "2026-W49")).toBe("Semana 49 de 2026");
    expect(timesheetGroupLabel("role", "interface")).not.toBe("interface");
    expect(timesheetGroupLabel("role", "none")).toBe("Sem papel");
    expect(timesheetGroupLabel("task", "0004/T002")).toBe("0004 · T002");
    expect(timesheetGroupLabel("spec", "0004")).toBe("0004");
  });

  it("stage and scope keys of the timesheet become Portuguese labels with the spec title", () => {
    const titles = { "0001": "Especificação integrada: Cadastro e busca de pacientes" };
    expect(timesheetGroupLabel("task", "0001/stage:specify", titles)).toBe("0001 Cadastro e busca de pacientes · Etapa: especificar");
    expect(timesheetGroupLabel("task", "0001/stage:delivery", titles)).toBe("0001 Cadastro e busca de pacientes · Etapa: entrega");
    expect(timesheetGroupLabel("task", "0001/T003", titles)).toBe("0001 Cadastro e busca de pacientes · T003");
    expect(timesheetGroupLabel("spec", "0001", titles)).toBe("0001 Cadastro e busca de pacientes");
    for (const [scope, label] of [["mvp", "MVP"], ["setup", "setup"], ["mockup", "mockup"], ["project", "geral"]]) {
      expect(timesheetGroupLabel("task", `scope:${scope}`)).toBe(`Projeto: ${label}`);
      expect(timesheetGroupLabel("spec", `scope:${scope}`)).toBe(`Projeto: ${label}`);
    }
  });
});
