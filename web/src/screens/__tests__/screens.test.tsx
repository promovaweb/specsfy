import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMockServer } from "@/api/mock/server";
import { renderRoute } from "@/test/render";

const NOW = Date.parse("2026-12-06T15:00:00Z");

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

describe("Visão geral", () => {
  it("shows the project, the você está aqui block and the comment counter", async () => {
    renderRoute("/");
    expect(await screen.findByRole("heading", { name: "Agenda Clara", level: 1 })).toBeInTheDocument();
    expect(await screen.findByText(/você está aqui/i)).toBeInTheDocument();
    expect(screen.getByText("Comentários abertos")).toBeInTheDocument();
    expect(await screen.findByText("Em desenvolvimento agora")).toBeInTheDocument();
    expect(await screen.findByText("Nenhuma sugestão aberta ou planejada")).toBeInTheDocument();
    expect(screen.queryByText(/mockup suggestion open or planned/)).not.toBeInTheDocument();
    expect(screen.queryByText(/ainda está na versão 1/)).not.toBeInTheDocument();
  });

  it("shows the migration notice with the command of a v1 project (spec 0043)", async () => {
    const server = createMockServer({ now: () => NOW });
    server.state.v1 = true;
    renderRoute("/", server);
    const notice = await screen.findByRole("status", { name: "Migração para a versão 2" });
    expect(within(notice).getByText("Este projeto ainda está na versão 1 do Specsfy")).toBeInTheDocument();
    expect(within(notice).getByText("specsfy migrate v2 --check")).toBeInTheDocument();
    expect(within(notice).getByText(/a criar/)).toBeInTheDocument();
  });

  it("does not call a native v2 project with a file to complete version 1", async () => {
    const server = createMockServer({ now: () => NOW });
    server.state.migrationPending = true;
    renderRoute("/", server);
    expect(await screen.findByText("Em desenvolvimento agora")).toBeInTheDocument();
    expect(screen.queryByText(/ainda está na versão 1/)).not.toBeInTheDocument();
  });
});

describe("Specs", () => {
  it("lists the eight specs on the board with their state", async () => {
    renderRoute("/specs?view=list");
    expect(await screen.findByText("Agendamento online pelo cliente")).toBeInTheDocument();
    expect(screen.getByText("Lista de espera")).toBeInTheDocument();
  });
});

describe("Spec", () => {
  it("shows tasks with status word and flag, and the Comentários e revisão area", async () => {
    renderRoute("/specs/0004");
    expect(await screen.findByRole("heading", { name: "Agendamento online pelo cliente" })).toBeInTheDocument();
    expect(screen.getAllByText("Em desenvolvimento").length).toBeGreaterThan(0);
    expect(screen.getByText("Ajustando o seletor para 344 px (dobrável fechado)")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Comentários e revisão/ })).toBeInTheDocument();
    expect(screen.getByText("R004")).toBeInTheDocument();
  });

  it("asks for a flag when a task moves to com erro", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    renderRoute("/specs/0004");
    await screen.findByRole("heading", { name: "Agendamento online pelo cliente" });
    const rows = screen.getAllByRole("button", { name: /^T003: .*Trocar status/ });
    await user.click(rows[0]!);
    await user.click(await screen.findByRole("menuitem", { name: /Com erro/i }));
    expect(await screen.findByRole("dialog")).toHaveTextContent(/flag/i);
  });

  it("renders the document with the comment margin", async () => {
    renderRoute("/specs/0004?tab=document");
    expect(await screen.findByRole("heading", { name: /Regras de negócio/ })).toBeInTheDocument();
    await waitFor(() => expect(document.querySelector("mark.comment-mark")).not.toBeNull());
    expect(screen.getByRole("button", { name: /Comentar o documento/ })).toBeInTheDocument();
  });

  it("creates a comment from the document and shows it as R in the tasks", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    const server = createMockServer({ now: () => NOW });
    renderRoute("/specs/0006?tab=document", server);
    await user.click(await screen.findByRole("button", { name: /Comentar o documento/ }));
    await user.type(screen.getAllByRole("textbox", { name: "Texto do comentário" })[0]!, "Falta o plano anual.");
    await user.click(screen.getAllByRole("button", { name: /^Comentar$/ })[0]!);
    await waitFor(() => expect(server.state.comments.some((comment) => comment.text === "Falta o plano anual.")).toBe(true));
    const created = server.state.comments.find((comment) => comment.text === "Falta o plano anual.")!;
    expect(created.reviewTask).toMatch(/^R\d{3}$/);
  });
});

describe("Linha do tempo", () => {
  it("shows the three stretches and no invented date ahead", async () => {
    renderRoute("/timeline?view=list");
    expect((await screen.findAllByText("Feito")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Agora").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Pela frente").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Sem data definida|sem data/i).length).toBeGreaterThan(0);
  });
});

describe("Versões", () => {
  it("shows Não lançado with the suggested version and the released ones", async () => {
    renderRoute("/releases");
    expect(await screen.findByRole("heading", { name: "Não lançado" })).toBeInTheDocument();
    expect(screen.getAllByText(/v0\.3\.0/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("v0.2.0").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /Cortar versão/ })).toBeEnabled();
  });
});

describe("Arquivos", () => {
  it("shows both versions on an etag conflict", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    const server = createMockServer({ now: () => NOW });
    renderRoute("/files?path=PROJECT.md&mode=edit", server);
    await screen.findByLabelText("Editor");
    const file = server.handle("GET", "/api/v1/files?path=PROJECT.md").body as { data: { content: string; etag: string } };
    server.handle("PUT", "/api/v1/files?path=PROJECT.md", { content: file.data.content + "\nMudança do agente", etag: file.data.etag });
    const editor = document.querySelector(".cm-content") as HTMLElement;
    editor.focus();
    await user.keyboard("x");
    await user.click(screen.getByRole("button", { name: /^Gravar$/ }));
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText(/mudou no disco/i)).toBeInTheDocument();
    expect(within(alert).getByText(/Mudança do agente/)).toBeInTheDocument();
  });
});

describe("Folha de ponto", () => {
  it("lists the gaps with accept and adjust", async () => {
    renderRoute("/timesheet");
    expect(await screen.findByText("Horas por dia")).toBeInTheDocument();
    expect(await screen.findAllByRole("button", { name: /Aceitar/ })).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: /Ajustar/ })).toHaveLength(2);
    expect(screen.getByRole("table", { name: /Mapa de calor/ })).toBeInTheDocument();
    expect(screen.getByText("Próximo commit que toca a spec ou cita a tarefa")).toBeInTheDocument();
  });
});

describe("Agentes, Mockup, Storybook e Servidores", () => {
  it("edits roles", async () => {
    renderRoute("/agents");
    expect((await screen.findAllByLabelText(/^Agente de /)).length).toBeGreaterThanOrEqual(6);
  });

  it("offers the six resolutions and the compare mode", async () => {
    renderRoute("/mockup");
    for (const width of ["1920", "1366", "820", "717", "344", "390"]) expect(await screen.findByRole("radio", { name: new RegExp(width) })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Comparar/ })).toBeInTheDocument();
  });

  it("Comparar shows each route equal or different with the diverging keys and compares again (spec 0035)", async () => {
    const user = userEvent.setup();
    renderRoute("/mockup");
    await user.click(await screen.findByRole("button", { name: /Comparar com a aplicação/ }));
    const panel = await screen.findByLabelText("Comparação com a aplicação");
    expect(await within(panel).findByText("✓ Igual")).toBeInTheDocument();
    expect(within(panel).getByText("✗ Diferente")).toBeInTheDocument();
    const keys = within(panel).getByRole("list", { name: "Chaves que divergem em /customers" });
    expect(within(keys).getByText("filters")).toBeInTheDocument();
    expect(within(keys).getByText("total")).toBeInTheDocument();
    expect(within(keys).getByText(/esperado number · veio string/)).toBeInTheDocument();
    expect(within(panel).getAllByText("○ Não comparada").length).toBe(2);
    expect(screen.getByTitle("Mockup")).toBeInTheDocument();
    await user.click(within(panel).getByRole("button", { name: /Comparar agora/ }));
    expect(await within(panel).findByText("– Pulada")).toBeInTheDocument();
    expect(within(panel).getByText(/Redirected to \/login/)).toBeInTheDocument();
    await user.click(within(panel).getByRole("button", { name: /\/settings\/reminders/ }));
    expect(within(panel).getByRole("button", { name: /\/settings\/reminders/ })).toHaveAttribute("aria-current", "true");
  });

  it("lists components with approve", async () => {
    renderRoute("/storybook");
    expect((await screen.findAllByRole("button", { name: /Aprovar/ })).length).toBeGreaterThan(0);
  });

  it("shows the servers", async () => {
    renderRoute("/servers");
    expect(await screen.findByText("Storybook")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Iniciar|Parar/ }).length).toBeGreaterThan(0);
  });
});

describe("Agentes Hermes e Achados (spec 0042)", () => {
  it("shows the Hermes agents with the last run of each checklist", async () => {
    renderRoute("/agents");
    const card = await screen.findByTestId("hermes-agents");
    expect(within(card).getByText("Agentes Hermes")).toBeInTheDocument();
    expect(within(card).getByText("Segurança")).toBeInTheDocument();
    expect(within(card).getByText("0.41.0 · desatualizado")).toBeInTheDocument();
    expect(within(card).getAllByText("nunca rodou").length).toBeGreaterThan(0);
    expect(within(card).getAllByText(/última .* tudo em ordem|última .* achados/).length).toBeGreaterThan(0);
  });

  it("lists open findings and approves one into the inbox", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    renderRoute("/findings");
    const card = await screen.findByTestId("finding-a-0002");
    expect(within(card).getByText("Cookie de sessão sem secure no exemplo de produção")).toBeInTheDocument();
    expect(within(card).getByText("Aberto")).toBeInTheDocument();
    expect(screen.getByText("Últimas execuções")).toBeInTheDocument();
    await user.click(within(card).getByRole("button", { name: /Aprovar/ }));
    await waitFor(() => expect(screen.queryByTestId("finding-a-0002")).not.toBeInTheDocument());
  });

  it("asks for the reason before dismissing", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    renderRoute("/findings");
    const card = await screen.findByTestId("finding-a-0001");
    await user.click(within(card).getByRole("button", { name: /Descartar/ }));
    const confirm = within(card).getByRole("button", { name: "Confirmar descarte" });
    expect(confirm).toBeDisabled();
    await user.type(within(card).getByLabelText("Motivo do descarte de a-0001"), "Já existe no backlog");
    await user.click(confirm);
    await waitFor(() => expect(screen.queryByTestId("finding-a-0001")).not.toBeInTheDocument());
  });
});
