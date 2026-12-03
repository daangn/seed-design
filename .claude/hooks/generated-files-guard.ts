#!/usr/bin/env bun
import { execFileSync } from "child_process";
import { readFileSync } from "fs";

interface ToolUseInput {
  session_id: string;
  cwd: string;
  tool_name: string;
  tool_input: {
    filePath?: string;
    path?: string;
    file_path?: string;
    [key: string]: unknown;
  };
}

/**
 * .gitattributes linguist-generated is the single source of truth for generated files,
 * so path patterns are not repeated here. check-attr is pure pattern matching and
 * also answers for files that do not exist yet.
 */
function isGenerated(cwd: string, filePath: string): boolean {
  const output = execFileSync("git", ["check-attr", "linguist-generated", "--", filePath], {
    cwd,
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  return output.trimEnd().endsWith(": set");
}

// Only what .gitattributes cannot answer: which command regenerates the file.
function regenerateCommand(filePath: string): string {
  if (/(^|\/)(lib|dist)\//.test(filePath)) return "bun packages:build";
  if (/(^|\/)docs\//.test(filePath)) return "bun --filter @seed-design/docs generate:all";
  return "bun generate:all";
}

try {
  const input: ToolUseInput = JSON.parse(readFileSync(0, "utf-8"));

  const isWriteTool = ["Write", "Edit", "MultiEdit"].includes(input.tool_name);
  if (!isWriteTool) {
    process.exit(0);
  }

  const filePath = input.tool_input.filePath || input.tool_input.path || input.tool_input.file_path;
  if (typeof filePath !== "string" || filePath.length === 0) {
    process.exit(0);
  } else if (isGenerated(input.cwd, filePath)) {
    const message = `
Blocked: editing a generated file.

File:
  ${filePath}

.gitattributes marks this path as linguist-generated.
Edit the source file instead of this file.
See "생성 파이프라인" in ARCHITECTURE.md for sources and generation commands.

Regenerate with:
  $ ${regenerateCommand(filePath)}

If this file is not generated, fix .gitattributes.
`;

    console.error(message);
    process.exit(2);
  }
} catch {
  // Fail open so a hook error never blocks the edit.
}
