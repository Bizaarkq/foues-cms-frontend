import { MagazineEditionPage, magazineEditionMetadata, type MagazineEditionPageProps } from "@/components/pages/MagazineEditionPage";

/** Cached page for visitors without a session. See "Caching" in CLAUDE.md. */

// Rebuilt from the data cache in the background, so an optional block that
// failed to load does not stay empty until the next publication.
export const revalidate = 300;

// Nothing is built ahead of time (the CMS is unavailable during docker build);
// pages enter the cache on their first visit.
export const generateStaticParams = () => [];

export const generateMetadata = magazineEditionMetadata;

export default function Page(props: MagazineEditionPageProps) {
  return <MagazineEditionPage {...props} viewer={null} />;
}
