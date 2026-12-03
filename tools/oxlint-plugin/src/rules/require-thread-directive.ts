import { defineRule } from "vite-plus/lint/plugins";
import type { ESTree } from "vite-plus/lint/plugins";

const BACKGROUND = "background only";
const MAIN_THREAD = "main thread";
const EVENT = /^(global-)?(bind|catch)[a-z]/;
const CAPTURE_EVENT = new Set(["capture-bind", "capture-catch"]);
const MAIN_THREAD_NAME = /MT$/;
const LISTENER_HOOK = "useLynxGlobalEventListener";

const LISTENER_HOOK_SOURCES = new Set(["@lynx-js/react"]);

type FunctionNode = ESTree.Function | ESTree.ArrowFunctionExpression;

function isFunction(node: ESTree.Node | null | undefined): node is FunctionNode {
  return (
    node?.type === "FunctionExpression" ||
    node?.type === "FunctionDeclaration" ||
    node?.type === "ArrowFunctionExpression"
  );
}

function isUseCallback(node: ESTree.Node): node is ESTree.CallExpression {
  if (node.type !== "CallExpression") return false;

  const { callee } = node;

  if (callee.type === "Identifier") return callee.name === "useCallback";

  return (
    callee.type === "MemberExpression" &&
    callee.property.type === "Identifier" &&
    callee.property.name === "useCallback"
  );
}

function unwrap(node: ESTree.Node | null | undefined) {
  if (node && isUseCallback(node)) return node.arguments[0];

  return node;
}

function directiveOf(fn: FunctionNode) {
  if (fn.body?.type !== "BlockStatement") return undefined;

  for (const statement of fn.body.body) {
    if (statement.type !== "ExpressionStatement") return undefined;

    if (typeof statement.directive !== "string") return undefined;

    if (statement.directive === BACKGROUND) return BACKGROUND;

    if (statement.directive === MAIN_THREAD) return MAIN_THREAD;
  }

  return undefined;
}

// Without a directive, a handler's body is compiled into both the main-thread
// and background bundles. `main-thread:bind*` handlers on intrinsic elements
// also end in `MT`, so call sites show where they run.
export default defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Require Lynx event handlers on intrinsic elements and global event listeners to declare the thread they run on (packages/lynx-react/AGENTS.md).",
    },
    fixable: "code",
    messages: {
      missingDirective: "`{{attribute}}` handler must start with the `'{{directive}}'` directive.",
      mainThreadName: "`{{name}}` runs on the main thread. Rename it to end with `MT`.",
    },
    schema: [],
  },
  create(context) {
    function definitionOf(identifier: ESTree.IdentifierReference) {
      let scope: ReturnType<typeof context.sourceCode.getScope> | null =
        context.sourceCode.getScope(identifier);

      for (; scope; scope = scope.upper) {
        const variable = scope.set.get(identifier.name);

        if (variable !== undefined) return variable.defs[0];
      }

      return undefined;
    }

    function isListenerHook(callee: ESTree.CallExpression["callee"]) {
      if (callee.type !== "Identifier") return false;

      const definition = definitionOf(callee);

      return (
        definition?.type === "ImportBinding" &&
        definition.node.type === "ImportSpecifier" &&
        definition.node.imported.type === "Identifier" &&
        definition.node.imported.name === LISTENER_HOOK &&
        definition.parent?.type === "ImportDeclaration" &&
        LISTENER_HOOK_SOURCES.has(definition.parent.source.value)
      );
    }

    function resolve(identifier: ESTree.IdentifierReference) {
      const definition = definitionOf(identifier);

      if (definition?.type === "FunctionName") return definition.node;

      if (definition?.type === "Variable" && definition.node.type === "VariableDeclarator") {
        return unwrap(definition.node.init);
      }

      return undefined;
    }

    function checkAttribute(attribute: ESTree.JSXAttribute, directive: string) {
      const { value } = attribute;

      if (value?.type !== "JSXExpressionContainer") return;

      const expression = value.expression;

      if (expression.type === "JSXEmptyExpression") return;

      check(expression, directive, context.sourceCode.getText(attribute.name));
    }

    function check(expression: ESTree.Expression, directive: string, attribute: string) {
      if (directive === MAIN_THREAD && expression.type === "Identifier") {
        if (!MAIN_THREAD_NAME.test(expression.name)) {
          context.report({
            node: expression,
            messageId: "mainThreadName",
            data: { name: expression.name },
          });
        }
      }

      const fn = expression.type === "Identifier" ? resolve(expression) : unwrap(expression);

      if (!isFunction(fn)) return;

      const current = directiveOf(fn);

      if (current === directive) return;

      const body = fn.body;

      context.report({
        node: fn,
        messageId: "missingDirective",
        data: { attribute, directive },
        // Only insert into a block body that has no thread directive yet:
        // replacing the opposite directive would silently move the handler.
        fix:
          current === undefined && body?.type === "BlockStatement"
            ? (fixer) => fixer.insertTextAfterRange([body.start, body.start + 1], `'${directive}';`)
            : undefined,
      });
    }

    return {
      // The listener hook is a no-op on the main thread, but a listener kept
      // alive by `useCallback` still lands in its bundle without the directive.
      CallExpression(node) {
        const listener = node.arguments[1];

        if (
          listener === undefined ||
          listener.type === "SpreadElement" ||
          !isListenerHook(node.callee)
        ) {
          return;
        }

        check(listener, BACKGROUND, LISTENER_HOOK);
      },
      JSXAttribute(node) {
        const element = node.parent;

        if (
          element.type !== "JSXOpeningElement" ||
          element.name.type !== "JSXIdentifier" ||
          !/^[a-z]/.test(element.name.name)
        ) {
          return;
        }

        const { name } = node;

        if (name.type === "JSXIdentifier") {
          if (EVENT.test(name.name)) checkAttribute(node, BACKGROUND);

          return;
        }

        if (CAPTURE_EVENT.has(name.namespace.name)) {
          checkAttribute(node, BACKGROUND);
        } else if (name.namespace.name === "main-thread" && EVENT.test(name.name.name)) {
          checkAttribute(node, MAIN_THREAD);
        }
      },
    };
  },
});
