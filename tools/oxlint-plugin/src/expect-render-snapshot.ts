import type { Context, ESTree } from "vite-plus/lint/plugins";

const SOURCE = "@seed-design/lynx-rstest-config/renders";
const NAME = "expectRenderSnapshot";

/** `callee`가 `@seed-design/lynx-rstest-config/renders`에서 import한 `expectRenderSnapshot`(alias 포함)인지 본다. */
export function isExpectRenderSnapshot(context: Context, callee: ESTree.Node) {
  if (callee.type !== "Identifier") return false;

  let scope: ReturnType<typeof context.sourceCode.getScope> | null =
    context.sourceCode.getScope(callee);
  for (; scope; scope = scope.upper) {
    const variable = scope.set.get(callee.name);
    if (variable === undefined) continue;

    const definition = variable.defs[0];
    return (
      definition?.type === "ImportBinding" &&
      definition.node.type === "ImportSpecifier" &&
      definition.node.imported.type === "Identifier" &&
      definition.node.imported.name === NAME &&
      definition.parent?.type === "ImportDeclaration" &&
      definition.parent.source.value === SOURCE
    );
  }
  return false;
}
