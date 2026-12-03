#!/usr/bin/env bun

import { appendFileSync } from "node:fs";
import { $ } from "bun";

const SOURCE_BRANCH = "dev";
const TARGET_BRANCHES = ["minor", "major"];
const REMOTE = "origin";

let sourceSha = "";
const failedBranches: string[] = [];

function writeSummary(lines: string[]) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY!, `${lines.join("\n")}\n`);
}

function shortSha(sha: string) {
  return `\`${sha.slice(0, 12)}\``;
}

function appendResult(
  branch: string,
  before: string,
  after: string,
  status: string,
  details: string,
) {
  writeSummary([`| \`${branch}\` | ${before} | ${after} | ${status} | ${details} |`]);
}

function initializeSummary() {
  let trigger = "Manual run";

  if (process.env.GITHUB_EVENT_NAME === "pull_request") {
    trigger = `Merge of Changesets Version PR #${process.env.VERSION_PR_NUMBER || "unknown"}`;
  }

  writeSummary([
    "# Sync release branches",
    "",
    `- Trigger: ${trigger}`,
    `- Source branch: \`${SOURCE_BRANCH}\``,
    `- Source commit: ${shortSha(sourceSha)}`,
    "",
    "| Branch | Before | After | Result | Details |",
    "| --- | --- | --- | --- | --- |",
  ]);
}

function writeFailurePrompt() {
  const repository = process.env.GITHUB_REPOSITORY || "owner/repository";
  const runUrl = `${process.env.GITHUB_SERVER_URL || "https://github.com"}/${repository}/actions/runs/${process.env.GITHUB_RUN_ID || "unknown"}`;

  writeSummary([
    "",
    "<details>",
    "<summary>Prompt for an AI fix</summary>",
    "",
    "```text",
    "Fix the following GitHub Actions branch sync failure.",
    "",
    `- Repository: ${repository}`,
    `- Run: ${runUrl}`,
    `- Source branch: ${SOURCE_BRANCH}`,
    `- Source commit: ${sourceSha}`,
    `- Failed branches: ${failedBranches.join(" ")}`,
    "",
    "Requirements:",
    "1. Read the repository's AGENTS.md and the summary and logs of the Actions run above to find the exact cause of the failure.",
    `2. Fetch the latest ${SOURCE_BRANCH} and the failed branches from origin and reproduce the failure locally.`,
    `3. Rebase each failed branch onto ${SOURCE_BRANCH}. If there are conflicts, resolve them after checking the intent of both sides.`,
    `4. Do not modify the ${SOURCE_BRANCH} branch. Update only the target branches you rebased successfully.`,
    "5. Before pushing, confirm the remote SHA has not changed and use --force-with-lease. Do not overwrite concurrent changes.",
    "6. Run the generation and test commands the repository guidelines require.",
    "7. Report the before and after SHA of each branch, the conflicts you resolved, and the verification results.",
    "```",
    "",
    "</details>",
  ]);
}

async function syncBranch(branch: string) {
  const lsRemote = await $`git ls-remote --heads ${REMOTE} refs/heads/${branch}`.nothrow().quiet();
  if (lsRemote.exitCode !== 0) {
    appendResult(branch, "-", "-", "Failed", "Could not read the remote branch state.");
    return false;
  }

  const beforeSha = lsRemote.stdout.toString().split("\n")[0].split(/\s+/)[0];

  if (!beforeSha) {
    const push =
      await $`git push --force-with-lease=refs/heads/${branch}: ${REMOTE} refs/remotes/${REMOTE}/${SOURCE_BRANCH}:refs/heads/${branch}`.nothrow();
    if (push.exitCode === 0) {
      appendResult(
        branch,
        "None",
        shortSha(sourceSha),
        "Created",
        `Created at the same commit as \`${SOURCE_BRANCH}\`.`,
      );
      return true;
    }

    appendResult(
      branch,
      "None",
      "-",
      "Failed",
      "The remote changed or the push was rejected while creating the branch.",
    );
    return false;
  }

  if (beforeSha === sourceSha) {
    appendResult(
      branch,
      shortSha(beforeSha),
      shortSha(beforeSha),
      "Unchanged",
      `Already matches \`${SOURCE_BRANCH}\`.`,
    );
    return true;
  }

  const fetch =
    await $`git fetch --no-tags ${REMOTE} +refs/heads/${branch}:refs/remotes/${REMOTE}/${branch}`.nothrow();
  if (fetch.exitCode !== 0) {
    appendResult(branch, shortSha(beforeSha), "-", "Failed", "Could not fetch the remote branch.");
    return false;
  }

  const sw =
    await $`git switch --force-create ${branch} refs/remotes/${REMOTE}/${branch}`.nothrow();
  if (sw.exitCode !== 0) {
    appendResult(
      branch,
      shortSha(beforeSha),
      "-",
      "Failed",
      "Could not prepare the local working branch.",
    );
    return false;
  }

  const rebase = await $`git rebase refs/remotes/${REMOTE}/${SOURCE_BRANCH}`.nothrow();
  if (rebase.exitCode !== 0) {
    await $`git rebase --abort`.nothrow();
    appendResult(
      branch,
      shortSha(beforeSha),
      "-",
      "Failed",
      `Rebasing onto \`${SOURCE_BRANCH}\` hit conflicts. The remote branch was left unchanged.`,
    );
    return false;
  }

  const afterSha = (await $`git rev-parse HEAD`.nothrow().text()).trim();
  if (afterSha === beforeSha) {
    appendResult(
      branch,
      shortSha(beforeSha),
      shortSha(afterSha),
      "Unchanged",
      "The rebase result matches the existing branch.",
    );
    return true;
  }

  const push =
    await $`git push --force-with-lease=refs/heads/${branch}:${beforeSha} ${REMOTE} HEAD:refs/heads/${branch}`.nothrow();
  if (push.exitCode === 0) {
    appendResult(
      branch,
      shortSha(beforeSha),
      shortSha(afterSha),
      "Updated",
      `Rebased onto \`${SOURCE_BRANCH}\`.`,
    );
    return true;
  }

  appendResult(
    branch,
    shortSha(beforeSha),
    "-",
    "Failed",
    "The remote changed during the run or the push was rejected.",
  );
  return false;
}

const sourceFetch =
  await $`git fetch --no-tags ${REMOTE} +refs/heads/${SOURCE_BRANCH}:refs/remotes/${REMOTE}/${SOURCE_BRANCH}`.nothrow();
if (sourceFetch.exitCode !== 0) {
  console.error(`Could not fetch the remote ${SOURCE_BRANCH} branch.`);
  sourceSha = "unavailable";
  failedBranches.push(SOURCE_BRANCH);
  initializeSummary();
  appendResult(SOURCE_BRANCH, "-", "-", "Failed", "Could not fetch the remote source branch.");
  writeFailurePrompt();
  process.exit(1);
}

sourceSha = (
  await $`git rev-parse refs/remotes/${REMOTE}/${SOURCE_BRANCH}`.nothrow().text()
).trim();
await $`git config user.name ${"github-actions[bot]"}`.nothrow();
await $`git config user.email ${"41898282+github-actions[bot]@users.noreply.github.com"}`.nothrow();
initializeSummary();

for (const branch of TARGET_BRANCHES) {
  if (!(await syncBranch(branch))) {
    failedBranches.push(branch);
  }
}

if (failedBranches.length > 0) {
  writeSummary([
    "",
    `> Could not sync ${failedBranches.length} branch(es). Check the results above.`,
  ]);
  writeFailurePrompt();
  process.exit(1);
}

writeSummary(["", "> All release branches are in sync."]);
