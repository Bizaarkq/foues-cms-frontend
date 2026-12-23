import type { ComponentProps } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import HeroPage from "@/components/sdui/blocks/HeroPage";
import ProcessSteps from "@/components/sdui/blocks/ProcessSteps";
import StaffSection from "@/components/sdui/blocks/StaffSection";

// The real icon loads on demand, so it is missing from static markup.
vi.mock("@/components/ui/LucideIcon", () => ({
  LucideIcon: ({ className }: { className?: string }) => <svg className={className} />,
}));

const photo = { url: "/uploads/a.jpg", alternativeText: null } as ComponentProps<typeof HeroPage>["backgroundImage"];

describe("HeroPage", () => {
  const hero = (gradient: ComponentProps<typeof HeroPage>["gradient"]) =>
    render(<HeroPage title="T" subtitle={null} backgroundImage={photo} gradient={gradient} />);

  it.each([["none"], [null]] as const)("lays nothing over the photo when the CMS gradient is %s", (gradient) => {
    expect(hero(gradient)).not.toContain("linear-gradient");
  });

  it.each([["primary"], ["secondary"]] as const)("lays the %s gradient over the photo", (gradient) => {
    expect(hero(gradient)).toContain("linear-gradient");
  });
});

it("shows the icon of a step on every screen size", () => {
  const html = render(<ProcessSteps title={null} steps={[{ number: 1, title: "T", description: null, icon: "Users" }] as never} />);
  expect(html.match(/<svg[^>]*class="([^"]*)"/)![1].split(" ")).not.toContain("hidden");
});

it.each([
  ["Dra. Ana Pérez", "AP"],
  ["Dr Juan Pérez Soto", "JP"],
  ["María de la Cruz", "MC"],
  ["ana pérez", "AP"],
  ["Ana", "A"],
])("stands in for the photo of %s with %s", (nombre, initials) => {
  const html = render(<StaffSection titulo={null} unidad={{ miembros: [{ documentId: "a", nombre, foto: null }] } as never} />);
  expect(html).toContain(`>${initials}<`);
});
