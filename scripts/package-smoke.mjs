import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const tempRoot = await mkdtemp(path.join(tmpdir(), "webslides-package-smoke-"));

try {
  const packOutput = execFileSync("npm", ["pack", "--json", "--pack-destination", tempRoot], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  const [{ filename }] = JSON.parse(packOutput);
  const tarball = path.join(tempRoot, filename);
  const projectDir = path.join(tempRoot, "consumer");

  await mkdir(projectDir, { recursive: true });
  execFileSync("npm", ["init", "-y"], { cwd: projectDir, stdio: "ignore" });
  execFileSync("npm", ["install", tarball], { cwd: projectDir, stdio: "inherit" });
  execFileSync("npx", ["webslides", "--help"], { cwd: projectDir, stdio: "inherit" });
  execFileSync("npx", ["webslides", "init", "--json"], { cwd: projectDir, stdio: "inherit" });
  execFileSync("npx", ["webslides", "deck:create", "smoke-deck", "--json"], { cwd: projectDir, stdio: "inherit" });
  execFileSync("npx", ["webslides", "slide:create", "smoke-deck", "intro", "--json"], {
    cwd: projectDir,
    stdio: "inherit",
  });
  execFileSync("npx", ["webslides", "slide:files", "smoke-deck", "intro", "--json"], {
    cwd: projectDir,
    stdio: "inherit",
  });
} finally {
  await rm(tempRoot, { recursive: true, force: true });
}
