#!/usr/bin/env bun
import { appendFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parseArgs } from "node:util";

const CSS_PACKAGE = "@seed-design/css";
const CSS_MANIFEST_PATH = "packages/css/package.json";
const REACT_MANIFEST_PATH = "packages/react/package.json";
const LYNX_CSS_PACKAGE = "@seed-design/lynx-css";
const LYNX_CSS_MANIFEST_PATH = "packages/lynx-css/package.json";
const LYNX_REACT_MANIFEST_PATH = "packages/lynx-react/package.json";
const LOCKFILE_PATH = "bun.lock";
const SHA_PATTERN = /^[0-9a-f]{40}$/;
const STABLE_VERSION_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const CARET_STABLE_RANGE_PATTERN = /^\^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

type JsonRecord = Record<string, unknown>;

interface SyncResult {
  changed: boolean;
  cssVersion: string;
  previousRange: string;
  desiredRange: string;
  reactManifest: string;
  lockfile: string;
}

interface WorkflowResult {
  changed: boolean;
  reactChanged: boolean;
  lynxReactChanged: boolean;
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readManifest(text: string, path: string): JsonRecord {
  const value: unknown = JSON.parse(text);

  if (!isRecord(value)) {
    throw new Error(`${path} is not a JSON object.`);
  }

  return value;
}

function parseStableVersion(version: string): [number, number, number] {
  const match = STABLE_VERSION_PATTERN.exec(version);

  if (!match) {
    throw new Error(`Not a stable version: ${version}`);
  }

  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export function compareStableVersions(left: string, right: string): number {
  const leftParts = parseStableVersion(left);
  const rightParts = parseStableVersion(right);

  for (let index = 0; index < leftParts.length; index += 1) {
    const difference = leftParts[index] - rightParts[index];
    if (difference !== 0) return difference;
  }

  return 0;
}

function findWorkspaceBlock(lockfile: string, workspacePath: string): [number, number] {
  const marker = `    "${workspacePath}": {`;
  const start = lockfile.indexOf(marker);

  if (start === -1) {
    throw new Error(`Could not find the ${workspacePath} workspace in bun.lock.`);
  }

  const nextWorkspace = lockfile.indexOf('\n    "', start + marker.length);
  const workspacesEnd = lockfile.indexOf("\n  },", start + marker.length);
  const endCandidates = [nextWorkspace, workspacesEnd].filter((index) => index !== -1);
  const end = Math.min(...endCandidates);

  if (!Number.isFinite(end)) {
    throw new Error(`Could not find the end of the ${workspacePath} workspace in bun.lock.`);
  }

  return [start, end];
}

function updateLockfilePeerRange(
  lockfile: string,
  workspacePath: string,
  dependencyName: string,
  desiredRange: string,
): string {
  const [workspaceStart, workspaceEnd] = findWorkspaceBlock(lockfile, workspacePath);
  const workspace = lockfile.slice(workspaceStart, workspaceEnd);
  const peerDependenciesStart = workspace.indexOf('\n      "peerDependencies": {');

  if (peerDependenciesStart === -1) {
    throw new Error(`The ${workspacePath} workspace in bun.lock has no peerDependencies.`);
  }

  const peerDependenciesEnd = workspace.indexOf("\n      },", peerDependenciesStart);
  if (peerDependenciesEnd === -1) {
    throw new Error(`Could not find the end of the ${workspacePath} peerDependencies in bun.lock.`);
  }

  const peerDependencies = workspace.slice(peerDependenciesStart, peerDependenciesEnd);
  const entryPrefix = `        "${dependencyName}": "`;
  const entryStart = peerDependencies.indexOf(entryPrefix);
  const duplicateEntryStart =
    entryStart === -1 ? -1 : peerDependencies.indexOf(entryPrefix, entryStart + entryPrefix.length);

  if (entryStart === -1 || duplicateEntryStart !== -1) {
    throw new Error(
      `Expected exactly one ${dependencyName} entry in the ${workspacePath} peerDependencies in bun.lock.`,
    );
  }

  const valueStart = entryStart + entryPrefix.length;
  const entryEnd = peerDependencies.indexOf('",', valueStart);
  if (entryEnd === -1 || peerDependencies.slice(valueStart, entryEnd).includes("\n")) {
    throw new Error(
      `The ${dependencyName} entry in the ${workspacePath} peerDependencies in bun.lock is malformed.`,
    );
  }

  const desiredEntry = `${entryPrefix}${desiredRange}",`;
  const updatedPeerDependencies = `${peerDependencies.slice(0, entryStart)}${desiredEntry}${peerDependencies.slice(entryEnd + 2)}`;
  const updatedWorkspace = `${workspace.slice(0, peerDependenciesStart)}${updatedPeerDependencies}${workspace.slice(peerDependenciesEnd)}`;

  return `${lockfile.slice(0, workspaceStart)}${updatedWorkspace}${lockfile.slice(workspaceEnd)}`;
}

interface PeerDependencyPair {
  dependencyName: string;
  dependencyManifestPath: string;
  dependentManifestPath: string;
}

const REACT_PEER_PAIR: PeerDependencyPair = {
  dependencyName: CSS_PACKAGE,
  dependencyManifestPath: CSS_MANIFEST_PATH,
  dependentManifestPath: REACT_MANIFEST_PATH,
};

const LYNX_REACT_PEER_PAIR: PeerDependencyPair = {
  dependencyName: LYNX_CSS_PACKAGE,
  dependencyManifestPath: LYNX_CSS_MANIFEST_PATH,
  dependentManifestPath: LYNX_REACT_MANIFEST_PATH,
};

function synchronizeCaretPeerRange(
  pair: PeerDependencyPair,
  input: { dependencyManifest: string; dependentManifest: string; lockfile: string },
): SyncResult {
  const dependencyManifest = readManifest(input.dependencyManifest, pair.dependencyManifestPath);
  const dependentManifest = readManifest(input.dependentManifest, pair.dependentManifestPath);
  const dependencyVersion = dependencyManifest.version;

  if (typeof dependencyVersion !== "string") {
    throw new Error(`${pair.dependencyManifestPath} has no string version.`);
  }

  parseStableVersion(dependencyVersion);

  if (!isRecord(dependentManifest.peerDependencies)) {
    throw new Error(`${pair.dependentManifestPath} has no peerDependencies.`);
  }

  const previousRange = dependentManifest.peerDependencies[pair.dependencyName];
  if (typeof previousRange !== "string") {
    throw new Error(`${pair.dependentManifestPath} has no ${pair.dependencyName} peerDependency.`);
  }
  if (!CARET_STABLE_RANGE_PATTERN.test(previousRange)) {
    throw new Error(
      `The ${pair.dependencyName} peerDependency is not a caret range on a stable version: ${previousRange}`,
    );
  }

  const desiredRange = `^${dependencyVersion}`;
  const nextLockfile = updateLockfilePeerRange(
    input.lockfile,
    pair.dependentManifestPath.replace("/package.json", ""),
    pair.dependencyName,
    desiredRange,
  );

  if (previousRange === desiredRange) {
    return {
      changed: false,
      cssVersion: dependencyVersion,
      previousRange,
      desiredRange,
      reactManifest: input.dependentManifest,
      lockfile: input.lockfile,
    };
  }

  const nextDependentManifest = {
    ...dependentManifest,
    peerDependencies: {
      ...dependentManifest.peerDependencies,
      [pair.dependencyName]: desiredRange,
    },
  };

  return {
    changed: true,
    cssVersion: dependencyVersion,
    previousRange,
    desiredRange,
    reactManifest: `${JSON.stringify(nextDependentManifest, null, 2)}\n`,
    lockfile: nextLockfile,
  };
}

function synchronizePeerDependencyText(input: {
  cssManifest: string;
  reactManifest: string;
  lockfile: string;
}): SyncResult {
  return synchronizeCaretPeerRange(REACT_PEER_PAIR, {
    dependencyManifest: input.cssManifest,
    dependentManifest: input.reactManifest,
    lockfile: input.lockfile,
  });
}

function synchronizeLynxPeerDependencyText(input: {
  lynxCssManifest: string;
  lynxReactManifest: string;
  lockfile: string;
}): SyncResult {
  return synchronizeCaretPeerRange(LYNX_REACT_PEER_PAIR, {
    dependencyManifest: input.lynxCssManifest,
    dependentManifest: input.lynxReactManifest,
    lockfile: input.lockfile,
  });
}

async function runGit(root: string, args: string[]): Promise<string> {
  const process = Bun.spawn(["git", "-C", root, ...args], {
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(process.stdout).text(),
    new Response(process.stderr).text(),
    process.exited,
  ]);

  if (exitCode !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${stderr.trim()}`);
  }

  return stdout;
}

async function writeOutputs(result: WorkflowResult): Promise<void> {
  const output = [
    `changed=${result.changed}`,
    `react-changed=${result.reactChanged}`,
    `lynx-react-changed=${result.lynxReactChanged}`,
    "",
  ].join("\n");
  const githubOutput = process.env.GITHUB_OUTPUT;

  if (githubOutput) {
    await appendFile(githubOutput, output);
  } else {
    process.stdout.write(output);
  }
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      root: { type: "string" },
      "base-sha": { type: "string" },
      "source-sha": { type: "string" },
    },
    strict: true,
  });
  const root = values.root ? resolve(values.root) : undefined;
  const baseSha = values["base-sha"];
  const sourceSha = values["source-sha"];

  if (!root || !baseSha || !sourceSha) {
    throw new Error("--root, --base-sha, and --source-sha are all required.");
  }
  if (!SHA_PATTERN.test(baseSha) || !SHA_PATTERN.test(sourceSha)) {
    throw new Error("The base or source SHA is malformed.");
  }

  const checkedOutSha = (await runGit(root, ["rev-parse", "HEAD"])).trim();
  if (checkedOutSha !== sourceSha) {
    throw new Error(`The checked-out SHA does not match the PR head: ${checkedOutSha}`);
  }

  const mergeBaseSha = (await runGit(root, ["merge-base", baseSha, sourceSha])).trim();
  if (!SHA_PATTERN.test(mergeBaseSha)) {
    throw new Error("Could not find a common ancestor of the PR base and head.");
  }

  const changedDependencyManifests = (
    await runGit(root, [
      "diff",
      "--name-only",
      "--no-renames",
      mergeBaseSha,
      sourceSha,
      "--",
      CSS_MANIFEST_PATH,
      LYNX_CSS_MANIFEST_PATH,
    ])
  )
    .split("\n")
    .filter(Boolean);

  if (changedDependencyManifests.length === 0) {
    throw new Error(
      `Can only run on a PR that bumps the version in ${CSS_MANIFEST_PATH} or ${LYNX_CSS_MANIFEST_PATH}.`,
    );
  }

  const cssManifestPath = resolve(root, CSS_MANIFEST_PATH);
  const reactManifestPath = resolve(root, REACT_MANIFEST_PATH);
  const lynxCssManifestPath = resolve(root, LYNX_CSS_MANIFEST_PATH);
  const lynxReactManifestPath = resolve(root, LYNX_REACT_MANIFEST_PATH);
  const lockfilePath = resolve(root, LOCKFILE_PATH);
  let lockfile = await Bun.file(lockfilePath).text();
  let nextReactManifest: string | undefined;
  let nextLynxReactManifest: string | undefined;
  let reactChanged = false;
  let lynxReactChanged = false;

  if (changedDependencyManifests.includes(CSS_MANIFEST_PATH)) {
    const baseManifest = readManifest(
      await runGit(root, ["show", `${mergeBaseSha}:${CSS_MANIFEST_PATH}`]),
      `${mergeBaseSha}:${CSS_MANIFEST_PATH}`,
    );
    const baseVersion = baseManifest.version;
    const result = synchronizePeerDependencyText({
      cssManifest: await Bun.file(cssManifestPath).text(),
      reactManifest: await Bun.file(reactManifestPath).text(),
      lockfile,
    });

    if (typeof baseVersion !== "string") {
      throw new Error(`${CSS_MANIFEST_PATH} on the base has no string version.`);
    }
    if (compareStableVersions(result.cssVersion, baseVersion) <= 0) {
      throw new Error(
        `${CSS_PACKAGE} version was not bumped: ${baseVersion} -> ${result.cssVersion}`,
      );
    }

    reactChanged = result.changed;
    lockfile = result.lockfile;
    if (result.changed) nextReactManifest = result.reactManifest;
  }

  if (changedDependencyManifests.includes(LYNX_CSS_MANIFEST_PATH)) {
    const baseManifest = readManifest(
      await runGit(root, ["show", `${mergeBaseSha}:${LYNX_CSS_MANIFEST_PATH}`]),
      `${mergeBaseSha}:${LYNX_CSS_MANIFEST_PATH}`,
    );
    const baseVersion = baseManifest.version;
    const result = synchronizeLynxPeerDependencyText({
      lynxCssManifest: await Bun.file(lynxCssManifestPath).text(),
      lynxReactManifest: await Bun.file(lynxReactManifestPath).text(),
      lockfile,
    });

    if (typeof baseVersion !== "string") {
      throw new Error(`${LYNX_CSS_MANIFEST_PATH} on the base has no string version.`);
    }
    if (compareStableVersions(result.cssVersion, baseVersion) <= 0) {
      throw new Error(
        `${LYNX_CSS_PACKAGE} version was not bumped: ${baseVersion} -> ${result.cssVersion}`,
      );
    }

    lynxReactChanged = result.changed;
    lockfile = result.lockfile;
    if (result.changed) nextLynxReactManifest = result.reactManifest;
  }

  const changed = reactChanged || lynxReactChanged;
  if (changed) {
    const writes = [Bun.write(lockfilePath, lockfile)];
    if (nextReactManifest) writes.push(Bun.write(reactManifestPath, nextReactManifest));
    if (nextLynxReactManifest) {
      writes.push(Bun.write(lynxReactManifestPath, nextLynxReactManifest));
    }
    await Promise.all(writes);
  }

  await writeOutputs({ changed, reactChanged, lynxReactChanged });
}

if (import.meta.main) {
  await main();
}
