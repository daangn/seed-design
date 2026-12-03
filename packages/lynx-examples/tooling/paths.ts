import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const PACKAGE_DIRECTORY = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const REPOSITORY_DIRECTORY = resolve(PACKAGE_DIRECTORY, "../..");
/** Lynx 예제 원천. 예제 이동 전까지 docs 안을 가리킨다. */
export const EXAMPLES_DIRECTORY = resolve(REPOSITORY_DIRECTORY, "docs/examples/lynx");
/** 예제가 `@/components/ui/*`로 import하는 registry snippet. CLI registry 원천이라 docs가 소유한다. */
export const LYNX_REGISTRY_UI_DIRECTORY = resolve(REPOSITORY_DIRECTORY, "docs/registry/lynx/ui");
