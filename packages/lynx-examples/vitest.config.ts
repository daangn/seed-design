import { createLynxVitestConfig } from "@seed-design/lynx-vitest-config";
import { mergeConfig } from "vitest/config";

import { LYNX_REACT_SOURCE_DIRECTORY, LYNX_REGISTRY_UI_DIRECTORY } from "./tooling/paths.ts";

// 시나리오 테스트만 Vitest로 돌린다. `tooling/`의 테스트는 `bun test`가 맡는다.
export default mergeConfig(await createLynxVitestConfig({ include: ["tests/**/*.test.tsx"] }), {
  resolve: {
    alias: [
      { find: /^@\/components\/ui\/(.*)$/, replacement: `${LYNX_REGISTRY_UI_DIRECTORY}/$1` },
      {
        find: /^@seed-design\/lynx-react$/,
        replacement: `${LYNX_REACT_SOURCE_DIRECTORY}/index.ts`,
      },
      {
        find: /^@seed-design\/lynx-react\/(.*)$/,
        replacement: `${LYNX_REACT_SOURCE_DIRECTORY}/$1`,
      },
    ],
  },
  // icon 패키지는 JSX를 그대로 배포하므로 Lynx transform을 거치게 하고,
  // `@lynx-js/motion`은 별도 `@lynx-js/react` peer 인스턴스를 잡지 않게 inline한다.
  test: {
    server: {
      deps: {
        inline: [/@karrotmarket\/lynx-(monochrome|multicolor)-icon/, /@lynx-js\/motion/],
      },
    },
  },
});
