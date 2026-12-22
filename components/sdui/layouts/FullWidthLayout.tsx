/**
 * FullWidthLayout — page wrapper with Navbar and Footer, no max-width constraint on content.
 * Used for layout: "full-width" pages (hero sections, landing pages, etc.).
 */

import type { NavbarData, FooterData } from "@/types/page";
import type { Viewer } from "@/lib/viewer";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { MobileBottomNav } from "./MobileBottomNav";

interface FullWidthLayoutProps {
  navbar: NavbarData;
  footer: FooterData;
  viewer: Viewer;
  children: React.ReactNode;
}

export function FullWidthLayout({ navbar, footer, viewer, children }: FullWidthLayoutProps) {
  return (
    <>
      <Navbar navbar={navbar} viewer={viewer} />
      <main className="flex-1 w-full">
        {children}
      </main>
      <Footer footer={footer} />
      <MobileBottomNav navbar={navbar} viewer={viewer} />
    </>
  );
}
