import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const LYNX_MANIFEST_SCHEMA_VERSION = 1 as const;
export const LYNX_E2E_MANIFEST_SCHEMA_VERSION = 1 as const;
export const LYNX_E2E_MANIFEST_FILENAME = "e2e-manifest.json";
export const LYNX_CACHE_SCHEMA_VERSION = 2 as const;
export const LYNX_WEB_CORE_STYLES_FILENAME = "web-core.css";
const SCRIPT_DIRECTORY = dirname(fileURLToPath(import.meta.url));

export const DOCS_DIRECTORY = resolve(SCRIPT_DIRECTORY, "../..");
export const REPOSITORY_DIRECTORY = resolve(DOCS_DIRECTORY, "..");
/** 문서 게시 bundle의 호스트. 예제 entry마다 virtual module이 import한다. */
export const STANDALONE_MODULE = resolve(DOCS_DIRECTORY, "lynx-host/standalone.tsx");
export const STAGING_DIRECTORY = resolve(DOCS_DIRECTORY, ".cache/lynx-rspeedy-dist");
export const DEVELOPMENT_DIRECTORY = resolve(DOCS_DIRECTORY, ".cache/lynx-rspeedy-dev-dist");
export const PUBLIC_DIRECTORY = resolve(DOCS_DIRECTORY, "public/__lynx__");
export const CACHE_DIRECTORY = resolve(DOCS_DIRECTORY, ".cache/lynx-rspeedy");
/** 문서 render가 JSON module로 import하는 manifest 사본(`lib/lynx-examples/manifest.ts`). */
export const BUILD_DATA_MANIFEST_PATH = resolve(
  DOCS_DIRECTORY,
  ".cache/build-data/lynx-manifest.json",
);
