import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ClinicSchedule from "@/components/sdui/blocks/ClinicSchedule";
import InfoCard from "@/components/sdui/blocks/InfoCard";
import MapSchedule from "@/components/sdui/blocks/MapSchedule";
import MarkdownContent from "@/components/sdui/MarkdownContent";

const render = (content: string) => renderToStaticMarkup(<MarkdownContent content={content} />);

describe("MarkdownContent", () => {
  it.each([
    ["scripts", "<script>alert(1)</script>"],
    ["event handlers", '<img src="x" onerror="alert(1)">'],
    ["javascript links", '<a href="javascript:alert(1)">x</a>'],
    ["inline styles", '<p style="position:fixed">x</p>'],
    // An input can only survive as the disabled checkbox of a task list.
    ["forms", '<form action="https://evil.test"><input name="clave"></form>'],
    ["frames of other sites", '<iframe src="https://evil.test/embed/"></iframe>'],
    ["look-alike frame hosts", '<iframe src="https://www.youtube.com.evil.test/embed/x"></iframe>'],
    ["frames that climb out of the allowed path", '<iframe src="https://www.google.com/maps/embed/../../url?q=https://evil.test"></iframe>'],
    ["encoded climbs", '<iframe src="https://www.youtube.com/embed/%2e%2e/redirect?q=https://evil.test"></iframe>'],
    ["frame documents", '<iframe srcdoc="<script>alert(1)</script>"></iframe>'],
  ])("removes %s", (_name, html) => {
    expect(render(html)).not.toMatch(/alert|onerror|javascript:|style=|<form|<iframe|evil/);
  });

  it.each([
    "https://www.youtube.com/embed/abc",
    "https://www.youtube-nocookie.com/embed/abc",
    "https://player.vimeo.com/video/1",
    "https://www.google.com/maps/embed?pb=1",
  ])("keeps the video or map %s", (src) => {
    expect(render(`<iframe src="${src}" width="560" height="315"></iframe>`)).toContain(`src="${src}"`);
  });

  it("keeps the source of an HTML video", () => {
    expect(render('<video controls><source src="/v.mp4" type="video/mp4"></video>')).toContain('<source src="/v.mp4" type="video/mp4"/>');
  });

  it.each([
    ["footnotes", "Nota[^1]\n\n[^1]: texto"],
    ["links to a heading", '[ir](#titulo)\n\n<h2 id="titulo">T</h2>'],
  ])("keeps %s working inside the page", (_name, content) => {
    const html = render(content);
    const [, target] = html.match(/href="#([^"]+)"/)!;
    expect(html).toContain(`id="${target}"`);
    expect(html).not.toMatch(/href="#[^>]*target="_blank"/);
  });

  it.each(["[Llamar](tel:+50322001100)", '<a href="tel:+50322001100">Llamar</a>'])("keeps the phone link %s", (content) => {
    expect(render(content)).toContain('<a href="tel:+50322001100"');
  });

  it("keeps the formatting the CMS editor writes", () => {
    const html = render("**a** <u>b</u>\n\n| x |\n|---|\n| y |\n\n[v](https://cms.test/a.mp4)\n\n![foto](/uploads/a.png)");
    for (const part of ["<strong>a</strong>", "<u>b</u>", "<table>", "<video", 'src="/uploads/a.png"']) {
      expect(html).toContain(part);
    }
  });
});

const text = 'Precios **accesibles** <img src="x" onerror="alert(1)">';
it.each([
  ["InfoCard", <InfoCard key="a" title="T" body={text} cta={null} />],
  ["ClinicSchedule", <ClinicSchedule key="b" clinic_name="C" hours={[]} schedule_text={text} />],
  ["MapSchedule", <MapSchedule key="c" clinic_name="C" address={null} embed_url="https://www.google.com/maps/embed?pb=1" hours={[]} schedule_text={text} />],
])("%s formats its text and removes unsafe HTML", (_name, block) => {
  const html = renderToStaticMarkup(block);
  expect(html).toContain("<strong>accesibles</strong>");
  expect(html).not.toContain("onerror");
});
