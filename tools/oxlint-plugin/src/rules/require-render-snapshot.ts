import { defineRule } from "vite-plus/lint/plugins";
import type { ESTree } from "vite-plus/lint/plugins";
import { isExpectRenderSnapshot } from "../expect-render-snapshot.ts";

const TESTING_LIBRARY = new Set([
  "@lynx-js/react/testing-library",
  "@lynx-js/react/testing-library/pure",
]);

const RENDERERS = new Set(["render", "renderHook"]);

// A test file that renders a component or a hook records its render and commit
// counts with `expectRenderSnapshot()` at least once, so a change that adds
// renders or commits shows up as a snapshot diff in review.
export default defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Require a test file that imports `render` or `renderHook` from the ReactLynx testing library to call `expectRenderSnapshot()` (packages/lynx-react/AGENTS.md).",
    },
    messages: {
      requireRenderSnapshot:
        "This file renders components or hooks but never measures them. Add `await expectRenderSnapshot(() => render(...))` or measure an interaction the same way, e.g. `await expectRenderSnapshot(() => fireEvent.tap(...))`.",
    },
    schema: [],
  },
  create(context) {
    let renderImport: ESTree.ImportSpecifier | undefined;
    let measured = false;

    return {
      ImportDeclaration(node) {
        if (!TESTING_LIBRARY.has(node.source.value)) return;

        for (const specifier of node.specifiers) {
          if (
            specifier.type === "ImportSpecifier" &&
            specifier.imported.type === "Identifier" &&
            RENDERERS.has(specifier.imported.name)
          ) {
            renderImport = specifier;
          }
        }
      },
      CallExpression(node) {
        if (isExpectRenderSnapshot(context, node.callee)) measured = true;
      },
      "Program:exit"() {
        if (renderImport !== undefined && !measured) {
          context.report({ node: renderImport, messageId: "requireRenderSnapshot" });
        }
      },
    };
  },
});
