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
      // Skip exports that are not modules, such as package.json.
    }
  }

  return aliases;
}

// `include`: test file globs. Defaults to `src/**/*.test.{ts,tsx}` next to the code under test.
export async function createLynxRstestConfig({
  include = ["src/**/*.test.{ts,tsx}"],
  ...overrides
} = {}) {
  // Resolve @lynx-js/react from the calling package (cwd) so setupFiles and tests share one instance.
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
