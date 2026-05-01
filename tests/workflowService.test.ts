import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createDeck, createSlide } from "../src/services/deckService";
import { getSlideFiles, getSlideStatus, validateDeck, verifyExportArtifacts } from "../src/services/workflowService";

let tempRoots: string[] = [];

afterEach(async () => {
  await Promise.all(tempRoots.map((root) => rm(root, { recursive: true, force: true })));
  tempRoots = [];
});

describe("workflowService", () => {
  it("reports editable slide files and status", async () => {
    const rootDir = await tempRoot();
    await createDeck({ id: "deck", rootDir });
    await createSlide({ deckId: "deck", id: "intro", rootDir });

    const files = await getSlideFiles("deck", "intro", rootDir);
    expect(files.htmlPath).toMatch(/index\.html$/);
    expect(files.cssPath).toMatch(/style\.css$/);
    expect(files.scriptPath).toMatch(/slide\.js$/);

    const status = await getSlideStatus("deck", "intro", rootDir);
    expect(status.hasRequiredFiles).toBe(true);
    expect(status.runtimeRoute).toContain("runtime:/decks/deck/slides/intro/");
  });

  it("validates decks and verifies exported image artifacts", async () => {
    const rootDir = await tempRoot();
    await createDeck({ id: "deck", rootDir });
    await createSlide({ deckId: "deck", id: "intro", rootDir });

    const validation = await validateDeck("deck", rootDir);
    expect(validation.valid).toBe(true);

    const exportPath = path.join(rootDir, "decks/deck/exports/images/01-intro.png");
    await mkdir(path.dirname(exportPath), { recursive: true });
    await writeFile(exportPath, "fake-png");
    const verification = await verifyExportArtifacts("deck", "images", rootDir);
    expect(verification.valid).toBe(true);
  });
});

async function tempRoot(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "webslides-workflow-test-"));
  tempRoots.push(root);
  return root;
}
