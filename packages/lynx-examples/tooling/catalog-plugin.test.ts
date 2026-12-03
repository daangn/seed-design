import { describe, expect, it } from "bun:test";
import type { LynxExampleEntry } from "./discovery.js";
import { createCatalogModule } from "./catalog-plugin.js";

const entries: LynxExampleEntry[] = [
  {
    id: "lynx/badge/preview",
    entryKey: "badge/preview",
    sourcePath: '/fixtures/quo"te.tsx',
  },
  {
    id: "lynx/action-button/disabled",
    entryKey: "action-button/disabled",
    sourcePath: "/fixtures/action-button/disabled.tsx",
  },
];

describe("createCatalogModule", () => {
  it("빈 catalog를 유효한 module로 생성한다", () => {
    expect(createCatalogModule([])).toBe(
      [
        'import type { LynxPlaygroundExample } from "./contract";',
        "",
        "export const examples = [",
        "] as const satisfies readonly LynxPlaygroundExample[];",
        "",
      ].join("\n"),
    );
  });

  it("원본 경로를 안전하게 인코딩한 lazy catalog를 생성한다", () => {
    expect(createCatalogModule(entries)).toBe(
      [
        'import type { LynxPlaygroundExample } from "./contract";',
        "",
        "export const examples = [",
        "  {",
        '    id: "lynx/action-button/disabled",',
        '    component: "action-button",',
        '    scenario: "disabled",',
        '    load: () => import("/fixtures/action-button/disabled.tsx"),',
        "  },",
        "  {",
        '    id: "lynx/badge/preview",',
        '    component: "badge",',
        '    scenario: "preview",',
        '    load: () => import("/fixtures/quo\\"te.tsx"),',
        "  },",
        "] as const satisfies readonly LynxPlaygroundExample[];",
        "",
      ].join("\n"),
    );
  });
});
