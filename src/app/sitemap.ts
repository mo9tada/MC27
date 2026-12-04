import type { MetadataRoute } from "next";

import { getUpcomingEvents } from "@/lib/events-data";
import { absoluteUrl } from "@/lib/site";

// Rebuilt at most once an hour so new events show up without a redeploy.
export const revalidate = 3600;

/**
 * When the content of the static pages last really changed. Bump it when you
 * edit their text: Google trusts lastModified only if it isn't just "now".
 */
const STATIC_PAGES_UPDATED = new Date("2026-12-04T00:00:00+01:00");

// Indexable public pages only. /spinwheel and /delivery-spinwheel are
// deliberately noindex (promo tools), so listing them would only make Search
// Console report "Submitted URL marked noindex". /admin and /api are private.
const STATIC_ROUTES: MetadataRoute.Sitemap = [
  { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
  { url: absoluteUrl("/menu"), changeFrequency: "weekly", priority: 0.9 },
  { url: absoluteUrl("/reservations"), changeFrequency: "monthly", priority: 0.8 },
  { url: absoluteUrl("/events"), changeFrequency: "daily", priority: 0.7 },
  { url: absoluteUrl("/contact"), changeFrequency: "monthly", priority: 0.6 },
];

const STATIC_PAGES: MetadataRoute.Sitemap = STATIC_ROUTES.map((page) => ({
  ...page,
  lastModified: STATIC_PAGES_UPDATED,
}));

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  try {
    const events = await getUpcomingEvents();
    const latestEvent = events.reduce<Date | null>(
      (latest, event) => (!latest || event.createdAt > latest ? event.createdAt : latest),
      null,
    );

    return [
      ...STATIC_PAGES.map((page) =>
        page.url === absoluteUrl("/events") && latestEvent && latestEvent > STATIC_PAGES_UPDATED
          ? { ...page, lastModified: latestEvent }
          : page,
      ),
      ...events.map((event) => ({
        url: absoluteUrl(`/events/${event.id}`),
        lastModified: event.createdAt,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      })),
    ];
  } catch (error) {
    // Never fail the build (or the sitemap) because the database is unreachable.
    console.error("sitemap: could not load events", error);
    return STATIC_PAGES;
  }
}
