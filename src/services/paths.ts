import path from "node:path";

export const DEFAULT_ROOT = process.cwd();
export const DEFAULT_DIMENSIONS = { width: 1920, height: 1080 } as const;

export function decksDir(rootDir = DEFAULT_ROOT): string {
  return path.join(rootDir, "decks");
}

export function deckDir(deckId: string, rootDir = DEFAULT_ROOT): string {
  return path.join(decksDir(rootDir), deckId);
}

export function manifestPath(deckId: string, rootDir = DEFAULT_ROOT): string {
  return path.join(deckDir(deckId, rootDir), "deck.json");
}

export function slidesDir(deckId: string, rootDir = DEFAULT_ROOT): string {
  return path.join(deckDir(deckId, rootDir), "slides");
}

export function slideDir(deckId: string, slideId: string, rootDir = DEFAULT_ROOT): string {
  return path.join(slidesDir(deckId, rootDir), slideId);
}

export function artifactsDir(deckId: string, rootDir = DEFAULT_ROOT): string {
  return path.join(deckDir(deckId, rootDir), "artifacts");
}

export function exportsDir(deckId: string, rootDir = DEFAULT_ROOT): string {
  return path.join(deckDir(deckId, rootDir), "exports");
}

export function safeId(input: string): string {
  const id = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  if (!id) {
    throw new Error("Identifier must include at least one letter or number.");
  }

  return id;
}
