import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { portfolioProjects } from "./site-content";

// These posters used tiled AVIF originals that could load but paint blank.
// Keep the compatible files as the actual sources, not just error fallbacks.
const compatiblePosterSlugs = [
  "nei-til-atomvapen",
  "foreningen-norden-nettsideinnhold",
  "kommer-hjem-musikkvideo",
  "nei-til-atomvapen-arbeiderdagen",
  "en-midnatts-vuggesang",
  "ville-gleder-villmarksforedrag",
  "liten-bedrift",
] as const;

for (const slug of compatiblePosterSlugs) {
  test(`${slug} uses a real WebP poster for its portfolio card`, () => {
    const src = portfolioProjects.find((entry) => entry.slug === slug)?.image;
    assert.ok(src);
    assert.match(src, /^\/assets\/portfolio\/.*\.webp$/);

    const imageUrl = new URL(`../../public${src}`, import.meta.url);
    const image = readFileSync(imageUrl);
    assert.equal(image.toString("ascii", 0, 4), "RIFF");
    assert.equal(image.toString("ascii", 8, 12), "WEBP");
  });
}
