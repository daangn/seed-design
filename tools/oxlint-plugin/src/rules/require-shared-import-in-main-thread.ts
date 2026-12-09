import { defineRule } from "vite-plus/lint/plugins";
import type { ESTree } from "vite-plus/lint/plugins";

const MAIN_THREAD = "main thread";

// Other imported values are captured and serialized into the main thread, so
// only calls break: `fn()` and `namespace.fn()`. A function passed as a value,
// such as `runOnBackground(fn)`, is not reported.
function isCalled(identifier: ESTree.Node) {
  const parent = identifier.parent;

  if (parent?.type === "CallExpression") return parent.callee === identifier;

  return (
    parent?.type === "MemberExpression" &&
    parent.object === identifier &&
    parent.parent?.type === "CallExpression" &&
    parent.parent.callee === parent
  );
}

type FunctionNode = ESTree.Function | ESTree.ArrowFunctionExpression;

function directiveOf(fn: FunctionNode) {
  if (fn.body?.type !== "BlockStatement") return undefined;

  for (const statement of fn.body.body) {
    if (statement.type !== "ExpressionStatement" || typeof statement.directive !== "string") {
      return undefined;
    }

    if (statement.directive === MAIN_THREAD) return MAIN_THREAD;
  }

  return undefined;
}

// Only workspace packages and relative modules. `@lynx-js/*` ships APIs meant
// for the main thread, and an allowlist of them would drift. Third-party
// packages are out of scope.
function isCheckedSource(source: string) {
  return source.startsWith("@seed-design/") || source.startsWith(".");
}

function isShared(declaration: ESTree.ImportDeclaration) {
  return declaration.attributes.some(
    (attribute) =>
      (attribute.key.type === "Identifier" ? attribute.key.name : attribute.key.value) ===
        "runtime" && attribute.value.value === "shared",
  );
}

// Only the import in the current file is read, so two cases are out of reach:
// re-exports through a barrel file, and imported functions that declare
// `'main thread'` themselves, which need no attribute but are still reported.
export default defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Require `with { runtime: \"shared\" }` on imports that `'main thread'` functions use (https://lynxjs.org/react/main-thread-script#cross-thread-shared-modules).",
    },
    messages: {
      missingShared:
        '`{{name}}` runs in a `\'main thread\'` function. Add `with { runtime: "shared" }` to its import from "{{source}}".',
    },
    schema: [],
  },
  create(context) {
    const reported = new Set<ESTree.Node>();

    function check(fn: FunctionNode) {
      if (directiveOf(fn) !== MAIN_THREAD) return;

      for (const reference of context.sourceCode.getScope(fn).through) {
        if (!isCalled(reference.identifier)) continue;

        const definition = reference.resolved?.defs[0];

        if (definition?.type !== "ImportBinding") continue;

        const declaration = definition.parent;

        if (declaration?.type !== "ImportDeclaration") continue;

        if (declaration.importKind === "type") continue;

        if (definition.node.type === "ImportSpecifier" && definition.node.importKind === "type") {
          continue;
        }

        if (!isCheckedSource(declaration.source.value) || isShared(declaration)) continue;

        if (reported.has(reference.identifier)) continue;

        reported.add(reference.identifier);
        context.report({
          node: reference.identifier,
          messageId: "missingShared",
          data: { name: reference.identifier.name, source: declaration.source.value },
        });
      }
    }

    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
});
