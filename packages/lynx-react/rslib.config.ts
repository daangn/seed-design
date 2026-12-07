import { defineConfig } from "@rslib/core";

export default defineConfig({
  lib: [
    {
      format: "esm",
      bundle: false,
      dts: true,
      outBase: "src",
      output: {
        distPath: {
          root: "lib",
        },
        dataUriLimit: {
          image: Number.MAX_SAFE_INTEGER,
        },
        minify: false,
        filename: {
          js: "[name].jsx",
        },
      },
    },
  ],
  source: {
    entry: {
      index: [
        "src/**/*.{ts,tsx,webp}",
        "!src/**/*.test.ts",
        "!src/**/*.test.tsx",
        "!src/**/__tests__/**",
      ],
    },
  },
  tools: {
    swc: {
      jsc: {
        transform: {
          react: {
            runtime: "preserve",
          },
        },
      },
    },
    rspack: {
      module: {
        parser: {
          javascript: {
            jsx: true,
          },
        },
      },
    },
  },
});
