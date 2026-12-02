import { definePlugin } from "vite-plus/lint/plugins";
import noRelativeCrossPackageImport from "./rules/no-relative-cross-package-import.mjs";

export default definePlugin({
  meta: { name: "seed" },
  rules: {
    "no-relative-cross-package-import": noRelativeCrossPackageImport,
  },
});
