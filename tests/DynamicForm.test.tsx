// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DynamicForm from "@/components/sdui/blocks/DynamicForm";
import type { FormDefinition } from "@/types/forms";

afterEach(cleanup);

const formDef = {
  documentId: "f1",
  title: "Contacto",
  description: null,
  submit_label: "Enviar",
  success_message: "Gracias",
  error_message: null,
  fields: [
    { name: "nombre", label: "Nombre", field_type: "text", required: true },
    { name: "correo", label: "Correo", field_type: "email", required: false },
  ],
} as unknown as FormDefinition;

function submit(action: Parameters<typeof DynamicForm>[0]["action"]) {
  render(<DynamicForm formDef={formDef} action={action} />);
  fireEvent.input(screen.getByLabelText(/Nombre/), { target: { value: "Ana" } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
}

describe("DynamicForm", () => {
  it("submits with an optional email left empty", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true });
    submit(action);
    expect(await screen.findByText("Gracias")).toBeTruthy();
    expect(action).toHaveBeenCalledWith({ formId: "f1", data: { nombre: "Ana" } });
  });

  it("always confirms a submission and moves the reader to the message", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true });
    render(<DynamicForm formDef={{ ...formDef, success_message: "" }} action={action} />);
    fireEvent.input(screen.getByLabelText(/Nombre/), { target: { value: "Ana" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
    const message = await screen.findByRole("status");
    expect(message.textContent).toBe("Formulario enviado correctamente.");
    expect(document.activeElement).toBe(message);
  });

  it("keeps the form and its values when the request is rejected", async () => {
    submit(vi.fn().mockRejectedValue(new Error("429")));
    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      "No se pudo enviar el formulario. Espera un momento e inténtalo de nuevo."
    );
    expect(screen.getByLabelText(/Nombre/)).toHaveProperty("value", "Ana");
  });

  it("asks to reload when the server rejects a field this page does not show", async () => {
    submit(
      vi.fn().mockResolvedValue({
        ok: false,
        error: "Datos inválidos.",
        fieldErrors: { nuevo: "Nuevo es requerido" },
      })
    );
    expect((await screen.findByRole("alert")).textContent).toBe(
      "El formulario cambió. Recarga la página para completar los campos nuevos."
    );
  });
});
