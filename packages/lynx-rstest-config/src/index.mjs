import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { pluginReactLynx } from "@lynx-js/react-rsbuild-plugin";
import { defineConfig } from "@rstest/core";

const setupFile = fileURLToPath(new URL("./setup.mjs", import.meta.url));

function resolvePreactAliases(lynxReactDir) {
  const reactRequire = createRequire(path.join(lynxReactDir, "package.json"));
  const preactPkgPath = reactRequire.resolve("preact/package.json");
  const preactDir = path.dirname(preactPkgPath);
  const preactPkg = reactRequire(preactPkgPath);
  const aliases = {};
  for (const key of Object.keys(preactPkg.exports ?? {})) {
    const name = path.posix.join("preact", key);
    try {
      const resolved = reactRequire.resolve(name, { paths: [preactDir, lynxReactDir] });
      aliases[`${name}$`] = resolved.replace(/\.js$/, ".mjs");
    } catch {
      // package.json 등 모듈이 아닌 export는 건너뛴다.
    }
  }
  return aliases;
}

// `include`: 테스트 파일 glob. 기본은 대상 옆 `src/**/*.test.{ts,tsx}`다.
export async function createLynxRstestConfig({
  include = ["src/**/*.test.{ts,tsx}"],
  ...overrides
} = {}) {
  // 호출 패키지(cwd) 기준으로 @lynx-js/react를 해석해 setupFiles와 테스트가 같은 인스턴스를 쓰게 한다.
  const cwdRequire = createRequire(path.resolve("package.json"));
  const lynxReactDir = path.dirname(cwdRequire.resolve("@lynx-js/react/package.json"));
  const rstestConfigPath = cwdRequire.resolve("@lynx-js/react/testing-library/rstest-config");
  const { withDefaultConfig } = await import(pathToFileURL(rstestConfigPath).href);
  const preactAliases = resolvePreactAliases(lynxReactDir);

  return defineConfig({
    extends: withDefaultConfig({
      modifyRstestConfig(config) {
        return {
          ...config,
          include,
          plugins: [...(config.plugins ?? []), pluginReactLynx({ globalPropsMode: "event" })],
          resolve: {
            ...config.resolve,
            alias: {
              ...preactAliases,
              ...config.resolve?.alias,
            },
          },
          setupFiles: [...(config.setupFiles ?? []), setupFile],
        };
      },
    }),
    ...overrides,
  });
}
