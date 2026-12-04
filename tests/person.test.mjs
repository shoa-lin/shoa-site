import assert from "node:assert/strict";
import { test } from "node:test";

const site = "https://www.bydziwen.top";

test("Person JSON-LD uses the official name, split name, and existing public profiles", async () => {
  const { personId, officialSiteUrl, buildPersonJsonLd } = await import("../src/lib/person.ts");
  const person = buildPersonJsonLd("en", site);

  assert.equal(person["@type"], "Person");
  assert.equal(person["@id"], personId);
  assert.equal(person.name, "Shoa Lin");
  assert.equal(person.givenName, "Shoa");
  assert.equal(person.familyName, "Lin");
  assert.equal(person.alternateName, "pand_lin");
  assert.equal(person.url, officialSiteUrl);
  assert.equal(person.email, "mailto:shoa_lin@outlook.com");
  assert.equal(person.jobTitle, "Knowledge-graph researcher");
  assert.deepEqual(person.sameAs, ["https://github.com/shoa-lin", "https://x.com/pand_lin"]);
  assert.equal(person.image, "https://www.bydziwen.top/assets/avatar/profile.jpg");
  assert.match(person.description, /I'm Shoa Lin/);
  assert.doesNotMatch(person.description, /Former knowledge|前知识图谱/i);
  assert.ok(!person.sameAs.includes("https://eapi.site"));
});

test("Chinese Person copy keeps 曾任 for the architect role and leads with the name", async () => {
  const { buildPersonJsonLd } = await import("../src/lib/person.ts");
  const person = buildPersonJsonLd("zh", site);

  assert.match(person.description, /^我是 Shoa Lin，知识图谱研究员，曾任企业架构师/);
  assert.equal(person.jobTitle, "知识图谱研究员");
  assert.match(person.disambiguatingDescription, /bydziwen\.top/);
  assert.deepEqual(person.knowsAbout, ["知识图谱", "AI Agent 系统", "多 Agent 组织与协作"]);
});

test("homepage graph links WebSite to the shared Person id", async () => {
  const { personId, buildHomeJsonLd } = await import("../src/lib/person.ts");
  const graph = buildHomeJsonLd("zh", site)["@graph"];
  const website = graph.find((node) => node["@type"] === "WebSite");

  assert.equal(website.name, "Shoa Lin");
  assert.equal(website.url, "https://www.bydziwen.top/");
  assert.deepEqual(website.publisher, { "@id": personId });
  assert.deepEqual(website.author, { "@id": personId });
});

test("about graph uses ProfilePage with the same Person entity", async () => {
  const { personId, buildAboutJsonLd } = await import("../src/lib/person.ts");
  const graph = buildAboutJsonLd("en", site)["@graph"];
  const page = graph.find((node) => node["@type"] === "ProfilePage");

  assert.equal(page.url, "https://www.bydziwen.top/en/about/");
  assert.deepEqual(page.mainEntity, { "@id": personId });
});

test("article authors resolve to the shared Person only for Shoa Lin", async () => {
  const { personId, officialSiteUrl, personAuthorJsonLd } = await import("../src/lib/person.ts");

  assert.deepEqual(personAuthorJsonLd("Shoa Lin"), {
    "@type": "Person",
    "@id": personId,
    name: "Shoa Lin",
    url: officialSiteUrl,
    sameAs: ["https://github.com/shoa-lin", "https://x.com/pand_lin"],
  });
  assert.deepEqual(personAuthorJsonLd("Addy Osmani"), {
    "@type": "Person",
    name: "Addy Osmani",
  });
});
