import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadContentEntries, locales } from "../scripts/lib/content-files.mjs";
import { structureSignature } from "../scripts/lib/translate-markdown.mjs";

const entries = loadContentEntries(fileURLToPath(new URL("../src/content", import.meta.url)));
const expectedLocales = ["zh", "en", "ja", "ko", "th", "fr", "de", "vi"];
const multilingualApprovedGroups = [
  "blog:fable-5-1-prompt-harness-evolution",
  "blog:getting-started-with-loops",
  "blog:loop-engineering",
  "blog:state-of-ai-agent-memory-2026",
  "blog:dynamic-workflows-in-claude-code",
  "blog:harness-engineering",
  "blog:lessons-from-building-claude-code-skills",
  "blog:prompt-caching-best-practices",
  "blog:pi-minimal-agent",
  "blog:ai-agent-patterns",
  "blog:ai-agent-engineering-patterns",
  "blog:ai-agent-retry-state",
  "blog:context-engineering-karpathy-cherny",
  "blog:github-events-to-feishu",
  "blog:jev-system-one-decision-layer",
  "blog:how-we-made-claude-ai-faster",
  "blog:agent-permission-context",
  "blog:gpt-6-astra-codex-harness",
  "blog:rsi-verification",
  "favorites:fix-your-life-in-one-day",
];
// Published in Chinese first; other locales are added after the author reviews the zh version.
const chineseOnlyApprovedGroups = ["blog:agent-memory-multitenancy", "blog:how-claude-code-team-thinks-about-verification"];
const expectedStructure = {
  "blog:fable-5-1-prompt-harness-evolution": { headings: 19, images: 0, codeFences: 6, tables: 1, links: 6 },
  "blog:getting-started-with-loops": { headings: 8, images: 4, codeFences: 8, tables: 1, links: 9 },
  "blog:loop-engineering": { headings: 9, images: 0, codeFences: 0, tables: 1, links: 19 },
  "blog:state-of-ai-agent-memory-2026": { headings: 23, images: 3, codeFences: 0, tables: 3, links: 22 },
  "blog:dynamic-workflows-in-claude-code": { headings: 29, images: 9, codeFences: 0, tables: 0, links: 15 },
  "blog:harness-engineering": { headings: 14, images: 6, codeFences: 0, tables: 1, links: 12 },
  "blog:lessons-from-building-claude-code-skills": { headings: 26, images: 11, codeFences: 0, tables: 0, links: 7 },
  "blog:prompt-caching-best-practices": { headings: 19, images: 2, codeFences: 0, tables: 0, links: 0 },
  "blog:pi-minimal-agent": { headings: 10, images: 2, codeFences: 0, tables: 0, links: 0 },
  "blog:ai-agent-patterns": { headings: 25, images: 0, codeFences: 12, tables: 5, links: 0 },
  "blog:ai-agent-engineering-patterns": { headings: 21, images: 0, codeFences: 24, tables: 2, links: 4 },
  "blog:ai-agent-retry-state": { headings: 14, images: 2, codeFences: 6, tables: 0, links: 4 },
  "blog:context-engineering-karpathy-cherny": { headings: 8, images: 8, codeFences: 0, tables: 0, links: 1 },
  "blog:github-events-to-feishu": { headings: 5, images: 1, codeFences: 6, tables: 0, links: 0 },
  "blog:jev-system-one-decision-layer": { headings: 15, images: 0, codeFences: 2, tables: 1, links: 0 },
  "blog:how-we-made-claude-ai-faster": { headings: 9, images: 5, codeFences: 0, tables: 0, links: 10 },
  "blog:agent-permission-context": { headings: 8, images: 5, codeFences: 0, tables: 0, links: 0 },
  "blog:gpt-6-astra-codex-harness": { headings: 10, images: 0, codeFences: 6, tables: 1, links: 12 },
  "blog:rsi-verification": { headings: 5, images: 2, codeFences: 0, tables: 0, links: 9 },
  "blog:agent-memory-multitenancy": { headings: 6, images: 2, codeFences: 0, tables: 0, links: 0 },
  "blog:how-claude-code-team-thinks-about-verification": { headings: 15, images: 3, codeFences: 0, tables: 0, links: 16 },
  "favorites:fix-your-life-in-one-day": { headings: 0, images: 0, codeFences: 0, tables: 0, links: 0 },
};
const loopsImages = [
  { headingIndex: -1, target: "https://cdn.prod.website-files.com/68a44d4040f98a4adf2207b6/6903d229e73ca2d0d73d78f7_682ac293884c9d4ee4ebe2355a2f6c4ecfdd9c1b-1000x1000.svg" },
  { headingIndex: 1, target: "https://cdn.prod.website-files.com/68a44d4040f98a4adf2207b6/6a43eb603762e725a739d98c_8ace2295.png" },
  { headingIndex: 2, target: "https://cdn.prod.website-files.com/68a44d4040f98a4adf2207b6/6a43eb603762e725a739d98f_c6fa9ae5.png" },
  { headingIndex: 4, target: "https://cdn.prod.website-files.com/68a44d4040f98a4adf2207b6/6a43eb603762e725a739d989_eb9e496a.png" },
];

function groupKey(entry) {
  return `${entry.collection}:${entry.data.translationKey}`;
}

function publicationStatus(entry) {
  return entry.collection === "blog" ? entry.data.translationStatus : entry.data.publicationStatus;
}

const chineseOnlyKeys = new Set(chineseOnlyApprovedGroups);
const allPublishedEntries = entries.filter((entry) => publicationStatus(entry) !== "draft");
const publishedEntries = allPublishedEntries.filter((entry) => !chineseOnlyKeys.has(groupKey(entry)));

function structureCounts(signature) {
  return {
    headings: signature.headings.length,
    images: signature.images.length,
    codeFences: signature.codeLanguages.length,
    tables: signature.tableCount,
    links: signature.externalLinks.length,
  };
}

function paritySignature(signature) {
  return {
    ...signature,
    images: signature.images.map(({ headingIndex }) => ({ headingIndex })),
  };
}

test("content root contains twenty approved groups with eight reviewed locales", () => {
  const groups = Map.groupBy(publishedEntries, groupKey);

  assert.equal(multilingualApprovedGroups.length, 20);
  assert.deepEqual(locales, expectedLocales);
  assert.equal(publishedEntries.length, multilingualApprovedGroups.length * expectedLocales.length);
  assert.deepEqual([...groups.keys()].sort(), [...multilingualApprovedGroups].sort());

  for (const key of multilingualApprovedGroups) {
    const group = groups.get(key);
    assert.ok(group, `${key}: missing group`);
    assert.equal(group.length, expectedLocales.length, `${key}: expected eight files`);
    assert.deepEqual(
      group.map((entry) => entry.data.locale).sort(),
      [...expectedLocales].sort(),
      `${key}: locale set`,
    );
    assert.ok(group.every((entry) => entry.pathLocale === entry.data.locale), `${key}: path locale mismatch`);
    assert.ok(group.every((entry) => publicationStatus(entry) === "reviewed"), `${key}: all locales must be reviewed`);
  }

});

test("approved locale groups preserve canonical metadata and full markdown structure", () => {
  const groups = Map.groupBy(publishedEntries, groupKey);

  for (const key of multilingualApprovedGroups) {
    const group = groups.get(key);
    const sourceLocales = new Set(group.map((entry) => entry.data.sourceLocale));
    const sourceUrls = new Set(group.map((entry) => entry.data.sourceUrl));
    assert.equal(sourceLocales.size, 1, `${key}: source locale consistency`);
    const [sourceLocale] = sourceLocales;
    assert.equal(sourceUrls.size, 1, `${key}: source URL parity`);
    assert.match([...sourceUrls][0], /^https:\/\//, `${key}: public source URL`);

    const source = group.find((entry) => entry.data.locale === sourceLocale);
    const chinese = group.find((entry) => entry.data.locale === "zh");
    assert.ok(source, `${key}: missing source entry`);
    assert.ok(chinese, `${key}: missing Chinese entry`);

    const sourceSignature = structureSignature(source.body);
    assert.deepEqual(structureCounts(sourceSignature), expectedStructure[key], `${key}: approved structure counts`);
    assert.equal(structureSignature(chinese.body).headings.includes(1), false, `${key}: Chinese body must not contain h1`);

    for (const entry of group) {
      assert.equal(groupKey(entry), key, `${entry.relativePath}: translation key`);
      assert.deepEqual(
        paritySignature(structureSignature(entry.body)),
        paritySignature(sourceSignature),
        `${entry.relativePath}: structure parity`,
      );
    }
  }
});

test("the Retry article is a reviewed Chinese original with two local illustrations", () => {
  const article = entries.find((entry) => (
    groupKey(entry) === "blog:ai-agent-retry-state" && entry.data.locale === "zh"
  ));

  assert.ok(article);
  assert.equal(article.data.locale, "zh");
  assert.equal(article.data.sourceLocale, "zh");
  assert.equal(article.data.sourceAuthor, "Shoa Lin");
  assert.equal(article.data.contentType, "original");
  assert.equal(article.data.translationStatus, "reviewed");
  assert.equal(article.data.category, "architecture");
  assert.equal(article.data.sourceUrl, "https://www.bydziwen.top/blog/ai-agent-retry-state/");

  const signature = structureSignature(article.body);
  assert.equal(signature.headings.includes(1), false);
  assert.deepEqual(
    signature.images.map((image) => image.target),
    [
      "/assets/blog/ai-agent-retry-state/retry-becomes-fork.webp",
      "/assets/blog/ai-agent-retry-state/text-vs-world-state.webp",
    ],
  );
});

test("the Loops guide keeps its approved metadata, loop markers, and image placement", () => {
  const loops = entries.find((entry) => (
    groupKey(entry) === "blog:getting-started-with-loops" && entry.data.locale === "zh"
  ));

  assert.ok(loops);
  assert.equal(loops.data.title, "Claude Code Loops 入门：从手动回合到主动循环");
  assert.equal(loops.data.category, "development");
  assert.equal(loops.data.sourceUrl, "https://claude.com/blog/getting-started-with-loops");
  assert.deepEqual(structureSignature(loops.body).images, loopsImages);
  for (const marker of ["Turn-based loop", "Goal-based loop", "Time-based loop", "Proactive loop"]) {
    assert.match(loops.body, new RegExp(marker));
  }
  assert.match(loops.body, /### Turn-based loop[\s\S]*6a43eb603762e725a739d98c_8ace2295\.png/);
  assert.match(loops.body, /### Goal-based loop[\s\S]*6a43eb603762e725a739d98f_c6fa9ae5\.png/);
  assert.match(loops.body, /### Proactive loop[\s\S]*6a43eb603762e725a739d989_eb9e496a\.png/);
});

test("the approved Favorite remains a concise public editorial summary", () => {
  const favorite = entries.find((entry) => groupKey(entry) === "favorites:fix-your-life-in-one-day" && entry.data.locale === "zh");

  assert.ok(favorite);
  assert.equal(favorite.data.visibility, "public");
  assert.equal(favorite.data.publicationStatus, "reviewed");
  assert.ok(favorite.body.length < 1200);
});

test("Chinese-only approved groups publish exactly one reviewed zh edition", () => {
  for (const key of chineseOnlyApprovedGroups) {
    const group = allPublishedEntries.filter((entry) => groupKey(entry) === key);
    assert.equal(group.length, 1, `${key}: expected only the zh file`);
    assert.equal(group[0].data.locale, "zh", `${key}: locale`);
    assert.equal(group[0].pathLocale, "zh", `${key}: path locale`);
    assert.equal(publicationStatus(group[0]), "reviewed", `${key}: status`);
  }
});

test("the Claude Code verification article is a reviewed Chinese translation with original images and credit", () => {
  const key = "blog:how-claude-code-team-thinks-about-verification";
  const article = entries.find((entry) => groupKey(entry) === key && entry.data.locale === "zh");

  assert.ok(article);
  assert.equal(article.data.title, "Claude Code 团队如何看待验证");
  assert.equal(article.data.category, "evaluation");
  assert.equal(article.data.sourceLocale, "en");
  assert.equal(article.data.sourceAuthor, "Addy Osmani");
  assert.equal(article.data.sourceUrl, "https://x.com/addyosmani/status/2122590683055993308");
  assert.equal(article.data.contentType, "translation");
  assert.equal(article.data.translationStatus, "reviewed");
  assert.equal(article.data.publishedAt, "2026-11-17");
  assert.equal(article.data.updatedAt, "2026-11-17");
  assert.notEqual(article.data.sourceAuthor, "Shoa Lin");

  const signature = structureSignature(article.body);
  assert.equal(signature.headings.includes(1), false);
  assert.deepEqual(structureCounts(signature), expectedStructure[key]);
  assert.deepEqual(
    signature.images.map((image) => image.target),
    [
      "/assets/blog/how-claude-code-team-thinks-about-verification/cover.jpg",
      "/assets/blog/how-claude-code-team-thinks-about-verification/e2e-vs-unit.jpg",
      "/assets/blog/how-claude-code-team-thinks-about-verification/pangram.png",
    ],
  );
  assert.equal(signature.images[1].headingIndex, 1);
  assert.equal(signature.images[2].headingIndex, 14);
  assert.match(article.body, /译自 Addy Osmani/);
  assert.match(article.body, /How the Claude Code team thinks about verification/);
  assert.match(article.body, /~90%|约 90%/);
  assert.match(article.body, /最多提高 10 分/);
  assert.match(
    article.body,
    /### 端到端测试[\s\S]*e2e-vs-unit\.jpg[\s\S]*虽然单元测试更快/,
  );
  assert.match(
    article.body,
    /## 好的测试，带来好的结果[\s\S]*pangram\.png/,
  );
  for (const url of [
    "https://code.claude.com/docs/en/hooks",
    "https://claude.com/resources/articles/ai-code-migration",
    "https://chromedevtools.github.io/devtools-protocol/",
    "https://code.claude.com/docs/en/code-review-pull-requests",
    "https://code.claude.com/docs/en/code-review-customize",
    "https://claude.dev/blog/solving-code-review-at-anthropic/",
    "https://code.claude.com/docs/en/goal",
    "https://fast-check.dev/",
    "https://hypothesis.readthedocs.io/en/latest/",
    "https://claude.com/blog/building-verification-loops-in-claude-code-with-skills",
    "https://claude.com/blog/claude-managed-agents",
    "https://proptest-rs.github.io/proptest/",
  ]) {
    assert.equal(signature.externalLinks.includes(url), true, url);
  }
});
