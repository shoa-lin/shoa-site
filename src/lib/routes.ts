import { assertLocale, localeMeta, locales, type Locale } from "./i18n.ts";

const site = "https://www.bydziwen.top";

function splitSuffix(path: string): { pathname: string; suffix: string } {
  const index = path.search(/[?#]/);
  return index === -1
    ? { pathname: path, suffix: "" }
    : { pathname: path.slice(0, index), suffix: path.slice(index) };
}

// The sitemap and the server's own 301s are trailing-slash: /about/, not /about. Routes without
// a file extension get a trailing slash so canonical, hreflang, og:url, and internal links agree
// with the URLs crawlers actually land on, instead of bouncing through a redirect. File-like
// paths (e.g. /rss.xml) keep their exact form.
function normalizePath(path: string): string {
  if (!path || path === "/") return "/";
  const trimmed = `/${path.replace(/^\/+|\/+$/g, "")}`;
  return /\.[a-z0-9]+$/i.test(trimmed) ? trimmed : `${trimmed}/`;
}

export function localizedPath(locale: string, path: string): string {
  assertLocale(locale);
  const { pathname, suffix } = splitSuffix(path);
  const normalized = normalizePath(pathname);
  // Astro only special-cases the literal top-level src/pages/404.astro (the unprefixed zh
  // route) into a flat /404.html, for static hosts that look for it there; every other
  // locale's src/pages/[locale]/404.astro still builds an ordinary /<locale>/404/ directory.
  if (locale === "zh" && normalized === "/404/") return `/404${suffix}`;
  if (locale === "zh") return `${normalized}${suffix}`;
  if (normalized === "/") return `/${locale}/${suffix}`;
  return `/${locale}${normalized}${suffix}`;
}

export function alternateLinks(
  path: string,
  available: readonly Locale[] = locales,
  defaultLocale?: Locale,
): Array<{ hreflang: string; href: string }> {
  const present = locales.filter((locale) => available.includes(locale));
  const links = present.map((locale) => ({
    hreflang: localeMeta[locale].htmlLang,
    href: new URL(localizedPath(locale, path), site).href,
  }));

  const fallback = defaultLocale && present.includes(defaultLocale) ? defaultLocale : present.includes("zh") ? "zh" : present[0] ?? "zh";
  links.push({ hreflang: "x-default", href: new URL(localizedPath(fallback, path), site).href });
  return links;
}

export function localeFromPath(pathname: string): Locale {
  const first = pathname.split("/").filter(Boolean)[0];
  return first && first !== "zh" && locales.includes(first as Locale) ? (first as Locale) : "zh";
}

export function canonicalUrl(locale: Locale, path: string): string {
  return new URL(localizedPath(locale, path), site).href;
}
