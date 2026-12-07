import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig, mergeConfig } from "vitest/config";

// 렌더 스냅숏은 개발 버전에서 잰 값으로 고정하고, 다른 버전(peer 하한 matrix 포함)에서는 비교하지 않는다.
// 저장소의 개발 버전(루트 `renovate.json`이 `<0.126.0`으로 묶는다)을 바꾸면 이 값도 함께 바꾸고 스냅숏을 다시 잰다.
const MEASURED_LYNX_REACT_MINOR = "0.125";

// 테스트를 실행하는 패키지(cwd)에 설치된 버전을 읽는다.
function isMeasuredVersion() {
  const { version } = createRequire(path.resolve("package.json"))("@lynx-js/react/package.json");
  return version.startsWith(`${MEASURED_LYNX_REACT_MINOR}.`);
}

// peer 하한(0.117)에는 testing-library/plugins export가 없어 deprecated된 vitest-config를 쓴다.
async function createTestingLibraryConfig() {
  try {
    const { vitestTestingLibraryPlugin } = await import("@lynx-js/react/testing-library/plugins");
    return { plugins: [vitestTestingLibraryPlugin()] };
  } catch (error) {
    if (error?.code !== "ERR_PACKAGE_PATH_NOT_EXPORTED") throw error;

    const { createVitestConfig } = await import("@lynx-js/react/testing-library/vitest-config");
    return createVitestConfig();
  }
}

// `include`: 테스트 파일 glob. 기본은 대상 옆 `src/**/*.test.{ts,tsx}`다.
export async function createLynxVitestConfig({ include = ["src/**/*.test.{ts,tsx}"] } = {}) {
  const measured = isMeasuredVersion();
  return mergeConfig(
    await createTestingLibraryConfig(),
    defineConfig({
      test: {
        include,
        setupFiles: [fileURLToPath(new URL("./setup.mjs", import.meta.url))],
        // `renders.mjs`가 같은 판정으로 렌더 스냅숏 비교 여부를 정한다.
        provide: { seedLynxMeasuredVersion: measured },
        // 비교하지 않는 버전에서는 렌더 스냅숏이 obsolete로 남는다. CI 기본값 "none"은 이를 실패로 보므로 "new"로 둔다.
        // "new"는 obsolete 항목을 지우지 않아 커밋된 스냅숏이 그대로 남는다.
        ...(measured ? {} : { update: "new" }),
        // 기본 module cache는 workspace 루트 하나를 공유해 패키지를 병렬 실행하면 서로 지운다.
        fsModuleCachePath: path.resolve("node_modules/.vitest-cache"),
      },
      optimizeDeps: {
        exclude: [
          "@lynx-js/react",
          "@lynx-js/react/testing-library",
          "preact",
          "preact/hooks",
          "preact/compat",
        ],
      },
      ssr: {
        noExternal: [
          "@lynx-js/react",
          "@lynx-js/gesture-runtime",
          "preact",
          "@lynx-js/internal-preact",
        ],
      },
    }),
  );
}
