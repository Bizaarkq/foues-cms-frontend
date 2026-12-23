/**
 * DefaultLayout — standard page wrapper with Navbar and Footer.
 * Used for layout: "default" pages (standard content width).
 * Each block brings its own width and margins (`.foues-shell`), so <main> has none.
 */

import type { NavbarData, FooterData } from "@/types/page";
import type { Viewer } from "@/lib/viewer";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { MobileBottomNav } from "./MobileBottomNav";

interface DefaultLayoutProps {
  navbar: NavbarData;
  footer: FooterData;
  viewer: Viewer;
  children: React.ReactNode;
}

export function DefaultLayout({ navbar, footer, viewer, children }: DefaultLayoutProps) {
  return (
    <>
      <Navbar navbar={navbar} viewer={viewer} />
      <main className="w-full flex-1">
        {children}
      </main>
      <Footer footer={footer} />
      <MobileBottomNav navbar={navbar} viewer={viewer} />
    </>
  );
}
