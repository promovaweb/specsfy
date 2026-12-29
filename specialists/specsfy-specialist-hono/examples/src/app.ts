import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";
import { secureHeaders } from "hono/secure-headers";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";

export interface Customer {
  id: number;
  name: string;
  email: string;
  status: "active" | "archived";
}

export interface CustomerStore {
  listByAccount(accountId: number): Customer[];
  create(accountId: number, name: string, email: string): Customer;
}

export class ConflictError extends Error {}

export function createMemoryStore(): CustomerStore {
  let seq = 0;
  const items: Array<Customer & { accountId: number }> = [];

  return {
    listByAccount(accountId) {
      return items
        .filter((item) => item.accountId === accountId)
        .map(({ accountId: _accountId, ...customer }) => customer);
    },
    create(accountId, name, email) {
      if (
        items.some(
          (item) => item.accountId === accountId && item.email === email
        )
      ) {
        throw new ConflictError("email already exists");
      }
      seq += 1;
      const record = {
        id: seq,
        accountId,
        name,
        email,
        status: "active" as const,
      };
      items.push(record);
      return {
        id: record.id,
        name: record.name,
        email: record.email,
        status: record.status,
      };
    },
  };
}

type AppEnv = {
  Variables: {
    accountId: number;
  };
};

const requireAccount = createMiddleware<AppEnv>(async (c, next) => {
  const raw = c.req.header("x-account-id");
  const accountId = raw ? Number(raw) : NaN;
  if (!Number.isInteger(accountId) || accountId <= 0) {
    return c.json({ error: "authentication required" }, 401);
  }
  c.set("accountId", accountId);
  await next();
});

const createCustomerSchema = z.object({
  name: z.string().trim().min(1, "required").max(120),
  email: z.string().trim().toLowerCase().email("must be a valid email"),
});

export function createApp(store: CustomerStore = createMemoryStore()) {
  const app = new Hono<AppEnv>();

  app.use("*", secureHeaders());

  app.onError((err, c) => {
    if (err instanceof HTTPException) {
      return err.getResponse();
    }
    if (err instanceof ConflictError) {
      return c.json({ error: err.message }, 409);
    }
    return c.json({ error: "internal server error" }, 500);
  });

  app.notFound((c) => c.json({ error: "not found" }, 404));

  const routes = app
    .get("/healthz", (c) => c.json({ ok: true }))
    .basePath("/api")
    .use("/customers/*", requireAccount)
    .use("/customers", requireAccount)
    .get("/customers", (c) => {
      const customers = store.listByAccount(c.get("accountId"));
      return c.json({ customers }, 200);
    })
    .post(
      "/customers",
      zValidator("json", createCustomerSchema, (result, c) => {
        if (!result.success) {
          const fields: Record<string, string> = {};
          for (const issue of result.error.issues) {
            const key = String(issue.path[0] ?? "body");
            fields[key] = issue.message;
          }
          return c.json({ error: "validation failed", fields }, 422);
        }
      }),
      (c) => {
        const input = c.req.valid("json");
        const customer = store.create(
          c.get("accountId"),
          input.name,
          input.email
        );
        return c.json(customer, 201);
      }
    );

  return routes;
}

export type AppType = ReturnType<typeof createApp>;
