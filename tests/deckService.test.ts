import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  createDeck,
  createSlide,
  deckManifestSchema,
  listDecks,
  listSlides,
  readDeckManifest,
} from "../src/services/deckService";

let tempRoots: string[] = [];

afterEach(async () => {
  await Promise.all(tempRoots.map((root) => rm(root, { recursive: true, force: true })));
  tempRoots = [];
});

describe("deckService", () => {
  it("creates and validates a file-based deck manifest", async () => {
    const rootDir = await tempRoot();
    const deck = await createDeck({ id: "Demo Deck", title: "Demo Deck", rootDir });

    expect(deck.id).toBe("demo-deck");
    expect(deck.dimensions).toEqual({ width: 1920, height: 1080 });
    expect(deckManifestSchema.parse(deck).id).toBe("demo-deck");

    const persisted = await readDeckManifest("demo-deck", rootDir);
    expect(persisted.title).toBe("Demo Deck");
    expect(await listDecks(rootDir)).toHaveLength(1);
  });

  it("creates managed freeform slide files and registers the slide", async () => {
    const rootDir = await tempRoot();
    await createDeck({ id: "deck", rootDir });
    const slide = await createSlide({ deckId: "deck", id: "Opening Slide", title: "Opening", rootDir });

    expect(slide.id).toBe("opening-slide");
    expect(await listSlides("deck", rootDir)).toHaveLength(1);

    const html = await readFile(path.join(rootDir, "decks/deck/slides/opening-slide/index.html"), "utf8");
    const script = await readFile(path.join(rootDir, "decks/deck/slides/opening-slide/slide.js"), "utf8");
    expect(script).toContain("window.__slideReady");
    expect(html).toContain("Opening");
  });
});

async function tempRoot(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "webslides-test-"));
  tempRoots.push(root);
  return root;
}
