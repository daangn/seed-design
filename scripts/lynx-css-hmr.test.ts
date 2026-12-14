import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const PLUGIN = "@lynx-js/css-extract-webpack-plugin";
const RELOAD_APP = "@lynx-js/webpack-dev-transport/reloadApp";

// Resolve the copy lynx-spa actually uses; this package isn't hoisted to the root.
const reactPluginDir = dirname(
  Bun.resolveSync(
    "@lynx-js/react-rsbuild-plugin",
    resolve(import.meta.dir, "../examples/lynx-spa"),
  ),
);
const resolvePlugin = (subpath: string) => Bun.resolveSync(`${PLUGIN}/${subpath}`, reactPluginDir);
const runtimeSource = readFileSync(resolvePlugin("runtime/hotModuleReplacement.cjs"), "utf8");

interface Scenario {
  fetcher: string | undefined;
  chunkEntries: Record<string, string>;
  updates: [chunkName: string, path: string][];
}

function runCssUpdate({ fetcher, chunkEntries, updates }: Scenario, times = 1) {
  const reloads: number[] = [];
  const dispatched: { entry: string }[] = [];
  const lynx = {
    __chunk_entries__: chunkEntries,
    requireModuleAsync: (_path: string, callback: (error: null, ret: object) => void) =>
      callback(null, { content: "css", deps: [] }),
    getCoreContext: () => ({
      dispatchEvent: (event: { data: { entry: string } }) => dispatched.push(event.data),
    }),
  };
  const fakeRequire = (id: string) => {
    if (id !== RELOAD_APP) throw new Error(`unexpected require: ${id}`);

    return { reloadPage: () => reloads.push(1) };
  };
  const module = {
    exports: {} as (moduleId: string, options: unknown, cssId?: number) => () => void,
  };
  new Function(
    "module",
    "require",
    "__webpack_require__",
    "lynx",
    "__LAZY_BUNDLE_FETCHER__",
    "setTimeout",
    "clearTimeout",
    runtimeSource,
  )(
    module,
    fakeRequire,
    { cssHotUpdateList: updates, p: "/" },
    lynx,
    fetcher,
    (callback: () => void) => callback(),
    () => {},
  );

  const update = module.exports("module", {}, 1);
  for (let index = 0; index < times; index++) update();

  return { reloads: reloads.length, entries: dispatched.map((data) => data.entry) };
}

describe("css-extract-webpack-plugin FetchBundle CSS HMR patch", () => {
  test("is registered for the installed plugin version", () => {
    const { version } = JSON.parse(readFileSync(resolvePlugin("package.json"), "utf8"));
    const { patchedDependencies } = JSON.parse(
      readFileSync(resolve(import.meta.dir, "../package.json"), "utf8"),
    );

    expect(Object.keys(patchedDependencies).filter((key) => key.startsWith(`${PLUGIN}@`))).toEqual([
      `${PLUGIN}@${version}`,
    ]);
  });

  test("reloads the Card once instead of replacing a FetchBundle lazy bundle's CSS", () => {
    const result = runCssUpdate(
      {
        fetcher: "FetchBundle",
        chunkEntries: { main: "__Card__", "lazy-example": "http://host/lazy.bundle" },
        updates: [
          ["main", "main.css.hot-update.json"],
          ["lazy-example", "lazy.css.hot-update.json"],
        ],
      },
      2,
    );

    expect(result).toEqual({ reloads: 1, entries: [] });
  });

  test("keeps CSS HMR when only the main entry changed", () => {
    const result = runCssUpdate({
      fetcher: "FetchBundle",
      chunkEntries: { main: "__Card__" },
      updates: [
        ["main", "main.css.hot-update.json"],
        ["not-loaded", "not-loaded.css.hot-update.json"],
      ],
    });

    expect(result).toEqual({ reloads: 0, entries: ["__Card__"] });
  });

  test("keeps CSS HMR for QueryComponent lazy bundles", () => {
    const result = runCssUpdate({
      fetcher: "QueryComponent",
      chunkEntries: { "lazy-example": "http://host/lazy.bundle" },
      updates: [["lazy-example", "lazy.css.hot-update.json"]],
    });

    expect(result).toEqual({ reloads: 0, entries: ["http://host/lazy.bundle"] });
  });
});
