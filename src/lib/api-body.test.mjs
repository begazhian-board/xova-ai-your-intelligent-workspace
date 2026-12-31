import { expect, test } from "bun:test";
import { readJsonObject } from "./api-body.server.ts";

const request = (body, headers = { "Content-Type": "application/json" }) =>
  new Request("https://example.test/api/chat", { method: "POST", headers, body });

test("accepts JSON object data and Arabic text", async () => {
  expect(await readJsonObject(request('{"prompt":"مرحبا"}'), 100)).toEqual({ prompt: "مرحبا" });
});
test("rejects invalid JSON and non-object bodies", async () => {
  for (const value of ["null", "[]", "true", "{", '"text"']) {
    await expect(readJsonObject(request(value), 100)).rejects.toThrow();
  }
});
test("bounds actual bytes and declared size", async () => {
  await expect(readJsonObject(request('{"prompt":"oversized"}'), 5)).rejects.toThrow();
  await expect(
    readJsonObject(
      request("{}", { "Content-Type": "application/json", "Content-Length": "999" }),
      100,
    ),
  ).rejects.toThrow();
});
test("rejects unsupported media types", async () => {
  await expect(
    readJsonObject(request("{}", { "Content-Type": "text/plain" }), 100),
  ).rejects.toThrow();
});
