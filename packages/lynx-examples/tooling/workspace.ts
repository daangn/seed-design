import { access, realpath } from "node:fs/promises";
import { resolve } from "node:path";
import { PACKAGE_DIRECTORY, REPOSITORY_DIRECTORY } from "./paths.js";

const REQUIRED_FILES = ["lib/index.jsx", "lib/index.d.ts"];

/** `workspaceDirectory`의 `node_modules`가 Lynx workspace 패키지를 가리키고 공개 산출물이 있는지 확인한다. */
export async function verifyLynxWorkspace(workspaceDirectory = PACKAGE_DIRECTORY) {
  const expected = {
    "@seed-design/lynx-react": resolve(REPOSITORY_DIRECTORY, "packages/lynx-react"),
    "@seed-design/lynx-css": resolve(REPOSITORY_DIRECTORY, "packages/lynx-css"),
  };

  for (const [packageName, expectedPath] of Object.entries(expected)) {
    const actualPath = await realpath(resolve(workspaceDirectory, "node_modules", packageName));
    const normalizedExpected = await realpath(expectedPath);
    if (actualPath !== normalizedExpected) {
      throw new Error(`${packageName}이 workspace를 가리키지 않습니다: ${actualPath}`);
    }
  }

  for (const file of REQUIRED_FILES) {
    const path = resolve(expected["@seed-design/lynx-react"], file);
    await access(path).catch(() => {
      throw new Error(`@seed-design/lynx-react 공개 산출물이 없습니다: ${path}`);
    });
  }
}
