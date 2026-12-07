import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { REPOSITORY_DIRECTORY } from "./constants.js";

/** 저장소 기준 경로. Lynx 예제 bundle을 만드는 원천이다. 테스트 파일은 제외한다. */
const LYNX_SOURCES = [
  "packages/lynx-examples/src",
  "packages/lynx-examples/tooling",
  "docs/lynx-host",
  "docs/registry/lynx",
  "docs/scripts/lynx-examples",
  "docs/lynx.config.ts",
];

interface Manifest {
  name: string;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

function lynxOutputInputs(): string[] {
  const action = readFileSync(
    resolve(REPOSITORY_DIRECTORY, ".github/actions/docs-build-cache/action.yml"),
    "utf8",
  );
  const line = action.split("\n").find((text) => text.trim().startsWith("LYNX_OUT_HASH:"));
  if (!line) throw new Error("LYNX_OUT_HASH is missing in docs-build-cache/action.yml.");
  return [...line.matchAll(/'([^']+)'/g)].map((match) => match[1]!);
}

function workspacePackages(): Map<string, { directory: string; manifest: Manifest }> {
  const packages = new Map<string, { directory: string; manifest: Manifest }>();
  for (const pattern of ["packages/**/package.json", "ecosystem/**/package.json"]) {
    for (const path of new Bun.Glob(pattern).scanSync({ cwd: REPOSITORY_DIRECTORY })) {
      if (path.includes("node_modules")) continue;
      const manifest = JSON.parse(
        readFileSync(resolve(REPOSITORY_DIRECTORY, path), "utf8"),
      ) as Manifest;
      if (manifest.name) packages.set(manifest.name, { directory: dirname(path), manifest });
    }
  }
  return packages;
}

function importedWorkspacePackages(packages: ReturnType<typeof workspacePackages>): Set<string> {
  const names = new Set<string>();
  for (const source of LYNX_SOURCES) {
    const root = resolve(REPOSITORY_DIRECTORY, source);
    const files = source.endsWith(".ts")
      ? [root]
      : [...new Bun.Glob("**/*.{ts,tsx}").scanSync({ cwd: root, absolute: true })].filter(
          (file) => !file.includes("/node_modules/") && !/\.test\.tsx?$/.test(file),
        );
    for (const file of files) {
      for (const match of readFileSync(file, "utf8").matchAll(/["'](@seed-design\/[a-z0-9-]+)/g)) {
        if (packages.has(match[1]!)) names.add(match[1]!);
      }
    }
  }

  const pending = [...names];
  for (let name = pending.pop(); name; name = pending.pop()) {
    const { dependencies = {}, peerDependencies = {} } = packages.get(name)!.manifest;
    for (const dependency of Object.keys({ ...dependencies, ...peerDependencies })) {
      if (packages.has(dependency) && !names.has(dependency)) {
        names.add(dependency);
        pending.push(dependency);
      }
    }
  }
  return names;
}

describe("docs-build-cache Lynx outputs key", () => {
  it("Lynx 예제가 쓰는 workspace 패키지를 모두 입력으로 hash한다", () => {
    const inputs = lynxOutputInputs().map((pattern) => new Bun.Glob(pattern));
    const packages = workspacePackages();

    const missing = [...importedWorkspacePackages(packages)]
      .map((name) =>
        relative(
          REPOSITORY_DIRECTORY,
          resolve(REPOSITORY_DIRECTORY, packages.get(name)!.directory),
        ),
      )
      .filter((directory) => !inputs.some((glob) => glob.match(`${directory}/package.json`)))
      .sort();

    expect(missing).toEqual([]);
  });
});
