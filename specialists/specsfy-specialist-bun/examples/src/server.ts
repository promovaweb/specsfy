import { Database } from "bun:sqlite";

export interface Customer {
  id: number;
  name: string;
  email: string;
  status: "active" | "archived";
}

export function openDatabase(path: string): Database {
  const db = new Database(path, { create: true, strict: true });
  db.exec("PRAGMA foreign_keys = ON;");
  if (path !== ":memory:") {
    db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      UNIQUE(account_id, email)
    );
  `);
  return db;
}

function readAccountId(req: Request): number | null {
  const raw = req.headers.get("x-account-id");
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function createServer(db: Database, port = 0) {
  const listStmt = db.query<Customer, { accountId: number }>(
    "SELECT id, name, email, status FROM customers WHERE account_id = $accountId ORDER BY id DESC"
  );
  const insertStmt = db.query<
    Customer,
    { accountId: number; name: string; email: string }
  >(
    "INSERT INTO customers (account_id, name, email) VALUES ($accountId, $name, $email) RETURNING id, name, email, status"
  );

  return Bun.serve({
    port,
    routes: {
      "/healthz": () => Response.json({ ok: true }),
      "/api/customers": {
        GET(req) {
          const accountId = readAccountId(req);
          if (!accountId) {
            return Response.json(
              { error: "authentication required" },
              { status: 401 }
            );
          }
          const customers = listStmt.all({ accountId });
          return Response.json({ customers });
        },
        async POST(req) {
          const accountId = readAccountId(req);
          if (!accountId) {
            return Response.json(
              { error: "authentication required" },
              { status: 401 }
            );
          }

          let body: { name?: unknown; email?: unknown };
          try {
            body = (await req.json()) as { name?: unknown; email?: unknown };
          } catch {
            return Response.json(
              { error: "invalid json payload" },
              { status: 400 }
            );
          }

          const name = typeof body.name === "string" ? body.name.trim() : "";
          const email =
            typeof body.email === "string"
              ? body.email.trim().toLowerCase()
              : "";
          const fields: Record<string, string> = {};
          if (!name) fields.name = "required";
          if (!email.includes("@")) fields.email = "must be a valid email";
          if (Object.keys(fields).length > 0) {
            return Response.json(
              { error: "validation failed", fields },
              { status: 422 }
            );
          }

          try {
            const customer = insertStmt.get({ accountId, name, email });
            return Response.json(customer, { status: 201 });
          } catch (error) {
            const message = error instanceof Error ? error.message : "";
            if (message.includes("UNIQUE")) {
              return Response.json(
                { error: "email already exists" },
                { status: 409 }
              );
            }
            return Response.json({ error: "internal error" }, { status: 500 });
          }
        },
      },
    },
    fetch() {
      return Response.json({ error: "not found" }, { status: 404 });
    },
  });
}
