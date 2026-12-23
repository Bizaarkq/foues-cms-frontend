import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

const themeVars = readFileSync("components/ThemeVars.tsx", "utf8");
const globals = readFileSync("app/globals.css", "utf8");
const sources =
  ["app", "components"]
    .flatMap((dir) => readdirSync(dir, { recursive: true, encoding: "utf8" }).map((file) => `${dir}/${file}`))
    .filter((file) => /\.tsx?$/.test(file) && !file.endsWith("ThemeVars.tsx"))
    .map((file) => readFileSync(file, "utf8"))
    .join("\n") + globals;

// `input-border` repeats `border-input`, so its CMS field is covered by it.
const editable = [...themeVars.matchAll(/`(--color-foues-[a-z-]+):/g)]
  .map(([, name]) => name)
  .filter((name) => name !== "--color-foues-input-border");

it.each(editable)("%s, which editors set in the CMS, still colours something", (name) => {
  expect(sources).toContain(`var(${name})`);
});

it.each(["hairline", "heading", "ground", "tint", "inverse-ink"])(
  "the %s token comes only from CMS colours",
  (token) => {
    const values = [...globals.matchAll(new RegExp(`--color-foues-${token}: ([^;]+);`, "g"))].map(([, value]) => value);
    expect(values.length).toBeGreaterThan(0);
    for (const value of values) {
      expect(value).toContain("var(--color-foues-");
      expect(value).not.toMatch(/#[0-9a-f]{3,6}/i);
    }
  }
);
