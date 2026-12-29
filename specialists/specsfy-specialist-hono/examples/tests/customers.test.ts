import { describe, expect, test } from "bun:test";
import { createApp, createMemoryStore } from "../src/app";

describe("Hono customers API", () => {
  test("rejects unauthenticated request", async () => {
    const app = createApp(createMemoryStore());
    const res = await app.request("/api/customers");
    expect(res.status).toBe(401);
  });

  test("validates payload, creates customer and isolates accounts", async () => {
    const app = createApp(createMemoryStore());

    const invalid = await app.request("/api/customers", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-account-id": "10",
      },
      body: JSON.stringify({ name: "", email: "bad" }),
    });
    expect(invalid.status).toBe(422);

    const createdRes = await app.request("/api/customers", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-account-id": "10",
      },
      body: JSON.stringify({ name: "Ada", email: "ADA@EXAMPLE.COM" }),
    });
    expect(createdRes.status).toBe(201);
    const created = (await createdRes.json()) as { email: string };
    expect(created.email).toBe("ada@example.com");

    const duplicate = await app.request("/api/customers", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-account-id": "10",
      },
      body: JSON.stringify({ name: "Ada 2", email: "ada@example.com" }),
    });
    expect(duplicate.status).toBe(409);

    const other = await app.request("/api/customers", {
      headers: { "x-account-id": "99" },
    });
    expect(other.status).toBe(200);
    const body = (await other.json()) as { customers: unknown[] };
    expect(body.customers).toEqual([]);
  });
});
