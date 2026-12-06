import { describe, expect, it } from "vitest";
import { orderedServerUrls, serverUrl } from "./utils";

const urls = ["http://localhost:4311", "http://192.168.1.140:4311", "http://machine.tailnet.ts.net:4311"];

describe("serverUrl", () => {
  it("picks the address of the host the panel was opened from", () => {
    expect(serverUrl(urls, "machine.tailnet.ts.net")).toBe("http://machine.tailnet.ts.net:4311");
    expect(serverUrl(urls, "192.168.1.140")).toBe("http://192.168.1.140:4311");
    expect(serverUrl(urls, "localhost")).toBe("http://localhost:4311");
  });

  it("swaps the host when the list has no address for the page host", () => {
    expect(serverUrl(["http://localhost:8000"], "machine.tailnet.ts.net")).toBe("http://machine.tailnet.ts.net:8000");
  });

  it("returns an empty string without addresses", () => {
    expect(serverUrl([], "localhost")).toBe("");
    expect(serverUrl(undefined, "localhost")).toBe("");
  });

  it("lists the address of the page host first", () => {
    expect(orderedServerUrls(urls, "machine.tailnet.ts.net")[0]).toBe("http://machine.tailnet.ts.net:4311");
    expect(orderedServerUrls(urls, "machine.tailnet.ts.net")).toHaveLength(3);
  });
});
