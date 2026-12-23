"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

// The script in app/layout.tsx sets the attribute before the first paint, so
// <html> is the source of truth and not React state.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-foues-theme"] });
  return () => observer.disconnect();
}
const isDarkNow = () => document.documentElement.dataset.fouesTheme === "dark";

function toggle() {
  const next = !isDarkNow();
  if (next) {
    document.documentElement.dataset.fouesTheme = "dark";
  } else {
    delete document.documentElement.dataset.fouesTheme;
  }
  try {
    localStorage.setItem("foues-theme", next ? "dark" : "light");
  } catch {
    // localStorage unavailable (private browsing) — ignore.
  }
}

export function ThemeToggle() {
  const isDark = useSyncExternalStore(subscribe, isDarkNow, () => false);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Usar el modo claro" : "Usar el modo oscuro"}
      className="fixed bottom-20 right-4 z-50 rounded-full border border-[var(--color-foues-hairline)] p-3 shadow-md bg-[var(--color-foues-surface-raised)] text-[var(--color-foues-text-base)] xl:bottom-4"
    >
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}
