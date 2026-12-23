/**
 * Navbar — dos filas: logo con la cuenta, y el menú debajo.
 * RSC (sin "use client"). Recibe NavbarData desde getPageByPath().
 * Dropdown: grupo `group` + `group-hover:flex` sin JavaScript.
 *
 * Qué entradas se muestran y cuáles enlazan: lib/navigation.ts.
 */

import Link from "next/link";
import { ChevronDown, Monitor } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import type { NavbarData, RouteNavItem } from "@/types/page";
import { signOut } from "@/lib/auth";
import { env } from "@/lib/env";
import { menuItems, navHref } from "@/lib/navigation";
import type { Viewer } from "@/lib/viewer";
import { UserMenu } from "./UserMenu";

function NavItem({ item }: { item: RouteNavItem }) {
  const hasChildren = item.children.length > 0;
  const label = item.label ?? item.slug ?? item.path;

  const triggerClass =
    "flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 text-[0.9375rem] font-medium text-[var(--color-foues-text-body)] hover:bg-[var(--color-foues-tint)] hover:text-[var(--color-foues-heading)] focus-visible:outline-2 focus-visible:outline-[var(--color-foues-accent)] transition-colors";

  const href = navHref(item);
  const chevron = hasChildren && (
    <ChevronDown className="h-4 w-4 text-[var(--color-foues-text-muted)] transition-transform group-hover:rotate-180" />
  );
  // Without a page the entry only opens its list; a button keeps it reachable
  // with the keyboard, which is what reveals the list (focus-within).
  const trigger = href ? (
    <Link href={href} className={triggerClass} aria-haspopup={hasChildren ? "true" : undefined}>
      {label}
      {chevron}
    </Link>
  ) : (
    <button type="button" className={`${triggerClass} cursor-default text-left`} aria-haspopup="true">
      {label}
      {chevron}
    </button>
  );

  return (
    <li className="relative group">
      {trigger}

      {/* Dropdown */}
      {hasChildren && (
        <ul className="absolute left-0 top-full z-10 hidden min-w-64 flex-col rounded-[var(--radius-foues-card)] border border-[var(--color-foues-border)] bg-[var(--color-foues-surface-raised)] p-2 shadow-[0_16px_40px_-16px_rgb(0_0_0/0.3)] group-hover:flex group-focus-within:flex">
          {item.children.map((child) => {
            const childLabel = child.label ?? child.slug ?? child.path;
            const childHref = navHref(child);
            return (
              <li key={child.documentId}>
                {childHref === null ? (
                  <span className="block rounded-[10px] px-3 py-2 text-sm font-semibold text-[var(--color-foues-text-muted)] cursor-default">
                    {childLabel}
                  </span>
                ) : (
                  <Link
                    href={childHref}
                    className="block rounded-[10px] px-3 py-2 text-sm text-[var(--color-foues-text-body)] hover:bg-[var(--color-foues-tint)] hover:text-[var(--color-foues-heading)]"
                  >
                    {childLabel}
                  </Link>
                )}
                {child.children.length > 0 && (
                  <ul className="ml-3 border-l border-[var(--color-foues-border)] pl-2">
                    {child.children.map((grandchild) => {
                      const gcLabel = grandchild.label ?? grandchild.slug ?? grandchild.path;
                      const gcHref = navHref(grandchild);
                      return (
                        <li key={grandchild.documentId}>
                          {gcHref === null ? (
                            <span className="block rounded-[10px] px-3 py-1.5 text-sm text-[var(--color-foues-text-faint)] cursor-default">
                              {gcLabel}
                            </span>
                          ) : (
                            <Link
                              href={gcHref}
                              className="block rounded-[10px] px-3 py-1.5 text-sm text-[var(--color-foues-text-muted)] hover:bg-[var(--color-foues-tint)] hover:text-[var(--color-foues-heading)]"
                            >
                              {gcLabel}
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

export function Navbar({ navbar, viewer }: { navbar: NavbarData; viewer: Viewer }) {
  const items = menuItems(navbar.items, viewer);

  async function doSignOut() {
    'use server';
    await signOut({ redirectTo: '/' });
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--color-foues-hairline)] bg-[var(--color-foues-surface-raised)]">
      <div className="foues-shell flex h-16 items-center justify-between gap-6 xl:h-[4.5rem]">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-foues-accent)]"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--color-foues-ground)] font-display text-sm font-bold text-white">
            UES
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="font-display text-lg font-semibold tracking-[-0.02em] text-[var(--color-foues-heading)]">
              Facultad de Odontología
            </span>
            <span className="text-sm text-[var(--color-foues-text-muted)]">Universidad de El Salvador</span>
          </span>
        </Link>

        {/* The full menu needs about 1180px, so narrower screens use the bottom bar
            (same breakpoint in MobileBottomNavClient and ThemeToggle).
            Below xl the account and Campus Virtual are in the bottom sheet. */}
        <div className="hidden items-center gap-3 xl:flex">
          {env.campusVirtualUrl && (
            <a
              href={env.campusVirtualUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center gap-2 rounded-full px-4 font-medium text-[var(--color-foues-text-body)] transition-colors hover:bg-[var(--color-foues-tint)] hover:text-[var(--color-foues-heading)] focus-visible:outline-2 focus-visible:outline-[var(--color-foues-accent)]"
            >
              <Monitor className="h-4 w-4" aria-hidden="true" />
              Campus Virtual
            </a>
          )}
          {viewer?.user?.name && viewer.user.email ? (
            <UserMenu
              name={viewer.user.name}
              email={viewer.user.email}
              roleName={viewer.user.role?.name ?? null}
              signOutAction={doSignOut}
            />
          ) : (
            <Link href="/login" className={buttonClass("secondary")}>
              Iniciar sesión
            </Link>
          )}
        </div>
      </div>

      {items.length > 0 && (
        <nav aria-label="Menú principal" className="foues-shell hidden pb-2 xl:block">
          <ul className="-mx-2.5 flex flex-wrap items-center">
            {items.map((item) => (
              <NavItem key={item.documentId} item={item} />
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
