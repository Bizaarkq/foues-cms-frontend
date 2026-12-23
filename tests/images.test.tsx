import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ComponentProps } from "react";
import Carousel from "@/components/sdui/blocks/Carousel";
import HeroLanding from "@/components/sdui/blocks/HeroLanding";
import HeroPage from "@/components/sdui/blocks/HeroPage";
import StaffSection from "@/components/sdui/blocks/StaffSection";
import { CardDefault, CardFeatured, CardHorizontal } from "@/components/sdui/elements/cards";
import { mediaPosition } from "@/lib/media";
import type { StrapiMedia } from "@/types/strapi";

const photo = (focalPoint: unknown) =>
  ({ documentId: "m", url: "/uploads/a.jpg", name: "a.jpg", alternativeText: "A", width: 1200, height: 800, focalPoint }) as StrapiMedia;

describe("mediaPosition", () => {
  it("keeps the focal point set in the CMS in view", () => {
    expect(mediaPosition(photo({ x: 20, y: 75.5 }))).toBe("20% 75.5%");
    expect(mediaPosition(photo({ x: 0, y: 100 }))).toBe("0% 100%");
  });

  it.each([[null], [undefined], [{}], [{ x: 20 }], [{ x: "20", y: 5 }], [{ x: -1, y: 50 }], [{ x: 50, y: 101 }], ["50% 50%"]])(
    "leaves the crop to the block for %j",
    (focalPoint) => expect(mediaPosition(photo(focalPoint))).toBeUndefined()
  );

  it("accepts a missing photo", () => expect(mediaPosition(null)).toBeUndefined());
});

const blocks = (image: StrapiMedia) => {
  const item = { image, title: "T", description: null, url: null, tag: null } as never;
  return {
    HeroLanding: <HeroLanding title="T" subtitle={null} backgroundImage={image} buttons={[]} />,
    HeroPage: <HeroPage title="T" subtitle={null} backgroundImage={image} gradient={null} />,
    Carousel: <Carousel {...({ title: null, autoplay: false, slides: [{ image, title: null, text: null, link: null }] } as ComponentProps<typeof Carousel>)} />,
    StaffSection: <StaffSection titulo={null} unidad={{ miembros: [{ documentId: "a", nombre: "Ana", foto: image }] } as never} />,
    CardDefault: <CardDefault item={item} />,
    CardFeatured: <CardFeatured item={item} />,
    CardHorizontal: <CardHorizontal item={item} />,
  };
};

describe.each(Object.keys(blocks(photo(null))) as (keyof ReturnType<typeof blocks>)[])("%s", (name) => {
  it("crops around the focal point, when there is one", () => {
    expect(render(blocks(photo({ x: 20, y: 75 }))[name])).toContain("object-position:20% 75%");
    expect(render(blocks(photo(null))[name])).not.toContain("object-position");
  });
});
