// @ts-check

const COMMAND = "/ff-merge";
const TARGET_BRANCH = "dev";
const SOURCE_BRANCHES = new Set(["minor", "major"]);
const ALLOWED_ASSOCIATIONS = new Set(["OWNER", "MEMBER", "COLLABORATOR"]);
const SHA_PATTERN = /^[0-9a-f]{40}$/;

class FFMergeError extends Error {
  constructor(message) {
    super(message);
    this.name = "FFMergeError";
  }
}

/**
 * @param {unknown} value
 */
function escapeMarkdown(value) {
  return String(value).replaceAll("\\", "\\\\").replaceAll("|", "\\|").replaceAll("\n", " ");
}

/**
 * @param {string} sha
 */
function shortSha(sha) {
  return SHA_PATTERN.test(sha) ? `\`${sha.slice(0, 12)}\`` : "-";
}

/**
 * @param {unknown} error
 */
function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

/**
 * @param {{
 *   repository: string;
 *   runUrl: string;
 *   actor: string;
 *   pullNumber: number;
 *   pullUrl?: string;
 *   sourceBranch?: string;
 *   baseSha?: string;
 *   headSha?: string;
 *   status: string;
 *   detail: string;
 *   failure?: boolean;
 * }} report
 */
function renderSummary(report) {
  const pull = report.pullUrl
    ? `[#${report.pullNumber}](${report.pullUrl})`
    : `#${report.pullNumber}`;
  const direction = report.sourceBranch
    ? `\`${escapeMarkdown(report.sourceBranch)}\` → \`${TARGET_BRANCH}\``
    : "Unknown";
  const lines = [
    "# `/ff-merge` result",
    "",
    `- Triggered by: @${escapeMarkdown(report.actor)}`,
    `- Pull Request: ${pull}`,
    `- Run: [GitHub Actions](${report.runUrl})`,
    "",
    "| Direction | `dev` before | `dev` after | Result | Details |",
    "| --- | --- | --- | --- | --- |",
    `| ${direction} | ${shortSha(report.baseSha ?? "")} | ${shortSha(report.headSha ?? "")} | ${escapeMarkdown(report.status)} | ${escapeMarkdown(report.detail)} |`,
  ];

  if (report.failure) {
    lines.push(
      "",
      "<details>",
      "<summary>How to investigate the failure</summary>",
      "",
      "1. Read the details above and the Actions log.",
      `2. Check that the PR is open and merges \`minor|major → ${TARGET_BRANCH}\`.`,
      "3. If `dev` and the source branch have diverged, rebase the source branch onto `dev`.",
      `4. Once the remote branch is updated, run \`${COMMAND}\` on the PR again.`,
      "",
      "</details>",
    );
  }

  return `${lines.join("\n")}\n`;
}

/**
 * @param {object} pull
 * @param {string} repository
 */
function validatePullRequest(pull, repository) {
  if (pull.state !== "open") {
    throw new FFMergeError("Can only run on an open PR.");
  }
  if (pull.draft === true) {
    throw new FFMergeError("Cannot run on a draft PR.");
  }
  if (pull.head?.repo?.full_name !== repository || pull.base?.repo?.full_name !== repository) {
    throw new FFMergeError("Can only run on a PR from a branch in this repository.");
  }
  if (!SOURCE_BRANCHES.has(pull.head?.ref) || pull.base?.ref !== TARGET_BRANCH) {
    throw new FFMergeError("Can only run on a `minor → dev` or `major → dev` PR.");
  }

  return {
    pullUrl: pull.html_url,
    sourceBranch: pull.head.ref,
  };
}

/**
 * @param {object} permission
 */
function hasWritePermission(permission) {
  return permission.user?.permissions?.push === true;
}

/**
 * @param {object} comparison
 */
function validateComparison(comparison) {
  switch (comparison.status) {
    case "ahead":
      if (!(comparison.ahead_by > 0)) {
        throw new FFMergeError("Could not determine the commits to add.");
      }
      return;
    case "identical":
      throw new FFMergeError("`dev` already points to the PR head.");
    case "behind":
      throw new FFMergeError("Cannot fast-forward: `dev` is ahead of the source branch.");
    case "diverged":
      throw new FFMergeError("Cannot fast-forward: `dev` and the source branch have diverged.");
    default:
      throw new FFMergeError(
        `Unsupported GitHub comparison status: ${comparison.status ?? "unknown"}`,
      );
  }
}

/**
 * @param {{
 *   github: any;
 *   context: any;
 *   expectedBaseSha?: string;
 *   expectedHeadSha?: string;
 * }} input
 */
async function inspectRequest({ github, context, expectedBaseSha, expectedHeadSha }) {
  const { owner, repo } = context.repo;
  const repository = `${owner}/${repo}`;
  const actor = context.payload.comment?.user?.login ?? context.actor;
  const association = context.payload.comment?.author_association;

  if (context.payload.comment?.body !== COMMAND) {
    throw new FFMergeError(`The comment must be exactly \`${COMMAND}\`.`);
  }
  if (!ALLOWED_ASSOCIATIONS.has(association)) {
    throw new FFMergeError("Only repository collaborators can run this command.");
  }

  const { data: permission } = await github.rest.repos.getCollaboratorPermissionLevel({
    owner,
    repo,
    username: actor,
  });
  if (!hasWritePermission(permission)) {
    throw new FFMergeError("Only users with write access to the repository can run this command.");
  }

  const { data: pull } = await github.rest.pulls.get({
    owner,
    repo,
    pull_number: context.issue.number,
  });
  const pullInfo = validatePullRequest(pull, repository);

  const [{ data: targetRef }, { data: sourceRef }] = await Promise.all([
    github.rest.git.getRef({
      owner,
      repo,
      ref: `heads/${TARGET_BRANCH}`,
    }),
    github.rest.git.getRef({
      owner,
      repo,
      ref: `heads/${pullInfo.sourceBranch}`,
    }),
  ]);
  const inspected = {
    ...pullInfo,
    baseSha: targetRef.object?.sha ?? "",
    headSha: sourceRef.object?.sha ?? "",
  };
  if (!SHA_PATTERN.test(inspected.baseSha) || !SHA_PATTERN.test(inspected.headSha)) {
    throw new FFMergeError("The current base or head SHA is malformed.");
  }

  if (expectedBaseSha && inspected.baseSha !== expectedBaseSha) {
    throw new FFMergeError(
      "`dev` changed after preflight. Run the command again on the latest state.",
    );
  }
  if (expectedHeadSha && inspected.headSha !== expectedHeadSha) {
    throw new FFMergeError(
      "The source branch changed after preflight. Run the command again on the latest state.",
    );
  }

  const { data: comparison } = await github.rest.repos.compareCommitsWithBasehead({
    owner,
    repo,
    basehead: `${inspected.baseSha}...${inspected.headSha}`,
  });
  validateComparison(comparison);

  return {
    ...inspected,
    actor,
    pullNumber: context.issue.number,
  };
}

/**
 * @param {{
 *   readGithub: any;
 *   writeGithub: any;
 *   context: any;
 *   expectedBaseSha: string;
 *   expectedHeadSha: string;
 * }} input
 */
async function performFastForward({
  readGithub,
  writeGithub,
  context,
  expectedBaseSha,
  expectedHeadSha,
}) {
  const inspected = await inspectRequest({
    github: readGithub,
    context,
    expectedBaseSha,
    expectedHeadSha,
  });
  const { owner, repo } = context.repo;

  await writeGithub.rest.git.updateRef({
    owner,
    repo,
    ref: `heads/${TARGET_BRANCH}`,
    sha: inspected.headSha,
    force: false,
  });

  const { data: updatedRef } = await writeGithub.rest.git.getRef({
    owner,
    repo,
    ref: `heads/${TARGET_BRANCH}`,
  });
  if (updatedRef.object?.sha !== inspected.headSha) {
    throw new FFMergeError("After the update, `dev` does not point to the expected PR head.");
  }

  return inspected;
}

/**
 * @param {{ github: any; context: any; core: any; content: string }} input
 */
async function addReaction({ github, context, core, content }) {
  try {
    await github.rest.reactions.createForIssueComment({
      owner: context.repo.owner,
      repo: context.repo.repo,
      comment_id: context.payload.comment.id,
      content,
    });
  } catch (error) {
    core.warning(`Could not add a comment reaction: ${errorMessage(error)}`);
  }
}

/**
 * @param {{ github: any; context: any; core: any; message: string }} input
 */
async function reportFailure({ github, context, core, message }) {
  await addReaction({ github, context, core, content: "-1" });
  const runUrl = `${process.env.GITHUB_SERVER_URL ?? "https://github.com"}/${context.repo.owner}/${context.repo.repo}/actions/runs/${process.env.GITHUB_RUN_ID ?? ""}`;
  const body = [
    `\`${COMMAND}\` failed.`,
    "",
    `> ${message}`,
    "",
    `See the [GitHub Actions run](${runUrl}) for details.`,
  ].join("\n");

  try {
    await github.rest.issues.createComment({
      owner: context.repo.owner,
      repo: context.repo.repo,
      issue_number: context.issue.number,
      body,
    });
  } catch (error) {
    core.warning(`Could not post the failure comment: ${errorMessage(error)}`);
  }
}

/**
 * @param {{ core: any; context: any; report: Partial<Parameters<typeof renderSummary>[0]> }} input
 */
async function writeSummary({ core, context, report }) {
  const repository = `${context.repo.owner}/${context.repo.repo}`;
  const runUrl = `${process.env.GITHUB_SERVER_URL ?? "https://github.com"}/${repository}/actions/runs/${process.env.GITHUB_RUN_ID ?? ""}`;
  await core.summary
    .addRaw(
      renderSummary({
        repository,
        runUrl,
        actor: context.payload.comment?.user?.login ?? context.actor,
        pullNumber: context.issue.number,
        status: "Failed",
        detail: "An unknown error occurred.",
        ...report,
      }),
    )
    .write();
}

/**
 * @param {{ github: any; context: any; core: any }} input
 */
async function preflight({ github, context, core }) {
  await addReaction({ github, context, core, content: "eyes" });

  try {
    const inspected = await inspectRequest({ github, context });
    core.setOutput("base-sha", inspected.baseSha);
    core.setOutput("head-sha", inspected.headSha);
    core.setOutput("source-branch", inspected.sourceBranch);
    core.setOutput("pull-url", inspected.pullUrl);
    await writeSummary({
      core,
      context,
      report: {
        ...inspected,
        status: "Preflight passed",
        detail: "The PR can be fast-forward merged.",
      },
    });
  } catch (error) {
    const message = errorMessage(error);
    await writeSummary({
      core,
      context,
      report: { status: "Failed", detail: message, failure: true },
    });
    await reportFailure({ github, context, core, message });
    core.setFailed(message);
  }
}

/**
 * @param {{ github: any; context: any; core: any; getOctokit: any; appToken: string }} input
 */
async function merge({ github, context, core, getOctokit, appToken }) {
  try {
    if (!appToken) {
      throw new FFMergeError("Could not create a GitHub App token.");
    }
    const inspected = await performFastForward({
      readGithub: github,
      writeGithub: getOctokit(appToken),
      context,
      expectedBaseSha: process.env.FF_MERGE_BASE_SHA ?? "",
      expectedHeadSha: process.env.FF_MERGE_HEAD_SHA ?? "",
    });
    await addReaction({ github, context, core, content: "rocket" });
    await writeSummary({
      core,
      context,
      report: {
        ...inspected,
        status: "Succeeded",
        detail: "Fast-forwarded `dev`, keeping the original commit SHAs.",
      },
    });
  } catch (error) {
    const message = errorMessage(error);
    await writeSummary({
      core,
      context,
      report: {
        sourceBranch: process.env.FF_MERGE_SOURCE_BRANCH,
        baseSha: process.env.FF_MERGE_BASE_SHA,
        headSha: process.env.FF_MERGE_HEAD_SHA,
        pullUrl: process.env.FF_MERGE_PULL_URL,
        status: "Failed",
        detail: message,
        failure: true,
      },
    });
    await reportFailure({ github, context, core, message });
    core.setFailed(message);
  }
}

module.exports = {
  FFMergeError,
  escapeMarkdown,
  hasWritePermission,
  inspectRequest,
  merge,
  performFastForward,
  preflight,
  renderSummary,
  validateComparison,
  validatePullRequest,
};
