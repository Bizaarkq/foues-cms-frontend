"use server";

import type { ReactNode } from "react";
import { renderBlocks } from "@/components/live/renderBlocks";
import { isPreviewing } from "@/lib/draft-session";
import { mergeLiveContent, parseLiveBlocks } from "@/lib/live-content";
import { getPageByPath } from "@/lib/strapi";

/**
 * Renders unsaved content with the real blocks, which are Server Components.
 * Returns null when the preview pass does not cover the path or has expired.
 */
export async function renderLiveBlocks(path: string, content: unknown): Promise<ReactNode[] | null> {
  if (typeof path !== "string" || !(await isPreviewing(path))) return null;

  const live = parseLiveBlocks(content);
  if (!live) throw new Error("Invalid live content");

  const { route } = await getPageByPath(path, { draft: true });
  return renderBlocks(mergeLiveContent(route?.page?.content ?? [], live), path);
}
