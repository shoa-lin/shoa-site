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

test("featured EWO media files are present and web-sized", () => {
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
