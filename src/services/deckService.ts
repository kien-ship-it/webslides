import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import type { DeckManifest, DeckSummary, SlideManifestEntry } from "../types";
import { DEFAULT_DIMENSIONS, deckDir, decksDir, manifestPath, safeId, slideDir } from "./paths";
import { slideCssTemplate, slideHtmlTemplate, slideJsTemplate } from "./templates";

const dimensionsSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

const slideSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  route: z.string().min(1),
  folder: z.string().min(1),
  notes: z.string().optional(),
  hasVideo: z.boolean().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const deckManifestSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().min(1),
  title: z.string().min(1),
  dimensions: dimensionsSchema,
  slides: z.array(slideSchema),
  export: z.object({
    imageFormat: z.literal("png"),
    deviceScaleFactor: z.number().positive(),
    transparentBackground: z.boolean(),
    videoDurationMs: z.number().int().positive(),
  }),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CreateDeckOptions = {
  id: string;
  title?: string;
  width?: number;
  height?: number;
  rootDir?: string;
};

export type CreateSlideOptions = {
  deckId: string;
  id: string;
  title?: string;
  hasVideo?: boolean;
  rootDir?: string;
};

export async function createDeck(options: CreateDeckOptions): Promise<DeckManifest> {
  const id = safeId(options.id);
  const rootDir = options.rootDir;
  const dir = deckDir(id, rootDir);

  await mkdir(path.join(dir, "slides"), { recursive: true });
  await mkdir(path.join(dir, "artifacts"), { recursive: true });
  await mkdir(path.join(dir, "exports"), { recursive: true });

  const now = new Date().toISOString();
  const manifest: DeckManifest = {
    schemaVersion: 1,
    id,
    title: options.title ?? titleFromId(id),
    dimensions: {
      width: options.width ?? DEFAULT_DIMENSIONS.width,
      height: options.height ?? DEFAULT_DIMENSIONS.height,
    },
    slides: [],
    export: {
      imageFormat: "png",
      deviceScaleFactor: 1,
      transparentBackground: false,
      videoDurationMs: 5000,
    },
    createdAt: now,
    updatedAt: now,
  };

  await writeDeckManifest(manifest, rootDir);
  return manifest;
}

export async function listDecks(rootDir?: string): Promise<DeckSummary[]> {
  const dir = decksDir(rootDir);
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    const decks = await Promise.all(
      entries
        .filter((entry) => entry.isDirectory())
        .map(async (entry) => {
          const manifest = await readDeckManifest(entry.name, rootDir);
          return {
            id: manifest.id,
            title: manifest.title,
            slideCount: manifest.slides.length,
            dimensions: manifest.dimensions,
            path: deckDir(manifest.id, rootDir),
          } satisfies DeckSummary;
        }),
    );
    return decks;
  } catch (error) {
    if (isMissingFileError(error)) {
      return [];
    }
    throw error;
  }
}

export async function readDeckManifest(deckId: string, rootDir?: string): Promise<DeckManifest> {
  const raw = await readFile(manifestPath(safeId(deckId), rootDir), "utf8");
  return deckManifestSchema.parse(JSON.parse(raw));
}

export async function writeDeckManifest(manifest: DeckManifest, rootDir?: string): Promise<void> {
  const validated = deckManifestSchema.parse({
    ...manifest,
    updatedAt: new Date().toISOString(),
  });
  await mkdir(deckDir(validated.id, rootDir), { recursive: true });
  await writeFile(manifestPath(validated.id, rootDir), `${JSON.stringify(validated, null, 2)}\n`);
}

export async function createSlide(options: CreateSlideOptions): Promise<SlideManifestEntry> {
  const deck = await readDeckManifest(options.deckId, options.rootDir);
  const id = safeId(options.id);

  if (deck.slides.some((slide) => slide.id === id)) {
    throw new Error(`Slide '${id}' already exists in deck '${deck.id}'.`);
  }

  const now = new Date().toISOString();
  const slide: SlideManifestEntry = {
    id,
    title: options.title ?? titleFromId(id),
    route: `/slides/${id}/`,
    folder: `slides/${id}`,
    hasVideo: options.hasVideo,
    createdAt: now,
    updatedAt: now,
  };

  const dir = slideDir(deck.id, id, options.rootDir);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "index.html"), slideHtmlTemplate(deck, slide));
  await writeFile(path.join(dir, "style.css"), slideCssTemplate(deck));
  await writeFile(path.join(dir, "slide.js"), slideJsTemplate());

  deck.slides.push(slide);
  await writeDeckManifest(deck, options.rootDir);
  return slide;
}

export async function listSlides(deckId: string, rootDir?: string): Promise<SlideManifestEntry[]> {
  const deck = await readDeckManifest(deckId, rootDir);
  return deck.slides;
}

export async function resolveSlidePath(deckId: string, slideId: string, rootDir?: string): Promise<string> {
  const deck = await readDeckManifest(deckId, rootDir);
  const slide = deck.slides.find((candidate) => candidate.id === safeId(slideId));

  if (!slide) {
    throw new Error(`Slide '${slideId}' not found in deck '${deck.id}'.`);
  }

  const dir = path.join(deckDir(deck.id, rootDir), slide.folder);
  const info = await stat(dir);
  if (!info.isDirectory()) {
    throw new Error(`Slide folder is not a directory: ${dir}`);
  }
  return dir;
}

function titleFromId(id: string): string {
  return id
    .split("-")
    .filter(Boolean)
    .map((part) => part.slice(0, 1).toUpperCase() + part.slice(1))
    .join(" ");
}

function isMissingFileError(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}
