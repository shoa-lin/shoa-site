import { profile } from "../data/profile.ts";
import { getDictionary, localeMeta, type Locale } from "./i18n.ts";
import { canonicalUrl } from "./routes.ts";

export const personId = "https://www.bydziwen.top/#shoa-lin";
export const officialSiteUrl = "https://www.bydziwen.top/";

export function personImageUrl(site: URL | string): string {
  return new URL(profile.avatar, site).href;
}

export function buildPersonJsonLd(locale: Locale, site: URL | string) {
  const dictionary = getDictionary(locale);
  return {
    "@type": "Person",
    "@id": personId,
    name: profile.name,
    givenName: "Shoa",
    familyName: "Lin",
    alternateName: "pand_lin",
    url: officialSiteUrl,
    image: personImageUrl(site),
    email: `mailto:${profile.email}`,
    jobTitle: dictionary.person.jobTitle,
    description: dictionary.home.intro,
    disambiguatingDescription: dictionary.person.disambiguatingDescription,
    knowsAbout: [
      dictionary.person.knowsAboutGraph,
      dictionary.person.knowsAboutAgents,
      dictionary.person.knowsAboutCollaboration,
    ],
    sameAs: [profile.github, profile.x],
  };
}

export function buildWebsiteJsonLd(locale: Locale) {
  const dictionary = getDictionary(locale);
  return {
    "@type": "WebSite",
    name: profile.name,
    url: canonicalUrl(locale, "/"),
    inLanguage: localeMeta[locale].htmlLang,
    description: dictionary.meta.siteDescription,
    publisher: { "@id": personId },
    author: { "@id": personId },
  };
}

export function buildHomeJsonLd(locale: Locale, site: URL | string) {
  return {
    "@context": "https://schema.org",
    "@graph": [buildPersonJsonLd(locale, site), buildWebsiteJsonLd(locale)],
  };
}

export function buildAboutJsonLd(locale: Locale, site: URL | string) {
  const dictionary = getDictionary(locale);
  return {
    "@context": "https://schema.org",
    "@graph": [
      buildPersonJsonLd(locale, site),
      {
        "@type": "ProfilePage",
        url: canonicalUrl(locale, "/about"),
        name: dictionary.about.title,
        inLanguage: localeMeta[locale].htmlLang,
        mainEntity: { "@id": personId },
      },
    ],
  };
}

export function personAuthorJsonLd(authorName: string) {
  if (authorName !== profile.name) {
    return {
      "@type": "Person",
      name: authorName,
    };
  }
  return {
    "@type": "Person",
    "@id": personId,
    name: profile.name,
    url: officialSiteUrl,
    sameAs: [profile.github, profile.x],
  };
}
