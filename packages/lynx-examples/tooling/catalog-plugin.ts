import { dirname, resolve } from "node:path";
import { rspack } from "@lynx-js/rspeedy";
import type { RsbuildPlugin, Rspack } from "@lynx-js/rspeedy";
import { discoverLynxExamples, type LynxExampleEntry } from "./discovery.js";
import { EXAMPLES_DIRECTORY, LYNX_REGISTRY_UI_DIRECTORY, PACKAGE_DIRECTORY } from "./paths.js";

const PLUGIN_NAME = "seed-lynx-examples-catalog";
/** 디스크에 없는 가상 module이다. 같은 디렉터리의 `contract.ts`를 상대 경로로 import한다. */
const VIRTUAL_CATALOG_MODULE = resolve(PACKAGE_DIRECTORY, "src/catalog.ts");
const VIRTUAL_CATALOG_REQUEST = "lynx-examples-catalog";

export function createCatalogModule(entries: LynxExampleEntry[]): string {
  const items = [...entries]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((entry) => {
      const [component, scenario] = entry.entryKey.split("/");
      return [
        "  {",
        `    id: ${JSON.stringify(entry.id)},`,
        `    component: ${JSON.stringify(component)},`,
        `    scenario: ${JSON.stringify(scenario)},`,
        `    load: () => import(${JSON.stringify(entry.sourcePath)}),`,
        "  },",
      ].join("\n");
    });

  return [
    'import type { LynxPlaygroundExample } from "./contract";',
    "",
    "export const examples = [",
    ...items,
    "] as const satisfies readonly LynxPlaygroundExample[];",
    "",
  ].join("\n");
}

/**
 * Lynx 예제 catalog를 `lynx-examples-catalog` 가상 module로 제공하고, 예제의 `@/components/ui` import를 registry로 연결한다.
 * watch 중에 예제가 추가·삭제되면 catalog를 다시 만든다.
 */
export async function pluginLynxExamples(): Promise<RsbuildPlugin> {
  const initialEntries = await discoverLynxExamples();
  const initialCatalogSource = createCatalogModule(initialEntries);

  return {
    name: PLUGIN_NAME,
    setup(api) {
      api.modifyRspackConfig((config) => {
        let currentEntries = initialEntries;
        let currentCatalogSource = initialCatalogSource;
        const virtualModules = new rspack.experiments.VirtualModulesPlugin({
          [VIRTUAL_CATALOG_MODULE]: currentCatalogSource,
        });
        let virtualModulesReady = false;

        config.resolve ??= {};
        if (!config.resolve.alias) config.resolve.alias = {};
        config.resolve.alias[VIRTUAL_CATALOG_REQUEST] = VIRTUAL_CATALOG_MODULE;
        config.resolve.alias["@/components/ui"] = LYNX_REGISTRY_UI_DIRECTORY;

        config.plugins ??= [];
        config.plugins.push(virtualModules, {
          apply(compiler: Rspack.Compiler) {
            compiler.hooks.thisCompilation.tap(PLUGIN_NAME, (compilation) => {
              virtualModulesReady = true;
              compilation.contextDependencies.add(EXAMPLES_DIRECTORY);
              for (const entry of currentEntries) {
                compilation.contextDependencies.add(dirname(entry.sourcePath));
              }
            });

            compiler.hooks.watchRun.tapPromise(PLUGIN_NAME, async () => {
              if (!virtualModulesReady) return;

              const nextEntries = await discoverLynxExamples();
              const nextCatalogSource = createCatalogModule(nextEntries);
              currentEntries = nextEntries;
              if (nextCatalogSource === currentCatalogSource) return;

              currentCatalogSource = nextCatalogSource;
              virtualModules.writeModule(VIRTUAL_CATALOG_MODULE, currentCatalogSource);
              compiler.modifiedFiles = new Set([
                ...(compiler.modifiedFiles ?? []),
                VIRTUAL_CATALOG_MODULE,
              ]);
            });
          },
        });
      });
    },
  };
}
