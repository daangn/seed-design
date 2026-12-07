import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const PACKAGE_DIRECTORY = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const REPOSITORY_DIRECTORY = resolve(PACKAGE_DIRECTORY, "../..");
/** Lynx 예제 원천. `<component>/<scenario>.tsx`만 예제로 인식하므로 같은 디렉터리의 `contract.ts` 등은 무시된다. */
export const EXAMPLES_DIRECTORY = resolve(PACKAGE_DIRECTORY, "src");
/** 예제가 `@/components/ui/*`로 import하는 registry snippet. CLI registry 원천이라 docs가 소유한다. */
export const LYNX_REGISTRY_UI_DIRECTORY = resolve(REPOSITORY_DIRECTORY, "docs/registry/lynx/ui");
/** 시나리오 테스트(`tests/`)가 `@seed-design/lynx-react`를 빌드 없이 원천으로 읽는다. */
export const LYNX_REACT_SOURCE_DIRECTORY = resolve(REPOSITORY_DIRECTORY, "packages/lynx-react/src");
