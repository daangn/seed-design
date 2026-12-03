/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_LYNX_BUNDLE_ORIGIN?: string;
  readonly PUBLIC_POSTHOG_HOST?: string;
  readonly PUBLIC_POSTHOG_KEY?: string;
  readonly PUBLIC_STACKFLOW_SPA_URL?: string;
}

// `.ts` 모듈에서 `.astro` 컴포넌트를 import할 수 있게 한다(예: `src/mdx/components.ts`).
declare module "*.astro" {
  const Component: import("astro/runtime/server/index.js").AstroComponentFactory;
  export default Component;
}

// `astro.config.ts`의 `publicOgFiles()` plugin. `public/og/**` 파일의 public 경로 목록(정렬).
declare module "virtual:seed-docs/public-og-files" {
  const files: readonly string[];
  export default files;
}
