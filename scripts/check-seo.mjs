import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const root = resolve(process.argv[2] ?? "dist");
const failures = [];

function walk(directory, output = []) {
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) walk(path, output);
    else if (path.endsWith(".html")) output.push(path);
  }
  return output;
}

function jsonLdNodes(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
    .flatMap(([, raw]) => {
      const data = JSON.parse(raw);
      if (Array.isArray(data)) return data;
      if (data["@graph"]) return data["@graph"];
      return [data];
    });
}

if (!existsSync(root)) throw new Error(`Missing build directory: ${root}`);
const htmlFiles = walk(root);

for (const file of htmlFiles) {
  const path = relative(root, file);
  const html = readFileSync(file, "utf8");
  // Astro redirect stubs (astro.config.mjs `redirects`) only need a valid target, canonical and noindex.
  const refresh = /<meta http-equiv="refresh" content="\d+;\s*url=([^"]+)"/.exec(html)?.[1];
  if (refresh) {
    if (!/<meta name="robots" content="noindex"/.test(html)) failures.push(`${path}: redirect without noindex`);
    if (!/<link rel="canonical" href="https:\/\/www\.bydziwen\.top\//.test(html)) failures.push(`${path}: redirect without canonical`);
    const target = refresh.replace(/[?#].*$/, "").replace(/\/$/, "");
    if (![join(root, target, "index.html"), join(root, `${target}.html`)].some((candidate) => existsSync(candidate))) {
      failures.push(`${path}: redirect target ${refresh} does not exist`);
    }
    continue;
  }
  const required = [
    ["title", /<title>[^<]+<\/title>/],
    ["description", /<meta name="description" content="[^"]+"/],
    ["canonical", /<link rel="canonical" href="https:\/\/www\.bydziwen\.top\//],
    ["og title", /<meta property="og:title" content="[^"]+"/],
    ["og description", /<meta property="og:description" content="[^"]+"/],
    ["og url", /<meta property="og:url" content="https:\/\/www\.bydziwen\.top\//],
    ["og image", /<meta property="og:image" content="https:\/\/www\.bydziwen\.top\//],
    ["og site_name", /<meta property="og:site_name" content="Shoa Lin"/],
    ["twitter card", /<meta name="twitter:card" content="summary_large_image"/],
  ];
  for (const [label, pattern] of required) if (!pattern.test(html)) failures.push(`${path}: missing ${label}`);
  // hreflang alternates: at least one locale plus x-default, and every target must be a built page.
  const alternates = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="https:\/\/www\.bydziwen\.top(\/[^"]*)"/g)];
  if (alternates.length < 2) failures.push(`${path}: expected hreflang alternates plus x-default`);
  if (!alternates.some(([, lang]) => lang === "x-default")) failures.push(`${path}: missing x-default alternate`);
  for (const [, lang, href] of alternates) {
    const clean = href.replace(/[?#].*$/, "");
    const candidates = /\.[a-z0-9]+$/i.test(clean)
      ? [join(root, clean)]
      : [join(root, clean, "index.html"), join(root, `${clean}.html`)];
    if (!candidates.some((target) => existsSync(target))) failures.push(`${path}: hreflang ${lang} points to missing ${href}`);
  }
  const canonical = /<link rel="canonical" href="(https:\/\/www\.bydziwen\.top[^"]*)"/.exec(html)?.[1];
  const ogUrl = /<meta property="og:url" content="(https:\/\/www\.bydziwen\.top[^"]*)"/.exec(html)?.[1];
  for (const [label, href] of [["canonical", canonical], ["og:url", ogUrl], ...alternates.map(([, lang, href]) => [`hreflang ${lang}`, `https://www.bydziwen.top${href}`])]) {
    if (!href) continue;
    const pathname = new URL(href).pathname;
    const isFile = /\.[a-z0-9]+$/i.test(pathname) || pathname === "/404";
    if (!isFile && !pathname.endsWith("/")) failures.push(`${path}: ${label} is missing a trailing slash (${href})`);
  }

  const isLocaleHome = path === "index.html" || /^[a-z]{2}\/index\.html$/.test(path);
  const isAbout = path === "about/index.html" || /^[a-z]{2}\/about\/index\.html$/.test(path);
  if (isLocaleHome || isAbout) {
    const nodes = jsonLdNodes(html);
    const person = nodes.find((node) => node["@type"] === "Person");
    if (!person) failures.push(`${path}: missing Person JSON-LD`);
    else {
      if (person.name !== "Shoa Lin") failures.push(`${path}: Person name should be Shoa Lin`);
      if (person.givenName !== "Shoa" || person.familyName !== "Lin") failures.push(`${path}: Person is missing givenName/familyName`);
      const sameAs = person.sameAs ?? [];
      if (!sameAs.includes("https://github.com/shoa-lin")) failures.push(`${path}: Person sameAs missing GitHub`);
      if (!sameAs.includes("https://x.com/pand_lin")) failures.push(`${path}: Person sameAs missing X`);
      if (person.url !== "https://www.bydziwen.top/") failures.push(`${path}: Person url should be the official site`);
    }
    if (isLocaleHome && !nodes.some((node) => node["@type"] === "WebSite")) {
      failures.push(`${path}: missing WebSite JSON-LD`);
    }
    if (isAbout && !nodes.some((node) => node["@type"] === "ProfilePage")) {
      failures.push(`${path}: missing ProfilePage JSON-LD`);
    }
  }

  const isArticle = /(?:^|\/)blog\/[^/]+\/index\.html$/.test(path) && !/(?:^|\/)blog\/index\.html$/.test(path);
  if (isArticle) {
    const articleNodes = jsonLdNodes(html);
    const posting = articleNodes.find((node) => node["@type"] === "Article" || node["@type"] === "BlogPosting");
    if (!posting) {
      failures.push(`${path}: missing Article or BlogPosting JSON-LD`);
    } else if (posting.author?.name === "Shoa Lin" && posting.author["@id"] !== "https://www.bydziwen.top/#shoa-lin") {
      failures.push(`${path}: Shoa Lin author is missing the shared Person @id`);
    }
    if (!/<meta property="article:published_time" content="\d{4}-\d{2}-\d{2}T/.test(html)) {
      failures.push(`${path}: missing article:published_time`);
    }
    if (!/<time datetime="\d{4}-\d{2}-\d{2}T/.test(html)) {
      failures.push(`${path}: missing ISO <time datetime>`);
    }
  }
}

const sitemapIndex = join(root, "sitemap-index.xml");
const sitemap = join(root, "sitemap-0.xml");
if (!existsSync(sitemapIndex) || !existsSync(sitemap)) failures.push("missing sitemap output");
else if (/\/projects/.test(readFileSync(sitemap, "utf8"))) failures.push("sitemap contains forbidden project URL");

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log(`SEO check passed (${htmlFiles.length} HTML pages).`);
