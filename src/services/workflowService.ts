import { access, mkdir } from "node:fs/promises";
import path from "node:path";
import type { DeckManifest, SlideManifestEntry } from "../types";
import { artifactsDir, exportsDir, safeId } from "./paths";
import { readDeckManifest, resolveSlidePath } from "./deckService";
import { routeForSlide } from "./runtimeServer";
import { WebslidesError } from "./contracts";

export type SlideFiles = {
  deckId: string;
  slideId: string;
  folderPath: string;
  htmlPath: string;
  cssPath?: string;
  scriptPath?: string;
  assetsPath: string;
};

export type SlideStatus = {
  deckId: string;
  slideId: string;
  title: string;
  route: string;
  runtimeRoute: string;
  files: SlideFiles;
  latestScreenshotPath?: string;
  hasRequiredFiles: boolean;
  warnings: string[];
};

export type DeckValidation = {
  deckId: string;
  valid: boolean;
  slideCount: number;
  slides: SlideStatus[];
  warnings: string[];
};

export type ExportVerification = {
  deckId: string;
  kind: "images" | "videos";
  valid: boolean;
  artifacts: Array<{
    slideId: string;
    expectedPath: string;
    exists: boolean;
  }>;
};

export async function getSlideFiles(deckId: string, slideId: string, rootDir?: string): Promise<SlideFiles> {
  const deck = await readDeckManifest(deckId, rootDir);
  const slide = findSlide(deck, slideId);
  const folderPath = await resolveSlidePath(deck.id, slide.id, rootDir);
  const htmlPath = path.join(folderPath, "index.html");
  const cssPath = await optionalPath(path.join(folderPath, "style.css"));
  const scriptPath = await optionalPath(path.join(folderPath, "slide.js"));
  const assetsPath = path.join(folderPath, "assets");

  return {
    deckId: deck.id,
    slideId: slide.id,
    folderPath,
    htmlPath,
    cssPath,
    scriptPath,
    assetsPath,
  };
}

export async function getSlideStatus(deckId: string, slideId: string, rootDir?: string): Promise<SlideStatus> {
  const deck = await readDeckManifest(deckId, rootDir);
  const slide = findSlide(deck, slideId);
  const files = await getSlideFiles(deck.id, slide.id, rootDir);
  const warnings: string[] = [];
  const hasHtml = await exists(files.htmlPath);
  const hasCss = files.cssPath ? await exists(files.cssPath) : false;
  const hasScript = files.scriptPath ? await exists(files.scriptPath) : false;

  if (!hasHtml) {
    warnings.push(`Missing editable HTML file: ${files.htmlPath}`);
  }
  if (!hasCss) {
    warnings.push("Missing optional style.css file; slide may rely entirely on inline styles.");
  }
  if (!hasScript) {
    warnings.push("Missing optional slide.js file; custom readiness may be unavailable.");
  }

  const latestScreenshotPath = await optionalPath(path.join(artifactsDir(deck.id, rootDir), "screenshots", `${slide.id}.png`));

  return {
    deckId: deck.id,
    slideId: slide.id,
    title: slide.title,
    route: slide.route,
    runtimeRoute: await routeForSlide(deck.id, slide.id, rootDir),
    files,
    latestScreenshotPath,
    hasRequiredFiles: hasHtml,
    warnings,
  };
}

export async function validateDeck(deckId: string, rootDir?: string): Promise<DeckValidation> {
  const deck = await readDeckManifest(deckId, rootDir);
  const slides = await Promise.all(deck.slides.map((slide) => getSlideStatus(deck.id, slide.id, rootDir)));
  const warnings = slides.flatMap((slide) => slide.warnings.map((warning) => `${slide.slideId}: ${warning}`));

  return {
    deckId: deck.id,
    valid: slides.every((slide) => slide.hasRequiredFiles),
    slideCount: deck.slides.length,
    slides,
    warnings,
  };
}

export async function verifyExportArtifacts(
  deckId: string,
  kind: "images" | "videos" = "images",
  rootDir?: string,
): Promise<ExportVerification> {
  const deck = await readDeckManifest(deckId, rootDir);
  const outputDir = path.join(exportsDir(deck.id, rootDir), kind);
  const targets = kind === "images" ? deck.slides : deck.slides.filter((slide) => slide.hasVideo);
  const artifacts = await Promise.all(
    targets.map(async (slide, index) => {
      const expectedPath =
        kind === "images"
          ? path.join(outputDir, `${String(index + 1).padStart(2, "0")}-${slide.id}.png`)
          : path.join(outputDir, `${slide.id}.webm`);
      return {
        slideId: slide.id,
        expectedPath,
        exists: await exists(expectedPath),
      };
    }),
  );

  return {
    deckId: deck.id,
    kind,
    valid: artifacts.every((artifact) => artifact.exists),
    artifacts,
  };
}

export async function ensureSlideAssetsDir(deckId: string, slideId: string, rootDir?: string): Promise<string> {
  const files = await getSlideFiles(deckId, slideId, rootDir);
  await mkdir(files.assetsPath, { recursive: true });
  return files.assetsPath;
}

async function optionalPath(candidate: string): Promise<string | undefined> {
  return (await exists(candidate)) ? candidate : undefined;
}

async function exists(candidate: string): Promise<boolean> {
  try {
    await access(candidate);
    return true;
  } catch {
    return false;
  }
}

function findSlide(deck: DeckManifest, slideId: string): SlideManifestEntry {
  const id = safeId(slideId);
  const slide = deck.slides.find((candidate) => candidate.id === id);
  if (!slide) {
    throw new WebslidesError("SLIDE_NOT_FOUND", `Slide '${slideId}' not found in deck '${deck.id}'.`, {
      deckId: deck.id,
      slideId,
    });
  }
  return slide;
}
