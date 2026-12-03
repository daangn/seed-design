import { defineRule } from "vite-plus/lint/plugins";
import { isExpectRenderSnapshot } from "../expect-render-snapshot.ts";

// `expectRenderSnapshot()` compares the snapshot after the returned promise
// settles. A call that is neither awaited nor returned lets the test finish
// first, so a mismatch passes silently.
export default defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Require `expectRenderSnapshot()` calls to be awaited or returned (packages/lynx-react/AGENTS.md).",
    },
    messages: {
      awaitRenderSnapshot:
        "Write `await expectRenderSnapshot(...)`. Without `await` the snapshot is compared after the test ends, so a mismatch passes silently.",
    },
    schema: [],
  },
  create(context) {
    return {
      CallExpression(node) {
        if (!isExpectRenderSnapshot(context, node.callee)) return;

        const { parent } = node;

        if (parent.type === "AwaitExpression") return;

        if (parent.type === "ReturnStatement") return;

        if (parent.type === "ArrowFunctionExpression" && parent.body === node) return;

        context.report({ node, messageId: "awaitRenderSnapshot" });
      },
    };
  },
});
