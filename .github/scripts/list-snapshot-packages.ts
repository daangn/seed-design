#!/usr/bin/env bun
import { readFileSync } from "node:fs";
import path from "node:path";

type Manifest = {
  name?: string;
  private?: boolean;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
};

const readJson = (file: string) => JSON.parse(readFileSync(file, "utf8"));

/**
 * Selects the public packages under `packages/` that contain any of `changedFiles`, plus the
 * packages that depend on them at runtime, sorted by directory. Dependents are published too so
 * their snapshots point to the changed packages' snapshots.
 */
function selectSnapshotPackages(root: string, changedFiles: string[]) {
  const { workspaces = [] }: { workspaces?: string[] } = readJson(path.join(root, "package.json"));
  const packages = workspaces
    .filter((pattern) => pattern.startsWith("packages/"))
    .flatMap((pattern) => [...new Bun.Glob(`${pattern}/package.json`).scanSync({ cwd: root })])
    .map((file) => ({
      dir: path.dirname(file),
      manifest: readJson(path.join(root, file)) as Manifest,
    }))
    .filter(({ manifest }) => manifest.name && !manifest.private);

  const selected = new Set(
    packages
      .filter(({ dir }) => changedFiles.some((file) => file.startsWith(`${dir}/`)))
      .map(({ manifest }) => manifest.name),
  );
  for (let size = 0; size !== selected.size;) {
    size = selected.size;
    for (const { manifest } of packages) {
      const dependencies = {
        ...manifest.dependencies,
        ...manifest.peerDependencies,
        ...manifest.optionalDependencies,
      };
      if (Object.keys(dependencies).some((name) => selected.has(name))) selected.add(manifest.name);
    }
  }

  return packages
    .filter(({ manifest }) => selected.has(manifest.name))
    .map(({ dir }) => dir)
    .sort((a, b) => a.localeCompare(b));
}

const [baseSha, sourceSha] = process.argv.slice(2);
if (!baseSha || !sourceSha)
  throw new Error("Usage: list-snapshot-packages.ts <base-sha> <source-sha>");
const changedFiles = (
  await Bun.$`git diff --name-only -z --no-renames ${`${baseSha}...${sourceSha}`}`.text()
)
  .split("\0")
  .filter(Boolean);
console.log(selectSnapshotPackages(".", changedFiles).join("\n"));
