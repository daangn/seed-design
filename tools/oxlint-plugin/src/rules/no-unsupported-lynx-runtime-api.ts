import { defineRule } from "vite-plus/lint/plugins";
import type { ESTree } from "vite-plus/lint/plugins";

const UNSUPPORTED_ARRAY_METHODS = new Map<string, string>([
  ["at", "Use `items[items.length - 1]` instead of `.at()`."],
  ["toSpliced", "Copy with `.slice()` or spread instead of `.toSpliced()`."],
  ["toSorted", "Copy with `[...items].sort(...)` instead of `.toSorted()`."],
  ["toReversed", "Copy with `[...items].reverse()` instead of `.toReversed()`."],
  ["findLast", "Use a reverse loop instead of `.findLast()`."],
  ["findLastIndex", "Use a reverse loop instead of `.findLastIndex()`."],
]);

const UNSUPPORTED_INTL_MEMBERS = new Set([
  "DateTimeFormat",
  "RelativeTimeFormat",
  "ListFormat",
  "Collator",
  "DisplayNames",
  "Segmenter",
]);

function isMember(node: ESTree.MemberExpression, objectName: string, propertyName: string) {
  return (
    !node.computed &&
    node.object.type === "Identifier" &&
    node.object.name === objectName &&
    node.property.type === "Identifier" &&
    node.property.name === propertyName
  );
}

// `tsconfig.json` targets ES2023 and tests run on Node, so APIs missing from
// PlayLynx, Android, or older Lynx engines pass typecheck and tests and fail on
// devices.
export default defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow ES2022+, Web, and Intl APIs that are missing or unpolyfilled in the Lynx runtime (packages/lynx-react/AGENTS.md).",
    },
    messages: {
      unsupportedMethod: "`.{{method}}()` is not available in all Lynx runtimes. {{suggestion}}",
      noObjectHasOwn:
        "`Object.hasOwn()` is missing in older Lynx runtimes and on Android. Use `Object.prototype.hasOwnProperty.call(...)`.",
      noUrlGlobal:
        "`{{name}}` is not guaranteed in the Lynx runtime. Parse or build the URL string manually.",
      noIntlApi:
        "`Intl.{{name}}` is unavailable on Android and the Lynx main thread. Format the value with plain JS instead.",
      noIntlNumberFormatOptions:
        "The Lynx `Intl.NumberFormat` polyfill does not support formatting options (currency, percent, etc.). Call it without options or format the value with plain JS.",
    },
    schema: [],
  },
  create(context) {
    function isShadowed(node: ESTree.Node, name: string) {
      let scope: ReturnType<typeof context.sourceCode.getScope> | null =
        context.sourceCode.getScope(node);

      for (; scope; scope = scope.upper) {
        const variable = scope.set.get(name);

        if (variable !== undefined && variable.defs.length > 0) return true;
      }

      return false;
    }

    function checkIntlMember(node: ESTree.CallExpression | ESTree.NewExpression) {
      const { callee } = node;

      if (
        callee.type !== "MemberExpression" ||
        callee.computed ||
        callee.object.type !== "Identifier" ||
        callee.object.name !== "Intl" ||
        callee.property.type !== "Identifier"
      ) {
        return;
      }

      if (isShadowed(callee.object, "Intl")) return;

      const member = callee.property.name;

      if (UNSUPPORTED_INTL_MEMBERS.has(member)) {
        context.report({
          node: callee,
          messageId: "noIntlApi",
          data: { name: member },
        });

        return;
      }

      if (member === "NumberFormat" && node.arguments.length >= 2) {
        context.report({
          node: node.arguments[1]!,
          messageId: "noIntlNumberFormatOptions",
        });
      }
    }

    return {
      CallExpression(node) {
        const { callee } = node;

        checkIntlMember(node);

        if (
          callee.type !== "MemberExpression" ||
          callee.computed ||
          callee.property.type !== "Identifier"
        ) {
          return;
        }

        if (isMember(callee, "Object", "hasOwn")) {
          if (!isShadowed(callee.object, "Object")) {
            context.report({ node: callee, messageId: "noObjectHasOwn" });
          }

          return;
        }

        const suggestion = UNSUPPORTED_ARRAY_METHODS.get(callee.property.name);

        if (suggestion !== undefined) {
          context.report({
            node: callee.property,
            messageId: "unsupportedMethod",
            data: { method: callee.property.name, suggestion },
          });
        }
      },
      NewExpression(node) {
        checkIntlMember(node);

        if (
          node.callee.type === "Identifier" &&
          (node.callee.name === "URLSearchParams" || node.callee.name === "URL") &&
          !isShadowed(node.callee, node.callee.name)
        ) {
          context.report({
            node: node.callee,
            messageId: "noUrlGlobal",
            data: { name: node.callee.name },
          });
        }
      },
      Identifier(node) {
        if (node.name !== "URLSearchParams") return;

        const { parent } = node;

        if (parent.type === "NewExpression" && parent.callee === node) return;

        if (
          (parent.type === "MemberExpression" && parent.property === node && !parent.computed) ||
          (parent.type === "Property" && parent.key === node && !parent.computed) ||
          parent.type === "TSTypeReference" ||
          parent.type === "TSQualifiedName"
        ) {
          return;
        }

        if (isShadowed(node, node.name)) return;

        context.report({
          node,
          messageId: "noUrlGlobal",
          data: { name: node.name },
        });
      },
    };
  },
});
