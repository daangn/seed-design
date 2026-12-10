import { definePlugin } from "vite-plus/lint/plugins";
import awaitRenderSnapshot from "./rules/await-render-snapshot.ts";
import koreanJsdoc from "./rules/korean-jsdoc.ts";
import noKoreanComment from "./rules/no-korean-comment.ts";
import noRelativeCrossPackageImport from "./rules/no-relative-cross-package-import.ts";
import noUnsupportedLynxRuntimeApi from "./rules/no-unsupported-lynx-runtime-api.ts";
import paddingAroundMultilineStatements from "./rules/padding-around-multiline-statements.ts";
import requireRenderSnapshot from "./rules/require-render-snapshot.ts";
import requireSharedImportInMainThread from "./rules/require-shared-import-in-main-thread.ts";
import requireThreadDirective from "./rules/require-thread-directive.ts";

export default definePlugin({
  meta: { name: "seed" },
  rules: {
    "await-render-snapshot": awaitRenderSnapshot,
    "korean-jsdoc": koreanJsdoc,
    "no-korean-comment": noKoreanComment,
    "no-relative-cross-package-import": noRelativeCrossPackageImport,
    "no-unsupported-lynx-runtime-api": noUnsupportedLynxRuntimeApi,
    "padding-around-multiline-statements": paddingAroundMultilineStatements,
    "require-render-snapshot": requireRenderSnapshot,
    "require-shared-import-in-main-thread": requireSharedImportInMainThread,
    "require-thread-directive": requireThreadDirective,
  },
});
