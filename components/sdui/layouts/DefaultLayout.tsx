/**
 * DefaultLayout — standard page wrapper with Navbar and Footer.
 * Used for layout: "default" pages (centered content, max-width container).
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
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8">
        {children}
      </main>
      <Footer footer={footer} />
      <MobileBottomNav navbar={navbar} viewer={viewer} />
    </>
  );
}
