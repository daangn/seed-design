import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dir, "../../..");
const vp = path.join(repoRoot, "node_modules/.bin/vp");
const pluginEntry = path.join(import.meta.dir, "index.ts");

interface LintReport {
  diagnostics: {
    filename: string;
    labels: { span: { offset: number; length: number; line: number } }[];
  }[];
  number_of_files: number;
}

/**
 * `rules/__testfixtures__/<name>/`을 `seed/<name>` 규칙 하나만 켠 임시 설정으로 실제 `vp lint`에 돌린다.
 * RuleTester는 Bun 런타임을 지원하지 않아 `bun test`에서 쓸 수 없다.
 * 진단은 `<파일>:<줄> <표시한 코드>` 문자열로, 파일·위치 순으로 돌려준다. Oxlint span offset은 UTF-8 바이트 기준이다.
 */
export function lintFixture(name: string) {
  const cwd = path.join(import.meta.dir, "rules/__testfixtures__", name);
  const configDir = mkdtempSync(path.join(os.tmpdir(), "seed-oxlint-"));
  try {
    const config = path.join(configDir, ".oxlintrc.json");
    writeFileSync(
      config,
      JSON.stringify({
        categories: { correctness: "off" },
        plugins: [],
        jsPlugins: [pluginEntry],
        rules: { [`seed/${name}`]: "error" },
      }),
    );
    const result = Bun.spawnSync([vp, "lint", "-c", config, "--format", "json", "."], { cwd });
    return toResult(cwd, parseReport(result));
  } finally {
    rmSync(configDir, { recursive: true, force: true });
  }
}

function parseReport(result: Bun.SyncSubprocess<"pipe", "pipe">): LintReport {
  const stdout = result.stdout.toString();
  try {
    return JSON.parse(stdout);
  } catch {
    throw new Error(
      `vp lint did not print a JSON report (exit ${result.exitCode}).\nstdout: ${stdout}\nstderr: ${result.stderr.toString()}`,
    );
  }
}

function toResult(cwd: string, report: LintReport) {
  const diagnostics = report.diagnostics.flatMap(({ filename, labels }) => {
    const source = readFileSync(path.join(cwd, filename));
    return labels.map(
      ({ span }) =>
        `${filename}:${span.line} ${source.subarray(span.offset, span.offset + span.length).toString("utf8")}`,
    );
  });

  return { files: report.number_of_files, diagnostics: diagnostics.sort(compareLocation) };
}

function compareLocation(a: string, b: string) {
  const [fileA, lineA] = a.split(" ")[0].split(":");
  const [fileB, lineB] = b.split(" ")[0].split(":");
  return fileA.localeCompare(fileB) || Number(lineA) - Number(lineB);
}
