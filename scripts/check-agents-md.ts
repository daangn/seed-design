import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, normalize, relative, resolve } from "node:path";
import { Glob } from "bun";

const REPO_ROOT = realpathSync(resolve(import.meta.dir, ".."));
const DEPRECATED_HEADINGS = new Set([
  "## 디렉토리 개요",
  "## 파일 작성 컨벤션",
  "## 코드 작성 컨벤션",
]);
const IGNORED_BUN_SUBCOMMANDS = new Set([
  "test",
  "add",
  "install",
  "run",
  "vp",
  "x",
  "exec",
  "check",
  "remove",
  "update",
  "outdated",
  "pm",
  "link",
  "unlink",
  "--cwd",
]);

interface PackageInfo {
  dir: string;
  scripts: Record<string, string>;
}

interface WorkspaceIndex {
  byName: Map<string, PackageInfo>;
  byDir: Map<string, PackageInfo>;
  rootScripts: Record<string, string>;
}

interface Violation {
  file: string;
  line: number;
  rule: string;
  message: string;
}

function isExcludedPath(relPath: string): boolean {
  return (
    relPath.startsWith("worktrees/") ||
    relPath.includes("/worktrees/") ||
    relPath.startsWith(".claude/worktrees/") ||
    relPath.includes("node_modules/")
  );
}

function loadWorkspaceIndex(): WorkspaceIndex {
  const byName = new Map<string, PackageInfo>();
  const byDir = new Map<string, PackageInfo>();
  const glob = new Glob("**/package.json");

  for (const match of glob.scanSync({ cwd: REPO_ROOT, dot: true })) {
    if (isExcludedPath(match) || match.startsWith(".claude/")) continue;
    const absPath = resolve(REPO_ROOT, match);
    try {
      const parsed = JSON.parse(readFileSync(absPath, "utf-8")) as {
        name?: string;
        scripts?: Record<string, string>;
      };
      const dir = dirname(match);
      const info: PackageInfo = {
        dir,
        scripts: parsed.scripts ?? {},
      };
      byDir.set(dir, info);
      if (parsed.name) {
        byName.set(parsed.name, info);
      }
    } catch {
      // Ignore malformed package.json outside workspace scope
    }
  }

  return {
    byName,
    byDir,
    rootScripts: byDir.get(".")?.scripts ?? {},
  };
}

function stripQuotedText(line: string): string {
  return line
    .replace(/`[^`]*`/g, "")
    .replace(/"[^"]*"/g, "")
    .replace(/'[^']*'/g, "")
    .replace(/“[^”]*”/g, "")
    .replace(/「[^」]*」/g, "");
}

function checkFile(absPath: string, workspace: WorkspaceIndex): Violation[] {
  const relPath = relative(REPO_ROOT, absPath).replaceAll("\\", "/");
  const relDir = dirname(relPath);
  const isRoot = relPath === "AGENTS.md";
  const content = readFileSync(absPath, "utf-8");
  const lines = content.split(/\r?\n/);
  const violations: Violation[] = [];

  // 1. No YAML frontmatter
  if (lines[0]?.trim() === "---") {
    violations.push({
      file: relPath,
      line: 1,
      rule: "no-frontmatter",
      message: "Remove YAML frontmatter from AGENTS.md.",
    });
  }

  // 2. Non-root title must be `# <relative-dir>`
  if (!isRoot) {
    const expectedTitle = `# ${relDir}`;
    if (lines[0]?.trim() !== expectedTitle) {
      violations.push({
        file: relPath,
        line: 1,
        rule: "title-format",
        message: `Expected H1 title \`${expectedTitle}\`, got \`${lines[0] ?? ""}\`.`,
      });
    }
  }

  let openFence: { char: string; length: number } | null = null;
  const h2Headings: Array<{ line: number; text: string }> = [];

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNum = idx + 1;
    const line = lines[idx];

    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (fenceMatch) {
      const fence = fenceMatch[1];
      const trailing = fenceMatch[2].trim();
      if (!openFence) {
        if (fence[0] !== "`" || !trailing.includes("`")) {
          openFence = { char: fence[0], length: fence.length };
          continue;
        }
      } else if (
        fence[0] === openFence.char &&
        fence.length >= openFence.length &&
        trailing === ""
      ) {
        openFence = null;
        continue;
      }
    }
    if (openFence) continue;

    // Collect H2 headings
    if (line.startsWith("## ")) {
      const heading = line.trim();
      h2Headings.push({ line: lineNum, text: heading });
      if (DEPRECATED_HEADINGS.has(heading)) {
        violations.push({
          file: relPath,
          line: lineNum,
          rule: "deprecated-heading",
          message: `Deprecated heading \`${heading}\`. Use \`## 검증\`, \`## 규칙\`, or \`## 작업 절차\`.`,
        });
      }
    }

    // 3. No Markdown tables
    if (/^\s*\|.*\|\s*$/.test(line)) {
      violations.push({
        file: relPath,
        line: lineNum,
        rule: "no-table",
        message: "Use a short bullet list instead of a Markdown table.",
      });
    }

    // 4. No 합니다체 outside quotes and inline code
    const unquoted = stripQuotedText(line);
    if (/(?:합니다|습니다|세요|됩니다|바랍니다)(?:[.\s,)]|$)/.test(unquoted)) {
      violations.push({
        file: relPath,
        line: lineNum,
        rule: "plain-style",
        message: "Use plain declarative Korean (한다체) instead of polite style (합니다체).",
      });
    }

    // 5. Broken relative Markdown links (outside inline code)
    const lineWithoutInlineCode = line.replace(/(`+)[\s\S]*?\1/g, "_");
    for (const match of lineWithoutInlineCode.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
      const rawDestination = match[1].trim();
      const rawTarget = rawDestination.startsWith("<")
        ? rawDestination.slice(1, rawDestination.indexOf(">"))
        : rawDestination.split(/\s+/)[0];
      if (
        !rawTarget ||
        rawTarget.startsWith("http://") ||
        rawTarget.startsWith("https://") ||
        rawTarget.startsWith("#") ||
        rawTarget.startsWith("mailto:")
      ) {
        continue;
      }
      const targetPath = rawTarget.split("#")[0];
      if (!targetPath) continue;
      const resolved = resolve(REPO_ROOT, normalize(`${relDir}/${targetPath}`));
      if (!existsSync(resolved)) {
        violations.push({
          file: relPath,
          line: lineNum,
          rule: "broken-link",
          message: `Broken relative link target: \`${rawTarget}\`.`,
        });
      }
    }

    // 6. Verify `bun ...` commands in inline code
    for (const codeMatch of line.matchAll(/`([^`]*\bbun\b[^`]*)`/g)) {
      const parts = codeMatch[1].split(/\s*&&\s*/);
      for (const rawPart of parts) {
        const part = rawPart.trim();
        if (!part.startsWith("bun ")) continue;

        const filterMatch = part.match(
          /^bun\s+(?:run\s+)?--filter\s+['"]?([^\s'"]+)['"]?\s+([^\s]+)/,
        );
        if (filterMatch) {
          const [, pkgFilter, scriptName] = filterMatch;
          if (pkgFilter.includes("*") || pkgFilter.includes("<") || scriptName.includes("<")) {
            continue;
          }
          const pkg = workspace.byName.get(pkgFilter);
          if (!pkg) {
            violations.push({
              file: relPath,
              line: lineNum,
              rule: "missing-package",
              message: `Unknown workspace package \`${pkgFilter}\` in \`${part}\`.`,
            });
          } else if (!(scriptName in pkg.scripts)) {
            violations.push({
              file: relPath,
              line: lineNum,
              rule: "missing-script",
              message: `Script \`${scriptName}\` not found in \`${pkgFilter}\` (\`${part}\`).`,
            });
          }
          continue;
        }

        const subMatch = part.match(/^bun\s+(?:run\s+)?([^\s]+)/);
        if (!subMatch) continue;
        const sub = subMatch[1];
        if (IGNORED_BUN_SUBCOMMANDS.has(sub) || sub.startsWith("<") || sub.startsWith("-")) {
          continue;
        }
        if (sub.endsWith(".ts") || sub.endsWith(".js") || sub.endsWith(".mjs")) {
          const fromRoot = resolve(REPO_ROOT, sub);
          const fromDir = resolve(REPO_ROOT, relDir, sub);
          if (!existsSync(fromRoot) && !existsSync(fromDir)) {
            violations.push({
              file: relPath,
              line: lineNum,
              rule: "missing-script-file",
              message: `Script file not found: \`${sub}\` in \`${part}\`.`,
            });
          }
          continue;
        }
        const localScripts = workspace.byDir.get(relDir)?.scripts ?? {};
        if (!(sub in workspace.rootScripts) && !(sub in localScripts)) {
          violations.push({
            file: relPath,
            line: lineNum,
            rule: "missing-root-script",
            message: `Script \`${sub}\` not found in root or local package.json (\`${part}\`).`,
          });
        }
      }
    }
  }

  // 7. `## 검증` must be first H2 heading in non-root AGENTS.md
  if (!isRoot) {
    const verifyHeading = h2Headings.find((h) => h.text === "## 검증");
    if (verifyHeading && h2Headings[0]?.text !== "## 검증") {
      violations.push({
        file: relPath,
        line: verifyHeading.line,
        rule: "verify-first",
        message: "`## 검증` must be the first `##` section.",
      });
    }
  }

  return violations;
}

function collectTargets(args: string[]): string[] {
  if (args.length > 0) {
    const resolved: string[] = [];
    for (const arg of args) {
      const absPath = resolve(process.cwd(), arg);
      if (!existsSync(absPath)) {
        console.error(`Target file not found: ${arg}`);
        process.exit(1);
      }
      const realPath = realpathSync(absPath);
      const relPath = relative(REPO_ROOT, realPath).replaceAll("\\", "/");
      if (!isExcludedPath(relPath)) {
        resolved.push(realPath);
      }
    }
    return resolved;
  }

  const glob = new Glob("**/AGENTS.md");
  const files: string[] = [];
  for (const match of glob.scanSync({ cwd: REPO_ROOT, dot: true })) {
    if (isExcludedPath(match)) continue;
    files.push(resolve(REPO_ROOT, match));
  }
  return files.sort();
}

const workspace = loadWorkspaceIndex();
const targets = collectTargets(process.argv.slice(2));
const allViolations: Violation[] = [];

for (const file of targets) {
  allViolations.push(...checkFile(file, workspace));
}

if (allViolations.length > 0) {
  for (const v of allViolations) {
    console.error(`${v.file}:${v.line} [${v.rule}] ${v.message}`);
  }
  console.error(`\nFound ${allViolations.length} AGENTS.md violation(s).`);
  process.exit(1);
}

console.log(`Checked ${targets.length} AGENTS.md file(s): 0 violations.`);
