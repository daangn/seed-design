import { afterEach, describe, expect, it } from "bun:test";
import { spawnSync } from "child_process";
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "fs";
import { tmpdir } from "os";
import { dirname, join, resolve } from "path";
import {
  buildStopHookOutput,
  collectValidationFeedback,
  parsePorcelainZ,
} from "../.claude/hooks/validation-reminder";

const REPO_ROOT = resolve(import.meta.dir, "..");
const GUARD_SCRIPT = join(REPO_ROOT, ".claude/hooks/generated-files-guard.sh");
const POST_EDIT_LINT_SCRIPT = join(REPO_ROOT, ".claude/hooks/post-edit-lint.sh");
const POST_EDIT_SCRIPT = join(REPO_ROOT, ".claude/hooks/post-edit-tasks.sh");
const VALIDATION_SCRIPT = join(REPO_ROOT, ".claude/hooks/validation-reminder.sh");
const SETTINGS_PATH = join(REPO_ROOT, ".claude/settings.json");
const PRE_COMMIT_HOOK = join(REPO_ROOT, ".vite-hooks/pre-commit");
const GITATTRIBUTES_PATH = join(REPO_ROOT, ".gitattributes");

const tempDirs: string[] = [];

function createTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function runGit(cwd: string, args: string[]): string {
  const result = spawnSync("git", args, {
    cwd,
    encoding: "utf-8",
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: "Test",
      GIT_AUTHOR_EMAIL: "test@example.com",
      GIT_COMMITTER_NAME: "Test",
      GIT_COMMITTER_EMAIL: "test@example.com",
    },
  });
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${result.stderr}`);
  }
  return result.stdout;
}

function initTempGitRepo(): string {
  const repoDir = createTempDir("seed-hook-repo-");
  runGit(repoDir, ["init", "-q"]);
  copyFileSync(GITATTRIBUTES_PATH, join(repoDir, ".gitattributes"));
  mkdirSync(join(repoDir, "packages/css/vars"), { recursive: true });
  mkdirSync(join(repoDir, "packages/lynx-css/recipes"), { recursive: true });
  writeFileSync(join(repoDir, "packages/css/vars/color.css"), "/* generated */\n");
  writeFileSync(join(repoDir, "packages/lynx-css/recipes/progress-circle.css"), "/* manual */\n");
  runGit(repoDir, ["add", "."]);
  runGit(repoDir, ["commit", "-q", "-m", "chore: init"]);
  return repoDir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("validation-reminder Stop hook", () => {
  it("parses git status --porcelain -z output including renames and spaces", () => {
    const raw =
      " M packages/react/src/index.ts\0" +
      "?? docs/content/lynx/components/button.mdx\0" +
      "R  packages/cli/src/new name.ts\0packages/cli/src/old name.ts\0";

    expect(parsePorcelainZ(raw)).toEqual([
      "packages/react/src/index.ts",
      "docs/content/lynx/components/button.mdx",
      "packages/cli/src/new name.ts",
    ]);
  });

  it("collects validation commands for React, Lynx, and docs paths", () => {
    const feedback = collectValidationFeedback([
      "packages/lynx-react-headless/checkbox/src/index.ts",
      "packages/lynx-qvism-preset/src/recipes/checkbox.ts",
      "docs/content/lynx/components/checkbox.mdx",
    ]);

    expect(feedback.commands).toContain("bun lynx-headless:build");
    expect(feedback.commands).toContain("bun test:lynx-react");
    expect(feedback.commands).toContain("bun test packages/lynx-qvism-preset");
    expect(feedback.commands).toContain("bun docs:test");
  });

  it("blocks once on first Stop and passes when stop_hook_active is true", () => {
    const first = buildStopHookOutput({ stop_hook_active: false }, [
      "packages/react/src/button.tsx",
    ]);
    expect(first?.decision).toBe("block");
    expect(first?.reason).toContain("bun react:test");

    const second = buildStopHookOutput({ stop_hook_active: true }, [
      "packages/react/src/button.tsx",
    ]);
    expect(second).toBeNull();
  });

  it("detects live git changes and obeys stop_hook_active end-to-end", () => {
    const repoDir = initTempGitRepo();
    mkdirSync(join(repoDir, "packages/lynx-react/src"), { recursive: true });
    writeFileSync(join(repoDir, "packages/lynx-react/src/demo.tsx"), "export const x = 1;\n");

    const first = spawnSync("bash", [VALIDATION_SCRIPT], {
      input: JSON.stringify({ cwd: repoDir, stop_hook_active: false }),
      encoding: "utf-8",
    });
    expect(first.status).toBe(0);
    const parsed = JSON.parse(first.stdout) as { decision: string; reason: string };
    expect(parsed.decision).toBe("block");
    expect(parsed.reason).toContain("bun test:lynx-react");

    const second = spawnSync("bash", [VALIDATION_SCRIPT], {
      input: JSON.stringify({ cwd: repoDir, stop_hook_active: true }),
      encoding: "utf-8",
    });
    expect(second.status).toBe(0);
    expect(second.stdout.trim()).toBe("");
  });

  it("uses seconds-scale timeout in .claude/settings.json", () => {
    const settings = JSON.parse(readFileSync(SETTINGS_PATH, "utf-8")) as {
      hooks: { Stop: Array<{ hooks: Array<{ timeout?: number }> }> };
    };
    const timeout = settings.hooks.Stop[0]?.hooks[0]?.timeout;
    expect(typeof timeout).toBe("number");
    expect(timeout).toBeGreaterThan(0);
    expect(timeout).toBeLessThanOrEqual(60);
  });
});

describe("generated-files-guard PreToolUse hook", () => {
  it("blocks Edit/Write/MultiEdit on generated files in another worktree", () => {
    const mainRepo = initTempGitRepo();
    const otherWorktree = join(createTempDir("seed-hook-wt-"), "linked");
    runGit(mainRepo, ["worktree", "add", "-q", "-b", "test-wt", otherWorktree]);

    const existingGenerated = join(otherWorktree, "packages/css/vars/color.css");
    const newGenerated = join(otherWorktree, "packages/css/recipes/new-comp.css");

    for (const filePath of [existingGenerated, newGenerated]) {
      const res = spawnSync("bash", [GUARD_SCRIPT], {
        input: JSON.stringify({
          cwd: mainRepo,
          tool_name: "Write",
          tool_input: { file_path: filePath },
        }),
        encoding: "utf-8",
      });
      expect(res.status).toBe(2);
    }
  });

  it("blocks generated files even when bun is absent from PATH", () => {
    const repoDir = initTempGitRepo();
    const binDir = createTempDir("seed-hook-nobun-");
    for (const tool of ["bash", "git", "awk", "dirname", "basename", "cat", "jq", "python3"]) {
      const located = spawnSync("which", [tool], { encoding: "utf-8" }).stdout.trim();
      if (located) {
        try {
          copyFileSync(located, join(binDir, tool));
          chmodSync(join(binDir, tool), 0o755);
        } catch {
          // 일부 시스템 바이너리 복사가 불가할 경우 해당 디렉터리를 PATH에 포함
        }
      }
    }

    // bun이 없는 PATH 구성 (bun이 있는 디렉터리 제외)
    const bunPath = spawnSync("which", ["bun"], { encoding: "utf-8" }).stdout.trim();
    const bunDir = bunPath ? dirname(bunPath) : "";
    const pathWithoutBun = (process.env.PATH ?? "")
      .split(":")
      .filter((dir) => dir.length > 0 && dir !== bunDir)
      .join(":");

    const res = spawnSync("bash", [GUARD_SCRIPT], {
      input: JSON.stringify({
        cwd: repoDir,
        tool_name: "Edit",
        tool_input: { file_path: "packages/css/vars/color.css" },
      }),
      encoding: "utf-8",
      env: {
        HOME: process.env.HOME ?? "",
        PATH: pathWithoutBun || "/usr/bin:/bin",
      },
    });
    expect(res.status).toBe(2);
  });

  it("blocks Bash redirects, tee, cp, and mv targeting generated files", () => {
    const repoDir = initTempGitRepo();
    const blockedCommands = [
      "echo 'x' > packages/css/vars/color.css",
      "echo 'x' >> packages/css/vars/color.css",
      "echo 'x' | tee packages/css/vars/color.css",
      "cp tmp.css packages/css/vars/color.css",
      "cp tmp.css packages/css/vars/",
      "mv tmp.css packages/css/vars/color.css",
    ];

    for (const command of blockedCommands) {
      const res = spawnSync("bash", [GUARD_SCRIPT], {
        input: JSON.stringify({
          cwd: repoDir,
          tool_name: "Bash",
          tool_input: { command },
        }),
        encoding: "utf-8",
      });
      expect(res.status).toBe(2);
    }
  });

  it("allows manual exception files, source files, and official bun generate commands", () => {
    const repoDir = initTempGitRepo();

    const allowedInputs = [
      {
        cwd: repoDir,
        tool_name: "Edit",
        tool_input: { file_path: "packages/lynx-css/recipes/progress-circle.css" },
      },
      {
        cwd: repoDir,
        tool_name: "Bash",
        tool_input: { command: "echo '/* ok */' > packages/lynx-css/recipes/progress-circle.css" },
      },
      {
        cwd: repoDir,
        tool_name: "Bash",
        tool_input: { command: "bun generate:all" },
      },
      {
        cwd: repoDir,
        tool_name: "Edit",
        tool_input: { file_path: "packages/react/src/index.ts" },
      },
    ];

    for (const payload of allowedInputs) {
      const res = spawnSync("bash", [GUARD_SCRIPT], {
        input: JSON.stringify(payload),
        encoding: "utf-8",
      });
      expect(res.status).toBe(0);
    }
  });
});

describe("post-edit-tasks PostToolUse hook", () => {
  function setupMockBun(exitCode = 0): { binDir: string; logFile: string } {
    const binDir = createTempDir("seed-mock-bun-");
    const logFile = join(binDir, "bun.log");
    const mockBun = join(binDir, "bun");
    writeFileSync(mockBun, `#!/usr/bin/env bash\necho "$*" >> "${logFile}"\nexit ${exitCode}\n`);
    chmodSync(mockBun, 0o755);
    return { binDir, logFile };
  }

  it("runs docs:generate for docs/registry and Lynx commands for Lynx paths, exiting 0 with additionalContext", () => {
    const cases: Array<{ filePath: string; expected: string[] }> = [
      {
        filePath: "/repo/docs/registry/react/ui/button.tsx",
        expected: ["docs:generate"],
      },
      {
        filePath: "/repo/packages/lynx-qvism-preset/src/recipes/button.ts",
        expected: ["qvism:generate"],
      },
      {
        filePath: "/repo/packages/lynx-react-headless/checkbox/src/index.ts",
        expected: ["lynx-headless:build", "--filter @seed-design/lynx-react build"],
      },
      {
        filePath: "/repo/packages/lynx-react/src/index.ts",
        expected: ["--filter @seed-design/lynx-react build"],
      },
    ];

    for (const testCase of cases) {
      const { binDir, logFile } = setupMockBun(0);
      const res = spawnSync("bash", [POST_EDIT_SCRIPT], {
        input: JSON.stringify({
          tool_input: { file_path: testCase.filePath },
        }),
        encoding: "utf-8",
        env: {
          ...process.env,
          PATH: `${binDir}:${process.env.PATH ?? ""}`,
        },
      });

      expect(res.status).toBe(0);
      const logged = readFileSync(logFile, "utf-8").trim().split("\n");
      expect(logged).toEqual(testCase.expected);

      const output = JSON.parse(res.stdout) as {
        hookSpecificOutput: { hookEventName: string; additionalContext: string };
      };
      expect(output.hookSpecificOutput.hookEventName).toBe("PostToolUse");
    }
  });

  it("exits 2 when a post-edit command fails", () => {
    const { binDir } = setupMockBun(1);
    const res = spawnSync("bash", [POST_EDIT_SCRIPT], {
      input: JSON.stringify({
        tool_response: { filePath: "/repo/packages/lynx-react/src/index.ts" },
      }),
      encoding: "utf-8",
      env: {
        ...process.env,
        PATH: `${binDir}:${process.env.PATH ?? ""}`,
      },
    });
    expect(res.status).toBe(2);
  });
});

describe("local pre-commit hook in worktrees", () => {
  it("runs vp staged from a fresh worktree without node_modules or .vite-hooks/_", () => {
    const mainRepo = createTempDir("seed-precommit-main-");
    runGit(mainRepo, ["init", "-q"]);
    mkdirSync(join(mainRepo, ".vite-hooks"), { recursive: true });
    copyFileSync(PRE_COMMIT_HOOK, join(mainRepo, ".vite-hooks/pre-commit"));
    chmodSync(join(mainRepo, ".vite-hooks/pre-commit"), 0o755);
    runGit(mainRepo, ["add", ".vite-hooks/pre-commit"]);
    runGit(mainRepo, ["commit", "-q", "-m", "chore: add hook"]);
    runGit(mainRepo, ["config", "core.hooksPath", ".vite-hooks"]);

    const markerFile = join(mainRepo, "vp-invoked.log");
    mkdirSync(join(mainRepo, "node_modules/.bin"), { recursive: true });
    const fakeVp = join(mainRepo, "node_modules/.bin/vp");
    writeFileSync(fakeVp, `#!/usr/bin/env sh\necho "$*" >> "${markerFile}"\nexit 0\n`);
    chmodSync(fakeVp, 0o755);

    const freshWorktree = join(createTempDir("seed-precommit-wt-"), "wt");
    runGit(mainRepo, ["worktree", "add", "-q", "-b", "wt-branch", freshWorktree]);

    writeFileSync(join(freshWorktree, "hello.txt"), "world\n");
    runGit(freshWorktree, ["add", "hello.txt"]);
    runGit(freshWorktree, ["commit", "-q", "-m", "test: commit in fresh worktree"]);

    expect(readFileSync(markerFile, "utf-8").trim()).toBe("staged");
  });

  it("exits non-zero instead of silently skipping when vp is unavailable", () => {
    const repoDir = createTempDir("seed-precommit-novp-");
    runGit(repoDir, ["init", "-q"]);
    mkdirSync(join(repoDir, ".vite-hooks"), { recursive: true });
    copyFileSync(PRE_COMMIT_HOOK, join(repoDir, ".vite-hooks/pre-commit"));
    chmodSync(join(repoDir, ".vite-hooks/pre-commit"), 0o755);

    const res = spawnSync("sh", [join(repoDir, ".vite-hooks/pre-commit")], {
      cwd: repoDir,
      encoding: "utf-8",
      env: { PATH: "/usr/bin:/bin" },
    });
    expect(res.status).not.toBe(0);
  });
});

describe("post-edit-lint PostToolUse hook", () => {
  it("exits 2 on lint error and exits 0 on warn-only, unsupported extension, or ignored path", () => {
    const scratchDir = mkdtempSync(join(REPO_ROOT, "scripts/.tmp-lint-hook-"));
    tempDirs.push(scratchDir);

    const errorFile = join(scratchDir, "has-error.ts");
    writeFileSync(errorFile, "export function bad() {\n  debugger;\n}\n");

    const warnOnlyFile = join(scratchDir, "warn-only.ts");
    writeFileSync(warnOnlyFile, "export function ok(value: any) {\n  return value;\n}\n");

    const markdownFile = join(scratchDir, "notes.md");
    writeFileSync(markdownFile, "# Notes\n");

    const ignoredDir = join(scratchDir, "lib");
    mkdirSync(ignoredDir, { recursive: true });
    const ignoredFile = join(ignoredDir, "ignored.ts");
    writeFileSync(ignoredFile, "debugger;\n");

    const errRes = spawnSync("bash", [POST_EDIT_LINT_SCRIPT], {
      cwd: REPO_ROOT,
      input: JSON.stringify({ tool_input: { file_path: errorFile } }),
      encoding: "utf-8",
    });
    expect(errRes.status).toBe(2);
    expect(errRes.stderr.length).toBeGreaterThan(0);

    for (const filePath of [warnOnlyFile, markdownFile, ignoredFile]) {
      const okRes = spawnSync("bash", [POST_EDIT_LINT_SCRIPT], {
        cwd: REPO_ROOT,
        input: JSON.stringify({ tool_input: { file_path: filePath } }),
        encoding: "utf-8",
      });
      expect(okRes.status).toBe(0);
    }
  });
});
