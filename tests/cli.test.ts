import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

let tempRoots: string[] = [];

afterEach(async () => {
  await Promise.all(tempRoots.map((root) => rm(root, { recursive: true, force: true })));
  tempRoots = [];
});

describe("CLI agent workflow", () => {
  it("runs create, file discovery, status, validation, and export verification with JSON envelopes", async () => {
    const rootDir = await tempRoot();

    const deck = cli(rootDir, "deck:create", "agent-deck", "--json");
    expect(deck.ok).toBe(true);
    expect(deck.data.id).toBe("agent-deck");

    const slide = cli(rootDir, "slide:create", "agent-deck", "intro", "--json");
    expect(slide.ok).toBe(true);

    const files = cli(rootDir, "slide:files", "agent-deck", "intro", "--json");
    expect(files.ok).toBe(true);
    expect(files.data.htmlPath).toMatch(/index\.html$/);

    const status = cli(rootDir, "slide:status", "agent-deck", "intro", "--json");
    expect(status.ok).toBe(true);
    expect(status.data.hasRequiredFiles).toBe(true);

    const validation = cli(rootDir, "deck:validate", "agent-deck", "--json");
    expect(validation.ok).toBe(true);
    expect(validation.data.valid).toBe(true);

    const verification = cli(rootDir, "export:verify", "agent-deck", "--json");
    expect(verification.ok).toBe(true);
    expect(verification.data.valid).toBe(false);
  });

  it("emits stable JSON errors", async () => {
    const rootDir = await tempRoot();

    try {
      cli(rootDir, "deck:show", "missing-deck", "--json");
      throw new Error("Expected command to fail");
    } catch (error) {
      const stderr = (error as { stderr?: Buffer }).stderr?.toString() ?? "";
      const payload = JSON.parse(stderr);
      expect(payload.ok).toBe(false);
      expect(payload.error.code).toBe("DECK_NOT_FOUND");
    }
  });
});

function cli(rootDir: string, ...args: string[]) {
  const stdout = execFileSync("node", ["--import", "tsx", "src/cli/index.ts", "--root", rootDir, ...args], {
    cwd: process.cwd(),
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  return JSON.parse(stdout);
}

async function tempRoot(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "webslides-cli-test-"));
  tempRoots.push(root);
  return root;
}
