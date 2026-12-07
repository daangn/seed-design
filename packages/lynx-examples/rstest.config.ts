import { createLynxRstestConfig } from "@seed-design/lynx-rstest-config";

import { LYNX_REACT_SOURCE_DIRECTORY, LYNX_REGISTRY_UI_DIRECTORY } from "./tooling/paths.ts";

// 시나리오 테스트만 Rstest로 돌린다. `tooling/`의 테스트는 `bun test`가 맡는다.
export default await createLynxRstestConfig({
  include: ["tests/**/*.test.tsx"],
  resolve: {
    alias: {
      "@/components/ui": LYNX_REGISTRY_UI_DIRECTORY,
      "@seed-design/lynx-react$": `${LYNX_REACT_SOURCE_DIRECTORY}/index.ts`,
      "@seed-design/lynx-react": LYNX_REACT_SOURCE_DIRECTORY,
    },
  },
});
