import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const fileUrl = (path) => new URL(`../${path}`, import.meta.url);

test("homepage and about present EWO with a local recording and an outbound link", () => {
  const home = read("src/components/pages/HomePage.astro");
  const about = read("src/components/pages/AboutPage.astro");
  const component = read("src/components/FeaturedEwo.astro");
  const css = read("src/styles/pages.css");

  assert.match(home, /FeaturedEwo/);
  assert.match(home, /media=\{true\}/);
  assert.match(about, /FeaturedEwo/);
  assert.doesNotMatch(about, /media=\{true\}/);

  assert.match(component, /https:\/\/ewo\.so\//);
  assert.match(component, /rel="noopener noreferrer"/);
  assert.match(component, /\/assets\/ewo\/constellation-loop\.mp4/);
  assert.match(component, /\/assets\/ewo\/constellation-poster\.webp/);
  const markup = component.split("---").pop() ?? "";
  assert.ok(
    markup.indexOf("featured-ewo__media--homepage") < markup.indexOf("featured-ewo__media--constellation")
      && markup.indexOf("featured-ewo__media--homepage") >= 0,
    "homepage clip comes first in the rendered markup",
  );
  assert.match(component, /featuredHandoffLabel/);
  assert.match(component, /\/assets\/ewo\/homepage-motion\.mp4/);
  assert.match(component, /\/assets\/ewo\/homepage-poster\.webp/);
  assert.match(component, /\bmuted\b/);
  assert.match(component, /\bloop\b/);
  assert.match(component, /\bplaysinline\b/);
  assert.match(component, /prefers-reduced-motion/);
  assert.doesNotMatch(component, /<iframe/i);
  assert.doesNotMatch(component, /ewo\.so\/[^"'\s]*\.(mp4|webm|png|jpg|webp)/i);

  assert.match(css, /\.featured-ewo__video/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test("every locale describes the constellation clip and has no trailing greeting punctuation", async () => {
  for (const locale of ["zh", "en", "de", "fr", "ja", "ko", "th", "vi"]) {
    const dictionary = JSON.parse(read(`src/i18n/${locale}.json`));
    assert.ok(dictionary.home.featuredHandoffLabel?.length > 20, `${locale} handoff label`);
    assert.doesNotMatch(dictionary.home.greeting, /[。．.!！?？、，,]$/u, `${locale} greeting punctuation`);
    assert.match(dictionary.home.greeting, /Shoa Lin/);
  }
});

test("featured EWO media files are present and web-sized", () => {
  const constellationPath = fileUrl("public/assets/ewo/constellation-loop.mp4");
  const constellationPoster = fileUrl("public/assets/ewo/constellation-poster.webp");
  assert.equal(existsSync(constellationPath), true, "constellation video exists");
  assert.equal(existsSync(constellationPoster), true, "constellation poster exists");
  const constellationBytes = statSync(constellationPath).size;
  assert.ok(constellationBytes > 200_000, `constellation video unexpectedly small: ${constellationBytes}`);
  assert.ok(constellationBytes < 4_000_000, `constellation video too large: ${constellationBytes}`);
  const constellationPosterBytes = statSync(constellationPoster).size;
  assert.ok(constellationPosterBytes > 8_000 && constellationPosterBytes < 200_000, `constellation poster size: ${constellationPosterBytes}`);

  const videoPath = fileUrl("public/assets/ewo/homepage-motion.mp4");
  const posterPath = fileUrl("public/assets/ewo/homepage-poster.webp");

  assert.equal(existsSync(videoPath), true, "video exists");
  assert.equal(existsSync(posterPath), true, "poster exists");

  const videoBytes = statSync(videoPath).size;
  const posterBytes = statSync(posterPath).size;
  assert.ok(videoBytes > 200_000, `video unexpectedly small: ${videoBytes}`);
  assert.ok(videoBytes < 2_000_000, `video too large for the homepage: ${videoBytes}`);
  assert.ok(posterBytes > 8_000, `poster unexpectedly small: ${posterBytes}`);
  assert.ok(posterBytes < 200_000, `poster too large: ${posterBytes}`);
});
