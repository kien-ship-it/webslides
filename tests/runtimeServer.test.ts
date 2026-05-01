import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createDeck, createSlide } from "../src/services/deckService";
import { startRuntimeServer } from "../src/services/runtimeServer";

let tempRoots: string[] = [];

afterEach(async () => {
  await Promise.all(tempRoots.map((root) => rm(root, { recursive: true, force: true })));
  tempRoots = [];
});

describe("runtimeServer", () => {
  it("serves review data from real deck files", async () => {
    const rootDir = await tempRoot();
    await createDeck({ id: "deck", title: "Runtime Deck", rootDir });
    await createSlide({ deckId: "deck", id: "intro", title: "Intro", rootDir });
    const server = await startRuntimeServer({ deckId: "deck", rootDir });

    try {
      const response = await fetch(`${server.baseUrl}/api/review/deck`);
      expect(response.ok).toBe(true);
      const payload = await response.json();
      expect(payload.deck.title).toBe("Runtime Deck");
      expect(payload.slides[0].id).toBe("intro");
      expect(payload.slides[0].status.files.htmlPath).toMatch(/index\.html$/);
    } finally {
      await server.close();
    }
  });
});

async function tempRoot(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "webslides-runtime-test-"));
  tempRoots.push(root);
  return root;
}
