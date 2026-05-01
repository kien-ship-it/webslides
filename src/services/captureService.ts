import { mkdir, rename } from "node:fs/promises";
import path from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import type {
  CaptureResult,
  ElementInspection,
  ImageExportResult,
  InspectCategory,
  InspectRequest,
  InspectResult,
  VideoExportResult,
} from "../types";
import { artifactsDir, exportsDir, safeId } from "./paths";
import { readDeckManifest } from "./deckService";
import { distancesToEdges, findAlignmentWarnings, findOverflowWarnings, round } from "./geometry";
import { startRuntimeServer } from "./runtimeServer";

export async function captureScreenshot(options: {
  deckId: string;
  slideId: string;
  rootDir?: string;
  thumbnail?: boolean;
}): Promise<CaptureResult> {
  const server = await startRuntimeServer({ deckId: options.deckId, rootDir: options.rootDir });
  const browser = await chromium.launch();
  try {
    const slide = server.deck.slides.find((candidate) => candidate.id === safeId(options.slideId));
    if (!slide) {
      throw new Error(`Slide '${options.slideId}' not found.`);
    }
    const outputDir = path.join(artifactsDir(server.deck.id, options.rootDir), "screenshots");
    await mkdir(outputDir, { recursive: true });
    const screenshotPath = path.join(outputDir, `${slide.id}.png`);
    const page = await newSlidePage(
      browser,
      server.deck.dimensions.width,
      server.deck.dimensions.height,
      server.deck.export.deviceScaleFactor,
    );
    await loadSlide(page, `${server.baseUrl}${slide.route}`);
    await page.screenshot({ path: screenshotPath, fullPage: false, omitBackground: server.deck.export.transparentBackground });

    let thumbnailPath: string | undefined;
    if (options.thumbnail) {
      thumbnailPath = path.join(outputDir, `${slide.id}-thumb.png`);
      await createThumbnail(browser, screenshotPath, thumbnailPath);
    }

    return {
      deckId: server.deck.id,
      slideId: slide.id,
      screenshotPath,
      thumbnailPath,
    };
  } finally {
    await browser.close();
    await server.close();
  }
}

export async function inspectSlide(options: {
  deckId: string;
  slideId: string;
  request: InspectRequest;
  rootDir?: string;
}): Promise<InspectResult> {
  const categories = new Set<InspectCategory>(options.request.categories);
  const server = await startRuntimeServer({ deckId: options.deckId, rootDir: options.rootDir });
  const browser = await chromium.launch();
  try {
    const slide = server.deck.slides.find((candidate) => candidate.id === safeId(options.slideId));
    if (!slide) {
      throw new Error(`Slide '${options.slideId}' not found.`);
    }

    const page = await newSlidePage(
      browser,
      server.deck.dimensions.width,
      server.deck.dimensions.height,
      server.deck.export.deviceScaleFactor,
    );
    await loadSlide(page, `${server.baseUrl}${slide.route}`);

    const result: InspectResult = {
      deckId: server.deck.id,
      slideId: slide.id,
      dimensions: server.deck.dimensions,
    };

    if (categories.has("screenshot") || categories.has("thumbnail")) {
      const capture = await capturePageArtifacts(
        page,
        server.deck.id,
        slide.id,
        options.rootDir,
        categories.has("thumbnail"),
        server.deck.export.transparentBackground,
      );
      result.screenshotPath = capture.screenshotPath;
      result.thumbnailPath = capture.thumbnailPath;
    }

    const needsElements = ["bounds", "distances", "alignment", "overflow", "styles", "dom"].some((category) =>
      categories.has(category as InspectCategory),
    );

    if (needsElements) {
      const elements = await inspectElements(page, options.request, {
        includeStyles: categories.has("styles"),
        includeDom: categories.has("dom"),
      });

      result.elements = elements.map((element) => ({
        ...element,
        distancesToEdges: categories.has("distances")
          ? distancesToEdges(element.bounds, server.deck.dimensions)
          : undefined,
      }));

      if (categories.has("alignment")) {
        result.alignmentWarnings = findAlignmentWarnings(result.elements);
      }

      if (categories.has("overflow")) {
        result.overflowWarnings = findOverflowWarnings(result.elements, server.deck.dimensions);
      }
    }

    return result;
  } finally {
    await browser.close();
    await server.close();
  }
}

export async function exportDeckImages(options: { deckId: string; rootDir?: string }): Promise<ImageExportResult> {
  const deck = await readDeckManifest(options.deckId, options.rootDir);
  const outputDir = path.join(exportsDir(deck.id, options.rootDir), "images");
  await mkdir(outputDir, { recursive: true });

  const images = [];
  for (const slide of deck.slides) {
    const capture = await captureScreenshot({ deckId: deck.id, slideId: slide.id, rootDir: options.rootDir });
    const exportPath = path.join(outputDir, `${String(images.length + 1).padStart(2, "0")}-${slide.id}.png`);
    await rename(capture.screenshotPath, exportPath);
    images.push({ slideId: slide.id, path: exportPath });
  }

  return {
    deckId: deck.id,
    outputDir,
    images,
  };
}

export async function exportSlideVideos(options: {
  deckId: string;
  slideId?: string;
  rootDir?: string;
  durationMs?: number;
}): Promise<VideoExportResult> {
  const server = await startRuntimeServer({ deckId: options.deckId, rootDir: options.rootDir });
  const videos: VideoExportResult["videos"] = [];
  const targets = options.slideId
    ? server.deck.slides.filter((slide) => slide.id === safeId(options.slideId ?? ""))
    : server.deck.slides.filter((slide) => slide.hasVideo);

  if (options.slideId && targets.length === 0) {
    throw new Error(`Slide '${options.slideId}' not found.`);
  }

  const outputDir = path.join(exportsDir(server.deck.id, options.rootDir), "videos");
  await mkdir(outputDir, { recursive: true });
  const browser = await chromium.launch();

  try {
    for (const slide of targets) {
      const context = await browser.newContext({
        viewport: server.deck.dimensions,
        recordVideo: {
          dir: outputDir,
          size: server.deck.dimensions,
        },
      });
      const page = await context.newPage();
      await loadSlide(page, `${server.baseUrl}${slide.route}`);
      await page.waitForTimeout(options.durationMs ?? server.deck.export.videoDurationMs);
      const video = page.video();
      await context.close();

      const rawPath = await video?.path();
      if (!rawPath) {
        videos.push({
          slideId: slide.id,
          status: "unsupported",
          message: "Playwright did not produce a browser-native WebM recording.",
        });
        continue;
      }

      const exportPath = path.join(outputDir, `${slide.id}.webm`);
      await rename(rawPath, exportPath);
      videos.push({ slideId: slide.id, status: "exported", path: exportPath });
    }

    return { deckId: server.deck.id, videos };
  } finally {
    await browser.close();
    await server.close();
  }
}

async function newSlidePage(browser: Browser, width: number, height: number, deviceScaleFactor: number): Promise<Page> {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor,
  });
  return context.newPage();
}

async function loadSlide(page: Page, url: string): Promise<void> {
  await page.goto(url, { waitUntil: "load" });
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await page.evaluate(async () => {
    if ((window as typeof window & { __slideReady?: boolean }).__slideReady === true) {
      return;
    }
    await new Promise<void>((resolve) => {
      const timeout = window.setTimeout(resolve, 2000);
      window.addEventListener(
        "slide:ready",
        () => {
          window.clearTimeout(timeout);
          resolve();
        },
        { once: true },
      );
    });
  });
}

async function capturePageArtifacts(
  page: Page,
  deckId: string,
  slideId: string,
  rootDir: string | undefined,
  thumbnail: boolean,
  omitBackground: boolean,
): Promise<CaptureResult> {
  const outputDir = path.join(artifactsDir(deckId, rootDir), "screenshots");
  await mkdir(outputDir, { recursive: true });
  const screenshotPath = path.join(outputDir, `${slideId}.png`);
  await page.screenshot({ path: screenshotPath, fullPage: false, omitBackground });

  let thumbnailPath: string | undefined;
  if (thumbnail) {
    thumbnailPath = path.join(outputDir, `${slideId}-thumb.png`);
    const browser = page.context().browser();
    if (browser) {
      await createThumbnail(browser, screenshotPath, thumbnailPath);
    }
  }

  return { deckId, slideId, screenshotPath, thumbnailPath };
}

async function createThumbnail(browser: Browser, imagePath: string, thumbnailPath: string): Promise<void> {
  const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
  await page.setContent(`
    <!doctype html>
    <style>
      body { margin: 0; width: 320px; height: 180px; overflow: hidden; background: white; }
      img { width: 320px; height: 180px; object-fit: cover; display: block; }
    </style>
    <img src="file://${imagePath}" alt="" />
  `);
  await page.screenshot({ path: thumbnailPath, fullPage: false });
  await page.close();
}

async function inspectElements(
  page: Page,
  request: InspectRequest,
  options: { includeStyles: boolean; includeDom: boolean },
): Promise<ElementInspection[]> {
  return page.evaluate(
    ({ request, options }) => {
      const selector =
        request.selector ??
        "[data-slide-layer], [data-align-key], h1, h2, h3, p, img, svg, canvas, video, button";
      const candidates = Array.from(document.querySelectorAll<HTMLElement>(selector));
      const filtered = candidates.filter((element) => {
        const rect = element.getBoundingClientRect();
        const visible = rect.width > 0 && rect.height > 0;
        if (!request.includeHidden && !visible) {
          return false;
        }
        if (request.text && !element.textContent?.toLowerCase().includes(request.text.toLowerCase())) {
          return false;
        }
        return true;
      });

      return filtered.map((element, index) => {
        const rect = element.getBoundingClientRect();
        const computed = window.getComputedStyle(element);
        const bounds = {
          x: roundInBrowser(rect.x),
          y: roundInBrowser(rect.y),
          width: roundInBrowser(rect.width),
          height: roundInBrowser(rect.height),
          top: roundInBrowser(rect.top),
          right: roundInBrowser(rect.right),
          bottom: roundInBrowser(rect.bottom),
          left: roundInBrowser(rect.left),
        };
        const id = element.id || element.dataset.slideLayer || element.dataset.alignKey || `${element.tagName.toLowerCase()}-${index}`;

        return {
          id,
          tagName: element.tagName.toLowerCase(),
          selector: describeElement(element),
          text: element.textContent?.trim().replace(/\s+/g, " ").slice(0, 160),
          role: element.getAttribute("role") ?? undefined,
          slideLayer: element.dataset.slideLayer,
          alignKey: element.dataset.alignKey,
          bounds,
          styles: options.includeStyles
            ? {
                display: computed.display,
                position: computed.position,
                color: computed.color,
                backgroundColor: computed.backgroundColor,
                fontFamily: computed.fontFamily,
                fontSize: computed.fontSize,
                lineHeight: computed.lineHeight,
                zIndex: computed.zIndex,
                margin: computed.margin,
                padding: computed.padding,
              }
            : undefined,
          domSnippet: options.includeDom ? element.outerHTML.slice(0, 1200) : undefined,
        };
      });

      function roundInBrowser(value: number): number {
        return Math.round(value * 100) / 100;
      }

      function describeElement(element: HTMLElement): string {
        if (element.id) {
          return `#${element.id}`;
        }
        if (element.dataset.slideLayer) {
          return `[data-slide-layer="${element.dataset.slideLayer}"]`;
        }
        if (element.dataset.alignKey) {
          return `[data-align-key="${element.dataset.alignKey}"]`;
        }
        return element.tagName.toLowerCase();
      }
    },
    { request, options },
  ).then((elements) =>
    elements.map((element) => ({
      ...element,
      bounds: {
        ...element.bounds,
        x: round(element.bounds.x),
        y: round(element.bounds.y),
      },
    })),
  );
}
