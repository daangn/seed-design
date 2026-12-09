import { defineRule } from "vite-plus/lint/plugins";
import type { ESTree } from "vite-plus/lint/plugins";

// The worklet transform accepts both spellings, only as the first statement.
const MAIN_THREAD = new Set(["main thread", "main-thread"]);
const RUN_ON_BACKGROUND = "runOnBackground";

function isInvoked(node: ESTree.Node) {
  const parent = node.parent;

  if (parent?.type === "CallExpression" || parent?.type === "NewExpression") {
    return parent.callee === node;
  }

  return parent?.type === "TaggedTemplateExpression" && parent.tag === node;
}

// Other imported values are captured and serialized into the main thread, so
// only calls break: `fn()`, `new Fn()`, a tagged template, and the same through
// a member such as `object.method()`. The member form also covers methods of an
// imported constant, because the transform captures `object.method` itself. A
// function passed as a value, such as `items.map(fn)` or an alias, is out of reach.
function isCalled(identifier: ESTree.Node) {
  const parent = identifier.parent;

  if (parent?.type === "MemberExpression" && parent.object === identifier) {
    return isInvoked(parent);
  }

  return isInvoked(identifier);
}

type FunctionNode = ESTree.Function | ESTree.ArrowFunctionExpression;

function isMainThread(fn: FunctionNode) {
  if (fn.body?.type !== "BlockStatement") return false;

  const [first] = fn.body.body;

  return (
    first?.type === "ExpressionStatement" &&
    typeof first.directive === "string" &&
    MAIN_THREAD.has(first.directive)
  );
}

// The first argument of `runOnBackground` is moved to the background thread
// whole, so calls inside it need no attribute.
function isInBackground(identifier: ESTree.Node, fn: FunctionNode) {
  for (let node: ESTree.Node = identifier; node !== fn && node.parent; node = node.parent) {
    const parent = node.parent;

    if (
      parent.type === "CallExpression" &&
      parent.arguments[0] === node &&
      parent.callee.type === "Identifier" &&
      parent.callee.name === RUN_ON_BACKGROUND
    ) {
      return true;
    }
  }

  return false;
}

// Only workspace packages. Relative modules often export `'main thread'`
// functions, which need no attribute, and this file alone cannot tell them
// apart. `@lynx-js/*` ships APIs meant for the main thread, and third-party
// packages are out of scope.
function isCheckedSource(source: string) {
  return source.startsWith("@seed-design/");
}

function isShared(declaration: ESTree.ImportDeclaration) {
  return declaration.attributes.some(
    (attribute) =>
      (attribute.key.type === "Identifier" ? attribute.key.name : attribute.key.value) ===
        "runtime" && attribute.value.value === "shared",
  );
}

// Only the import in the current file is read, so two cases are out of reach:
// re-exports through a barrel file, and an `@seed-design/*` export that declares
// `'main thread'` itself, which needs no attribute but is still reported.
export default defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Require `with { runtime: \"shared\" }` on imports that `'main thread'` functions use (packages/lynx-react/AGENTS.md).",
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
      if (!isMainThread(fn)) return;

      for (const reference of context.sourceCode.getScope(fn).through) {
        if (!isCalled(reference.identifier) || isInBackground(reference.identifier, fn)) continue;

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
