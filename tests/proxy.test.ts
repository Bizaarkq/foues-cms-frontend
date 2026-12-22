import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import { proxy } from "@/proxy";

const post = (ip: string) =>
  proxy(
    new NextRequest("http://site.test/contacto", {
      method: "POST",
      headers: { "next-action": "abc", "x-forwarded-for": ip },
    })
  ).status;

it("allows 30 submissions a minute from one shared IP and then answers 429", () => {
  const statuses = Array.from({ length: 31 }, () => post("10.0.0.9"));
  expect(statuses.slice(0, 30).every((s) => s === 200)).toBe(true);
  expect(statuses[30]).toBe(429);
  expect(post("10.0.0.10")).toBe(200);
});
