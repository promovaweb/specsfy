import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Database } from "bun:sqlite";
import { createServer, openDatabase, type Customer } from "../src/server";

describe("Bun.serve customers API", () => {
  let db: Database;
  let server: ReturnType<typeof createServer>;
  let baseUrl: string;

  beforeAll(() => {
    db = openDatabase(":memory:");
    server = createServer(db, 0);
    baseUrl = server.url.origin;
  });

  afterAll(() => {
    server.stop(true);
    db.close();
  });

  test("rejects unauthenticated request", async () => {
    const res = await fetch(`${baseUrl}/api/customers`);
    expect(res.status).toBe(401);
  });

  test("validates payload, creates customer and isolates accounts", async () => {
    const invalid = await fetch(`${baseUrl}/api/customers`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-account-id": "10",
      },
      body: JSON.stringify({ name: "", email: "bad" }),
    });
    expect(invalid.status).toBe(422);

    const createdRes = await fetch(`${baseUrl}/api/customers`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-account-id": "10",
      },
      body: JSON.stringify({ name: "Ada", email: "ADA@EXAMPLE.COM" }),
    });
    expect(createdRes.status).toBe(201);
    const created = (await createdRes.json()) as Customer;
    expect(created.email).toBe("ada@example.com");

    const duplicateRes = await fetch(`${baseUrl}/api/customers`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-account-id": "10",
      },
      body: JSON.stringify({ name: "Ada 2", email: "ada@example.com" }),
    });
    expect(duplicateRes.status).toBe(409);

    const otherAccountRes = await fetch(`${baseUrl}/api/customers`, {
      headers: { "x-account-id": "99" },
    });
    expect(otherAccountRes.status).toBe(200);
    const otherBody = (await otherAccountRes.json()) as {
      customers: Customer[];
    };
    expect(otherBody.customers).toEqual([]);
  });
});
