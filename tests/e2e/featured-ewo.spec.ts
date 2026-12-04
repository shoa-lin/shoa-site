import { expect, test } from "@playwright/test";

test("home featured EWO section uses a local recording and links out", async ({ page }) => {
  await page.goto("/");

  const section = page.locator("section.featured-ewo");
  await expect(section).toHaveCount(1);
  await expect(section.locator("h2")).toHaveText("EWO");
  await expect(section.locator(".featured-ewo__cta a")).toHaveAttribute("href", "https://ewo.so/");

  const videos = section.locator("video.featured-ewo__video");
  await expect(videos).toHaveCount(2);

  const video = section.locator(".featured-ewo__media--homepage video");
  await expect(video).toHaveAttribute("poster", "/assets/ewo/homepage-poster.webp");
  await expect(video.locator("source")).toHaveAttribute("src", "/assets/ewo/homepage-motion.mp4");
  // The homepage recording comes first; the constellation clip follows.
  await expect(videos.first()).toHaveAttribute("poster", "/assets/ewo/homepage-poster.webp");

  const constellation = section.locator("video.featured-ewo__video--constellation");
  await expect(constellation).toHaveCount(1);
  await expect(constellation).toHaveAttribute("poster", "/assets/ewo/constellation-poster.webp");
  await expect(constellation.locator("source")).toHaveAttribute("src", "/assets/ewo/constellation-loop.mp4");

  for (const element of [constellation, video]) {
    await expect(element).toHaveAttribute("muted", "");
    await expect(element).toHaveAttribute("loop", "");
    await expect(element).toHaveAttribute("playsinline", "");
  }
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("featured EWO recording stays still when the visitor prefers reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");

  const videos = page.locator("video.featured-ewo__video");
  await expect(videos).toHaveCount(2);
  for (const index of [0, 1]) {
    const video = videos.nth(index);
    await expect(video).toBeVisible();
    await expect.poll(async () => video.evaluate((element) => {
      if (!(element instanceof HTMLVideoElement)) return "not-video";
      return element.paused ? "paused" : "playing";
    })).toBe("paused");
  }
});

for (const width of [320, 390, 760] as const) {
  test(`${width}px featured EWO block stays within the viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");

    const overflow = await page.locator("section.featured-ewo").evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return {
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        viewport: window.innerWidth,
        rootOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });

    expect(overflow.left, `${width}px left`).toBeGreaterThanOrEqual(0);
    expect(overflow.right, `${width}px right`).toBeLessThanOrEqual(overflow.viewport + 1);
    expect(overflow.rootOverflow, `${width}px page overflow`).toBeLessThanOrEqual(1);
  });
}

test("about page mentions EWO and links out without embedding the recording", async ({ page }) => {
  await page.goto("/about");

  const section = page.locator("section.featured-ewo");
  await expect(section).toHaveCount(1);
  await expect(section.locator("h2")).toHaveText("EWO");
  await expect(section.locator(".featured-ewo__cta a")).toHaveAttribute("href", "https://ewo.so/");
  await expect(section.locator("video")).toHaveCount(0);
});
