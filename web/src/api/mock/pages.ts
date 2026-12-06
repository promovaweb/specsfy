/**
 * Stand-in HTML pages for the panel frames in mock mode: the mockup and the
 * Laravel app of "Agenda Clara", and a Storybook-like canvas. Self-contained
 * HTML and CSS, no external request.
 */

const BASE_CSS = `
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;background:#f6f8fb;color:#0f172a}
.dark body,body.dark{background:#0b1220;color:#e2e8f0}
header{display:flex;align-items:center;gap:16px;padding:14px 24px;background:#fff;border-bottom:1px solid #e2e8f0;position:sticky;top:0}
body.dark header{background:#111a2e;border-color:#1e293b}
.brand{font-weight:800;letter-spacing:-.02em;color:#0d9488}.brand span{color:#7c3aed}
nav{display:flex;gap:14px;font-size:14px;color:#64748b;flex-wrap:wrap}nav a{color:inherit;text-decoration:none}nav a.on{color:#0f172a;font-weight:600}
body.dark nav a.on{color:#fff}
main{max-width:1180px;margin:0 auto;padding:28px 24px 80px}
h1{font-size:26px;margin:0 0 6px;letter-spacing:-.02em}p.sub{margin:0 0 22px;color:#64748b}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px}
.card{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:16px;box-shadow:0 1px 2px rgba(15,23,42,.04)}
body.dark .card{background:#111a2e;border-color:#1e293b}
.row{display:flex;justify-content:space-between;align-items:center;gap:10px}
.pill{font-size:12px;padding:2px 9px;border-radius:99px;background:#ccfbf1;color:#115e59}
.pill.v{background:#ede9fe;color:#5b21b6}.pill.r{background:#fee2e2;color:#991b1b}
.btn{display:inline-block;background:#0d9488;color:#fff;border:0;border-radius:10px;padding:10px 16px;font-weight:600}
.slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px;margin:14px 0}
.slot{border:1px solid #cbd5e1;border-radius:10px;padding:10px;text-align:center;font-weight:600}
.slot.on{background:#7c3aed;color:#fff;border-color:#7c3aed}.slot.off{opacity:.35;text-decoration:line-through}
.week{display:grid;grid-template-columns:60px repeat(5,1fr);gap:6px}
.week div{min-height:44px;border-radius:8px;background:#eef2f7;font-size:12px;padding:6px}
body.dark .week div{background:#16213a}
.week .ev{background:#ccfbf1;color:#134e4a}.week .ev.v{background:#ede9fe;color:#4c1d95}
.empty{text-align:center;padding:60px 20px;border:2px dashed #cbd5e1;border-radius:16px;color:#64748b}
.error{padding:16px;border-radius:12px;background:#fef2f2;color:#991b1b;border:1px solid #fecaca}
.tag{position:fixed;right:12px;bottom:12px;font:12px/1 ui-monospace,monospace;background:#0f172a;color:#fff;padding:8px 10px;border-radius:8px;opacity:.85}
.long{height:900px;margin-top:24px;border-radius:16px;background:linear-gradient(#e0f2fe,#ede9fe)}
body.dark .long{background:linear-gradient(#0c4a6e,#2e1065)}
`;

const NAV: Array<[string, string]> = [
  ["/schedule", "Agenda"],
  ["/customers", "Clientes"],
  ["/booking/clinica-sorriso", "Página pública"],
  ["/settings/reminders", "Lembretes"],
];

const CUSTOMERS = ["Ana Ribeiro", "Bruno Tavares", "Carla Menezes", "Diego Prado", "Elisa Nogueira", "Fábio Lins", "Gabriela Rocha", "Heitor Campos", "Iara Duarte", "João Pires", "Karen Mota", "Lucas Freire"];

function page(base: string, route: string, variant: string, dark: boolean, isApp: boolean): string {
  const content = (() => {
    if (variant === "error") return `<div class="error"><strong>Não foi possível carregar.</strong> Tente de novo em instantes.</div>`;
    switch (route) {
      case "/customers": {
        if (variant === "empty") return `<div class="empty"><h2>Nenhum cliente ainda</h2><p>Importe a planilha que a recepção já usa ou cadastre o primeiro.</p><span class="btn">Importar planilha</span></div>`;
        const list = variant === "many" ? [...CUSTOMERS, ...CUSTOMERS, ...CUSTOMERS] : CUSTOMERS.slice(0, isApp ? 7 : 8);
        return `<div class="grid">${list.map((name, index) => `<div class="card"><div class="row"><strong>${name}</strong><span class="pill${index % 5 === 3 ? " r" : ""}">${index % 5 === 3 ? "inativo" : "ativo"}</span></div><p class="sub" style="margin:6px 0 0">(11) 9${8800 + index * 7}-${1000 + index * 31} · ${3 + (index % 6)} atendimentos</p></div>`).join("")}</div>`;
      }
      case "/booking/clinica-sorriso":
        return `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))"><div class="card"><h3 style="margin-top:0">Limpeza dental · 40 min</h3><p class="sub">Com Dra. Paula Mendes</p><div class="row"><strong>Sexta, 11 de dezembro</strong><span class="pill v">8 horários</span></div><div class="slots">${["08:00", "08:40", "09:20", "10:00", "10:40", "14:00", "14:40", "15:20", "16:00"].map((slot, index) => `<div class="slot${index === 5 ? " on" : index === 2 || index === 7 ? " off" : ""}">${slot}</div>`).join("")}</div><span class="btn">${isApp ? "Confirmar horário" : "Prosseguir"}</span></div><div class="card"><h3 style="margin-top:0">Resumo</h3><p>Limpeza dental<br>Sexta, 11/12 às 14:00<br>Clínica Sorriso · Rua das Acácias, 120</p><p class="sub">Cancelamento sem custo até 24 horas antes.</p></div></div><div class="long"></div>`;
      case "/settings/reminders":
        if (variant === "empty") return `<div class="empty"><h2>Nenhum lembrete</h2><p>Crie o primeiro lembrete para reduzir as faltas.</p></div>`;
        return `<div class="grid">${[["24 horas antes", "WhatsApp", true], ["2 horas antes", "WhatsApp", true], ["Depois do atendimento", "E-mail", false]].map(([label, channel, on]) => `<div class="card"><div class="row"><strong>${label}</strong><span class="pill${on ? "" : " r"}">${on ? "ligado" : "desligado"}</span></div><p class="sub" style="margin:6px 0 0">${channel}</p></div>`).join("")}</div>`;
      default: {
        if (variant === "empty") return `<div class="empty"><h2>Semana livre</h2><p>Nenhum atendimento marcado.</p></div>`;
        const hours = variant === "many" ? 12 : 8;
        let cells = `<div></div>${["Seg", "Ter", "Qua", "Qui", "Sex"].map((day) => `<div><strong>${day}</strong></div>`).join("")}`;
        for (let hour = 0; hour < hours; hour += 1) {
          cells += `<div>${String(8 + hour).padStart(2, "0")}:00</div>`;
          for (let day = 0; day < 5; day += 1) {
            const busy = (hour * 7 + day * 3) % (variant === "many" ? 2 : 4) === 0;
            cells += busy ? `<div class="ev${(hour + day) % 3 === 0 ? " v" : ""}">${CUSTOMERS[(hour + day) % CUSTOMERS.length]}</div>` : "<div></div>";
          }
        }
        return `<div class="week">${cells}</div>`;
      }
    }
  })();
  const title = NAV.find(([path]) => path === route)?.[1] ?? "Agenda";
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Agenda Clara</title><style>${BASE_CSS}</style></head>
<body class="${dark ? "dark" : ""}"><header><div class="brand">Agenda<span>Clara</span></div><nav>${NAV.map(([path, label]) => `<a class="${path === route ? "on" : ""}" href="${base}${path}?variant=${variant}${dark ? "&theme=dark" : ""}">${label}</a>`).join("")}</nav></header>
<main><h1>${title}</h1><p class="sub">${isApp ? "Dados reais da aplicação Laravel" : `Mockup · dados falsos (semente 20261206) · variação ${variant}`}</p>${content}</main>
<div class="tag">${isApp ? "app" : "mockup"} ${route}</div></body></html>`;
}

function storybook(url: URL): string {
  const components = ["CustomerCard", "WeekGrid", "SlotPicker", "MessagePreview", "BlockDrawer", "PlanSwitch", "EmptyState", "Button"];
  const path = url.searchParams.get("path") ?? "/story/components-customercard--default";
  const current = components.find((name) => path.includes(name.toLowerCase())) ?? "CustomerCard";
  const story = path.split("--")[1] ?? "default";
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Storybook</title><style>${BASE_CSS}
.sb{display:grid;grid-template-columns:220px 1fr;min-height:100vh}aside{background:#fff;border-right:1px solid #e2e8f0;padding:14px;font-size:13px}aside a{display:block;padding:6px 8px;border-radius:6px;color:#334155;text-decoration:none}aside a.on{background:#ff4785;color:#fff}
.canvas{padding:40px;display:flex;align-items:flex-start;justify-content:center;background:repeating-conic-gradient(#f1f5f9 0 25%,#fff 0 50%) 0 0/20px 20px}@media(max-width:640px){.sb{grid-template-columns:1fr}aside{display:none}}
</style></head><body><div class="sb"><aside><strong style="display:block;margin:0 0 10px">Componentes</strong>${components.map((name) => `<a class="${name === current ? "on" : ""}" href="?path=/story/components-${name.toLowerCase()}--default">${name}</a>`).join("")}</aside>
<div class="canvas"><div class="card" style="min-width:280px;max-width:420px"><div class="row"><strong>${current}</strong><span class="pill v">${story}</span></div><p class="sub" style="margin:8px 0 12px">Story <code>${story}</code> de resources/js/components</p>${story === "empty" ? '<div class="empty" style="padding:24px">Vazio</div>' : story === "error" ? '<div class="error">Erro ao carregar</div>' : '<span class="btn">Ação principal</span>'}</div></div></div></body></html>`;
}

/** Returns the HTML for a `/__mock/...` URL, or `null` when unknown. */
export function renderFakePage(rawUrl: string): string | null {
  const url = new URL(rawUrl, "http://mock.local");
  const match = /^\/__mock\/(mockup|app|storybook)(\/.*)?$/.exec(url.pathname);
  if (!match) return null;
  if (match[1] === "storybook") return storybook(url);
  const route = match[2] && match[2] !== "/" ? match[2] : "/schedule";
  return page(`/__mock/${match[1]}`, route, url.searchParams.get("variant") ?? "default", url.searchParams.get("theme") === "dark", match[1] === "app");
}
