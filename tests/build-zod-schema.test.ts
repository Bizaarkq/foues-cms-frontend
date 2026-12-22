import { describe, expect, it } from "vitest";
import { buildZodSchema } from "@/lib/build-zod-schema";
import type { FormFieldDef } from "@/types/forms";

function field(overrides: Partial<FormFieldDef>): FormFieldDef {
  return {
    name: "campo",
    label: "Campo",
    field_type: "text",
    required: false,
    placeholder: null,
    help_text: null,
    options: "a\nb",
    min_length: null,
    max_length: null,
    ...overrides,
  } as FormFieldDef;
}

const parse = (def: FormFieldDef, value: unknown) =>
  buildZodSchema([def]).safeParse({ campo: value });

describe("optional fields left empty", () => {
  it.each(["text", "tel", "textarea", "email", "date", "select", "number"] as const)(
    "accepts an empty %s and stores no value",
    (field_type) => {
      const result = parse(field({ field_type }), "");
      expect(result.success).toBe(true);
      expect(result.data?.campo).toBeUndefined();
    }
  );

  it("accepts a radio group with nothing selected", () => {
    expect(parse(field({ field_type: "radio" }), null).success).toBe(true);
  });

  it("ignores min_length when the field is empty", () => {
    expect(parse(field({ min_length: 5 }), "").success).toBe(true);
  });

  it("accepts a missing key", () => {
    expect(buildZodSchema([field({})]).safeParse({}).success).toBe(true);
  });
});

describe("required fields left empty", () => {
  it.each([
    ["text", ""],
    ["email", ""],
    ["date", ""],
    ["select", ""],
    ["number", ""],
    ["radio", null],
    ["checkbox", false],
  ] as const)("rejects an empty %s with a single readable message", (field_type, value) => {
    const result = parse(field({ field_type, required: true }), value);
    expect(result.error?.issues.map((i) => i.message)).toEqual(["Campo es requerido"]);
  });

  it("rejects a missing key", () => {
    const result = buildZodSchema([field({ required: true })]).safeParse({});
    expect(result.error?.issues[0].message).toBe("Campo es requerido");
  });
});

describe("filled fields", () => {
  it.each([
    ["text", "hola", "hola"],
    ["email", "a@ues.edu.sv", "a@ues.edu.sv"],
    ["date", "2026-12-22", "2026-12-22"],
    ["select", "a", "a"],
    ["radio", "b", "b"],
    ["number", "0", 0],
    ["number", "12.5", 12.5],
    ["checkbox", true, true],
  ] as const)("keeps a valid %s", (field_type, value, expected) => {
    for (const required of [true, false]) {
      expect(parse(field({ field_type, required }), value).data?.campo).toBe(expected);
    }
  });

  it.each([
    ["email", "nope"],
    ["date", "22/12/2026"],
    ["select", "c"],
    ["number", "abc"],
  ] as const)("rejects an invalid %s even when optional", (field_type, value) => {
    expect(parse(field({ field_type }), value).success).toBe(false);
  });

  it("enforces min_length and max_length in Spanish", () => {
    const def = field({ min_length: 3, max_length: 5 });
    expect(parse(def, "ab").error?.issues[0].message).toBe("Mínimo 3 caracteres");
    expect(parse(def, "abcdef").error?.issues[0].message).toBe("Máximo 5 caracteres");
    expect(parse(def, "abcd").success).toBe(true);
  });
});

it("drops keys the form does not define instead of rejecting the submission", () => {
  const result = buildZodSchema([field({})]).safeParse({ campo: "x", retirado: "y" });
  expect(result.data).toEqual({ campo: "x" });
});
