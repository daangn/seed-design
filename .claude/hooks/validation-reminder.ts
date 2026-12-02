import { execFileSync } from "child_process";
import { readFileSync } from "fs";

export interface StopInput {
  session_id?: string;
  cwd?: string;
  stop_hook_active?: boolean;
  hook_event_name?: string;
}

export interface StopHookOutput {
  decision: "block";
  reason: string;
}

interface ValidationRule {
  patterns: RegExp[];
  commands: string[];
  checklist?: string[];
}

const VALIDATION_RULES: Record<string, ValidationRule> = {
  reactHeadless: {
    patterns: [/^packages\/react-headless\//],
    commands: ["bun utils:build && bun headless:build", "bun headless:test"],
    checklist: [
      "Headless 컴포넌트에 스타일 로직이 포함되지 않았나요?",
      "data-attributes가 올바르게 정의되었나요? (data-checked, data-disabled 등)",
      "ref 전달이 필요한 곳에 올바르게 적용되었나요?",
    ],
  },
  react: {
    patterns: [/^packages\/react\//],
    commands: ["bun react:test"],
  },
  lynxHeadless: {
    patterns: [/^packages\/lynx-react-headless\//],
    commands: ["bun lynx-headless:build", "bun test:lynx-react"],
    checklist: [
      "Lynx Headless 컴포넌트에 스타일 로직이 포함되지 않았나요?",
      "Lynx 스레드 directive 및 런타임 제약(packages/lynx-react/AGENTS.md)을 준수했나요?",
    ],
  },
  lynxReact: {
    patterns: [/^packages\/lynx-react\//],
    commands: ["bun test:lynx-react"],
    checklist: [
      "Lynx intrinsic tag·children·ref 규칙(packages/lynx-react/AGENTS.md)을 확인했나요?",
    ],
  },
  rootage: {
    patterns: [/^packages\/rootage\//, /^ecosystem\/rootage\//],
    commands: ["bun rootage:test"],
  },
  qvism: {
    patterns: [/^ecosystem\/qvism\//],
    commands: ["bun test ecosystem/qvism"],
  },
  qvismPreset: {
    patterns: [/^packages\/qvism-preset\//],
    commands: ["bun test packages/qvism-preset"],
  },
  lynxQvismPreset: {
    patterns: [/^packages\/lynx-qvism-preset\//],
    commands: ["bun test packages/lynx-qvism-preset"],
  },
  cli: {
    patterns: [/^packages\/cli\//],
    commands: ["bun test packages/cli"],
  },
  extractApiSurface: {
    patterns: [/^tools\/extract-api-surface\//],
    commands: [
      "bun --filter @seed-design/extract-api-surface test && bun --filter @seed-design/extract-api-surface typecheck",
    ],
  },
  githubScripts: {
    patterns: [
      /^\.github\/scripts\/(build-api-surface-diff-comment|list-public-packages|list-snapshot-packages)\.ts$/,
    ],
    commands: [
      "bun test ./.github/scripts/build-api-surface-diff-comment.test.ts ./.github/scripts/list-public-packages.test.ts ./.github/scripts/list-snapshot-packages.test.ts",
    ],
  },
  docs: {
    patterns: [/^docs\//],
    commands: ["bun docs:test"],
  },
  reactDocs: {
    patterns: [/^docs\/content\/react\/components\/.*\.mdx$/, /^docs\/examples\/react\/.*\.tsx$/],
    commands: [],
    checklist: [
      "ComponentExample 래퍼가 누락되지 않았나요?",
      "Import 경로가 올바른가요? (@/components/ui vs @seed-design/react)",
      "doc-gen:file 경로가 정확한가요?",
    ],
  },
  lynxDocs: {
    patterns: [/^docs\/content\/lynx\/components\/.*\.mdx$/, /^docs\/examples\/lynx\/.*\.tsx$/],
    commands: [],
    checklist: ["Lynx 문서 예제 타입 검사(`bun docs:test`)가 통과하나요?"],
  },
  guidelines: {
    patterns: [
      /^docs\/content\/(docs\/)?components\/.*\.mdx$/,
      /^packages\/rootage\/components\/.*\.yaml$/,
    ],
    commands: [],
    checklist: [
      "ComponentSpecBlock의 id가 Rootage metadata.id와 일치하나요?",
      "Props 테이블이 Rootage YAML 정의와 일치하나요?",
      "이미지 경로가 .webp 형식인가요?",
    ],
  },
};

/**
 * `git status --porcelain -z` 출력을 파일 경로 목록으로 파싱한다.
 * rename/copy(R/C) 항목은 새 경로 뒤에 원본 경로가 한 번 더 나오므로 건너뛴다.
 */
export function parsePorcelainZ(output: string): string[] {
  if (output.length === 0) return [];

  const tokens = output.split("\0");
  const files: string[] = [];

  for (let i = 0; i < tokens.length; i += 1) {
    const entry = tokens[i];
    if (!entry || entry.length < 4) continue;

    const status = entry.slice(0, 2);
    const filePath = entry.slice(3);
    if (filePath.length > 0) {
      files.push(filePath);
    }

    if (status.includes("R") || status.includes("C")) {
      i += 1;
    }
  }

  return files;
}

export function getChangedFiles(cwd: string): string[] {
  const output = execFileSync("git", ["status", "--porcelain", "--untracked-files=all", "-z"], {
    cwd,
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  return parsePorcelainZ(output);
}

export function collectValidationFeedback(files: string[]): {
  commands: string[];
  checklist: string[];
} {
  const commands = new Set<string>();
  const checklist = new Set<string>();

  for (const file of files) {
    const normalized = file.replace(/\\/g, "/");
    for (const rule of Object.values(VALIDATION_RULES)) {
      if (!rule.patterns.some((pattern) => pattern.test(normalized))) continue;

      for (const command of rule.commands) {
        commands.add(command);
      }
      for (const item of rule.checklist ?? []) {
        checklist.add(item);
      }
    }
  }

  return {
    commands: Array.from(commands),
    checklist: Array.from(checklist),
  };
}

export function buildStopHookOutput(
  input: StopInput,
  changedFiles: string[],
): StopHookOutput | null {
  if (input.stop_hook_active) return null;
  if (changedFiles.length === 0) return null;

  const { commands, checklist } = collectValidationFeedback(changedFiles);
  if (commands.length === 0 && checklist.length === 0) return null;

  const lines: string[] = ["작업 완료 전 변경 경로에 대한 검증을 확인하세요."];

  if (commands.length > 0) {
    lines.push("", "권장 검증 명령:");
    for (const command of commands) {
      lines.push(`- \`${command}\``);
    }
  }

  if (checklist.length > 0) {
    lines.push("", "품질 체크리스트:");
    for (const item of checklist) {
      lines.push(`- ${item}`);
    }
  }

  lines.push("", "이미 검증을 마쳤거나 실행 검증이 불필요한 변경이라면 그대로 마무리하세요.");

  return {
    decision: "block",
    reason: lines.join("\n"),
  };
}

if (import.meta.main) {
  try {
    const raw = readFileSync(0, "utf-8").trim();
    const input: StopInput = raw.length > 0 ? (JSON.parse(raw) as StopInput) : {};

    if (input.stop_hook_active) {
      process.exit(0);
    }

    const cwd = typeof input.cwd === "string" && input.cwd.length > 0 ? input.cwd : process.cwd();
    const changedFiles = getChangedFiles(cwd);
    const output = buildStopHookOutput(input, changedFiles);

    if (output) {
      console.log(JSON.stringify(output));
    }
  } catch {
    // Stop hook 실패가 에이전트 종료를 영구 차단하지 않도록 비차단 처리
  }
}
