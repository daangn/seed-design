#!/usr/bin/env bun
import { existsSync, readFileSync } from "fs";
import { dirname, join } from "path";

interface PostToolUseInput {
  tool_response?: { filePath?: string };
}

const input: PostToolUseInput = JSON.parse(readFileSync(0, "utf-8"));
const filePath = input.tool_response?.filePath ?? "";

const executedCommands: string[] = [];

// On failure, forward output to stderr and exit 2 so Claude sees the error.
function run(...command: string[]) {
  const result = Bun.spawnSync(command, { stdout: "pipe", stderr: "pipe" });
  if (result.exitCode !== 0) {
    process.stderr.write(result.stdout.toString() + result.stderr.toString());
    process.exit(2);
  }
  executedCommands.push(command.join(" "));
}

if (filePath === "AGENTS.md" || filePath.endsWith("/AGENTS.md")) {
  const rootResult = Bun.spawnSync([
    "git",
    "-C",
    dirname(filePath),
    "rev-parse",
    "--show-toplevel",
  ]);
  const checkoutRoot = rootResult.exitCode === 0 ? rootResult.stdout.toString().trim() : "";
  const checkScript = join(checkoutRoot, "scripts/check-agents-md.ts");
  if (checkoutRoot && existsSync(checkScript)) {
    run("bun", checkScript, filePath);
    const lineCount = (readFileSync(filePath, "utf-8").match(/\n/g) ?? []).length;
    console.log(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PostToolUse",
          additionalContext: `AGENTS.md mechanical checks passed (${filePath}, ${lineCount} lines). Self-review before moving on:\n- Keep only rules valid for the current codebase\n- Remove past history, verbose background, and generic advice\n- Avoid duplicating parent AGENTS.md, ARCHITECTURE.md, or TECH.md`,
        },
      }),
    );
  }
  process.exit(0);
}

if (filePath.includes("docs/registry/")) {
  run("bun", "--filter", "@seed-design/docs", "generate:registry");
}

if (filePath.includes("packages/rootage/")) {
  run("bun", "rootage:generate");
  run("bun", "qvism:generate");
} else if (filePath.includes("packages/qvism-preset/")) {
  run("bun", "qvism:generate");
} else if (filePath.includes("packages/react-headless/")) {
  run("bun", "headless:build");
  run("bun", "--filter", "@seed-design/react", "build");
} else if (filePath.includes("packages/react/")) {
  run("bun", "--filter", "@seed-design/react", "build");
} else if (filePath.includes("packages/figma/")) {
  run("bun", "--filter", "@seed-design/figma", "build");
} else if (filePath.includes("packages/cli/")) {
  run("bun", "--filter", "@seed-design/cli", "build");
} else if (filePath.includes("packages/stackflow/")) {
  run("bun", "--filter", "@seed-design/stackflow", "build");
}

if (filePath.includes("ecosystem/rootage/")) {
  run("bun", "--filter", "@seed-design/rootage-core", "build");
  run("bun", "--filter", "@seed-design/rootage-cli", "build");
} else if (filePath.includes("ecosystem/qvism/")) {
  run("bun", "--filter", "@seed-design/qvism-core", "build");
  run("bun", "--filter", "@seed-design/qvism-cli", "build");
}

// Report back to Claude only when a command ran.
if (executedCommands.length > 0) {
  console.error("✓ All tasks completed successfully:");
  for (const command of executedCommands) console.error(`  - ${command}`);
  process.exit(2);
}
