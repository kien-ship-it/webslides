import type { DeckManifest, SlideManifestEntry } from "../types";

export function slideHtmlTemplate(deck: DeckManifest, slide: SlideManifestEntry): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${deck.dimensions.width}, height=${deck.dimensions.height}, initial-scale=1" />
    <title>${escapeHtml(slide.title)}</title>
    <link rel="stylesheet" href="./style.css" />
  </head>
  <body>
    <main class="slide" data-slide-layer="root">
      <section class="hero" data-slide-layer="hero">
        <p class="eyebrow" data-align-key="eyebrow">HTML Slide</p>
        <h1 data-slide-layer="title" data-align-key="title-left">${escapeHtml(slide.title)}</h1>
        <p class="lede" data-slide-layer="body">
          Build this slide with any browser technology. Keep important elements annotated
          with data attributes when you want richer agent inspection.
        </p>
      </section>
      <aside class="media-card" data-slide-layer="media" data-align-key="media-right">
        <div class="orb" aria-hidden="true"></div>
        <p>Freeform HTML, SVG, canvas, video, and WebGL-ready content.</p>
      </aside>
    </main>
    <script src="./slide.js"></script>
  </body>
</html>
`;
}

export function slideCssTemplate(deck: DeckManifest): string {
  return `:root {
  --slide-width: ${deck.dimensions.width}px;
  --slide-height: ${deck.dimensions.height}px;
  --ink: #212121;
  --primary: #17171c;
  --deep-green: #003c33;
  --soft-stone: #eeece7;
  --hairline: #d9d9dd;
}

* {
  box-sizing: border-box;
}

html,
body {
  width: var(--slide-width);
  height: var(--slide-height);
  margin: 0;
  overflow: hidden;
  background: #ffffff;
  color: var(--ink);
  font-family: "Unica77 Cohere Web", Inter, Arial, ui-sans-serif, system-ui;
}

.slide {
  position: relative;
  width: var(--slide-width);
  height: var(--slide-height);
  padding: 88px;
  display: grid;
  grid-template-columns: 1fr 560px;
  gap: 72px;
}

.hero {
  align-self: center;
}

.eyebrow {
  margin: 0 0 24px;
  font-family: CohereMono, Arial, ui-sans-serif, system-ui;
  font-size: 18px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

h1 {
  max-width: 960px;
  margin: 0;
  font-family: CohereText, "Space Grotesk", Inter, ui-sans-serif, system-ui;
  font-size: 104px;
  font-weight: 400;
  letter-spacing: -2px;
  line-height: 0.96;
}

.lede {
  max-width: 720px;
  margin: 40px 0 0;
  font-size: 28px;
  line-height: 1.35;
  color: #616161;
}

.media-card {
  align-self: stretch;
  border-radius: 22px;
  background: var(--deep-green);
  color: #ffffff;
  padding: 40px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  overflow: hidden;
}

.media-card p {
  position: relative;
  margin: 0;
  font-size: 26px;
  line-height: 1.25;
}

.orb {
  position: absolute;
  width: 420px;
  height: 420px;
  right: 120px;
  top: 180px;
  border-radius: 999px;
  background: radial-gradient(circle at 30% 30%, #ffad9b, #1863dc 42%, #071829 70%);
  opacity: 0.9;
}
`;
}

export function slideJsTemplate(): string {
  return `window.__slideReady = true;
window.dispatchEvent(new CustomEvent("slide:ready"));
`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
