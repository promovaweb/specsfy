/** Contract tests for the pinned Designfy release. */
import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { fetchDesignfyBinary } from "../../src/domain/designfy.ts";

test("downloads only the platform asset and verifies the release checksum", async () => {
  const binary = "designfy executable";
  const hash = createHash("sha256").update(binary).digest("hex");
  const responses = [
    Response.json({ assets: [
      { id: 10, name: "SHA256SUMS" },
      { id: 11, name: "designfy-linux-x64" },
    ] }),
    new Response(`${hash}  designfy-linux-x64\n`),
    new Response(binary),
  ];
  const requests: string[] = [];
  const result = await fetchDesignfyBinary("designfy-linux-x64", async (url) => {
    requests.push(String(url));
    return responses.shift()!;
  });
  expect(Buffer.from(result).toString()).toBe(binary);
  expect(requests.map((url) => url.split("/").pop())).toEqual(["v0.1.4", "10", "11"]);
});

test("rejects a binary whose bytes differ from the published checksum", async () => {
  const responses = [
    Response.json({ assets: [{ id: 10, name: "SHA256SUMS" }, { id: 11, name: "designfy-linux-x64" }] }),
    new Response(`${"a".repeat(64)}  designfy-linux-x64\n`),
    new Response("wrong executable"),
  ];
  await expect(fetchDesignfyBinary("designfy-linux-x64", async () => responses.shift()!))
    .rejects.toThrow("checksum mismatch");
});

test("reports denied access to the private release with an authentication hint", async () => {
  await expect(fetchDesignfyBinary("designfy-linux-x64", async () => new Response("", { status: 404 })))
    .rejects.toThrow("Authenticate to GitHub with access to promovaweb/designfy");
});
