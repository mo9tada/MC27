// Single source of truth for MC27's public details. Used by the page metadata,
// sitemap, robots.txt, JSON-LD structured data, the home page and the contact
// page — update a value here and every place (including what Google reads)
// stays in sync.

/** The one domain Google should index. No www, no http, no *.vercel.app. */
export const PRODUCTION_URL = "https://clubmc27.tn";

/**
 * Canonical origin used in canonical tags, og:url, the sitemap, robots.txt and
 * JSON-LD. Every production build (Vercel production *and* preview, or a local
 * `next build`) always uses https://clubmc27.tn, whatever NEXT_PUBLIC_SITE_URL
 * says — a stray value there (e.g. the old https://mc-27.vercel.app) is what
 * kept clubmc27.tn out of Google. NEXT_PUBLIC_SITE_URL only applies to
 * `next dev`, so local links point at localhost.
 */
export const SITE_URL = (
  (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_SITE_URL) ||
  PRODUCTION_URL
).replace(/\/+$/, "");

/** The interactive QR-code menu (separate Vercel project, MC27-Menu repo). */
export const MENU_APP_URL = (process.env.MENU_APP_URL || "https://mc27m.vercel.app").replace(/\/+$/, "");

export const BUSINESS = {
  /** On-site brand. */
  name: "MC27 Coffee",
  /** Names people search for locally and on social media. */
  alternateNames: ["Club MC27", "Club MC27 Menzel Temime"],
  streetAddress: "C27",
  locality: "Menzel Temime",
  postalCode: "8080",
  region: "Nabeul",
  countryCode: "TN",
  // Opening hours (every day), shown on the site and published to search engines.
  opens: "08:00",
  closes: "00:00",
  hoursLabel: "Tous les jours, 8:00 – 00:00",
  priceRange: "3 – 43 DT",
} as const;

/** "C27, 8080 Menzel Temime, Nabeul" — the address as shown to visitors. */
export const ADDRESS_LABEL = `${BUSINESS.streetAddress}, ${BUSINESS.postalCode} ${BUSINESS.locality}, ${BUSINESS.region}`;

/** All public phone lines; the first one is the main number. */
export const PHONES = [
  { label: "+216 21 414 040", href: "tel:+21621414040", e164: "+21621414040" },
  { label: "+216 22 259 906", href: "tel:+21622259906", e164: "+21622259906" },
  { label: "+216 22 051 000", href: "tel:+21622051000", e164: "+21622051000" },
] as const;

export const PHONE = PHONES[0];

export const SOCIAL_LINKS = [
  { label: "Facebook", handle: "Club MC27", href: "https://www.facebook.com/clubmc27/" },
  { label: "Instagram", handle: "@club_mc27", href: "https://www.instagram.com/club_mc27/" },
  { label: "TikTok", handle: "@club.mc27", href: "https://www.tiktok.com/@club.mc27" },
] as const;

export function absoluteUrl(path: string) {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
