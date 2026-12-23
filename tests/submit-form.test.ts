import { beforeEach, describe, expect, it, vi } from "vitest";

const extraHeaders = vi.hoisted((): Record<string, string> => ({}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "10.0.0.1", ...extraHeaders }),
}));

import { submitForm } from "@/app/actions/submit-form";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

const formResponse = (names: string[]) =>
  Response.json({
    data: {
      title: "Contacto",
      fields: names.map((name) => ({ name, label: name, field_type: "text", required: true })),
    },
  });

beforeEach(() => {
  fetchMock.mockReset();
});

describe("submitForm", () => {
  it("reads the current form definition, never a cached one", async () => {
    fetchMock
      .mockResolvedValueOnce(formResponse(["nombre"]))
      .mockResolvedValueOnce(Response.json({ data: {} }, { status: 201 }));

    expect(await submitForm({ formId: "f1", data: { nombre: "Ana" } })).toEqual({ ok: true });

    expect(fetchMock.mock.calls[0][1]).toMatchObject({ cache: "no-store" });
    const saved = JSON.parse(fetchMock.mock.calls[1][1].body).data;
    expect(saved).toMatchObject({
      form_id: "f1",
      form_title: "Contacto",
      data: { nombre: "Ana" },
      ip_address: "10.0.0.1",
    });
  });

  it("does not save invalid data and names the failing field", async () => {
    fetchMock.mockResolvedValueOnce(formResponse(["nombre"]));
    const result = await submitForm({ formId: "f1", data: { nombre: "" } });
    expect(result).toMatchObject({ ok: false, fieldErrors: { nombre: "nombre es requerido" } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refuses requests of the visual editor, which have no rate limit", async () => {
    extraHeaders["x-live-editor"] = "1";
    const result = await submitForm({ formId: "f1", data: { nombre: "Ana" } });
    delete extraHeaders["x-live-editor"];
    expect(result.ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [403, "No pudimos guardar tu respuesta. Comunícate con la facultad."],
    [429, "El servicio no está disponible en este momento. Inténtalo de nuevo en unos minutos."],
    [500, "El servicio no está disponible en este momento. Inténtalo de nuevo en unos minutos."],
  ])("only asks to retry a failed save when it can work later (HTTP %i)", async (status, error) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock
      .mockResolvedValueOnce(formResponse(["nombre"]))
      .mockResolvedValueOnce(new Response("no", { status }));
    expect(await submitForm({ formId: "f1", data: { nombre: "Ana" } })).toEqual({ ok: false, error });
  });

  it.each([
    ["is unreachable", () => fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"))],
    ["answers with an error", () => fetchMock.mockResolvedValueOnce(new Response("down", { status: 502 }))],
  ])("says the service is unavailable when the CMS %s", async (_name, fail) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fail();
    expect(await submitForm({ formId: "f1", data: { nombre: "Ana" } })).toEqual({
      ok: false,
      error: "El servicio no está disponible en este momento. Inténtalo de nuevo en unos minutos.",
    });
  });

  it("says the form is gone only when the CMS confirms it", async () => {
    fetchMock.mockResolvedValueOnce(new Response("no", { status: 404 }));
    expect(await submitForm({ formId: "f1", data: {} })).toEqual({
      ok: false,
      error: "Este formulario ya no está disponible.",
    });
  });
});
