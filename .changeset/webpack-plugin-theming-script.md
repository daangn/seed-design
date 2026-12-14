---
"@seed-design/webpack-plugin": patch
---

`injectColorSchemeTag: false`를 주면 `color-scheme` 메타 태그와 함께 theming 스크립트까지 HTML에서 빠지던 문제를 수정합니다. 이제 이 옵션은 메타 태그만 제어하고, theming 스크립트는 `@seed-design/vite-plugin`, `@seed-design/rsbuild-plugin`처럼 항상 넣습니다. Rspack에서 쓸 때도 마찬가지입니다.
