import { defineRule, type ESTree } from "vite-plus/lint/plugins";

type StatementListNode = ESTree.Statement | ESTree.ModuleDeclaration;

function isMultiline(node: StatementListNode): boolean {
  return node.loc.start.line !== node.loc.end.line;
}

export default defineRule({
  meta: {
    type: "layout",
    fixable: "whitespace",
    docs: {
      description: "Require a blank line before and after multiline statements.",
    },
    messages: {
      expectedBlankLine: "Expected a blank line between statements around a multiline statement.",
    },
    schema: [],
  },
  create(context) {
    const { sourceCode } = context;

    function checkStatements(statements: ReadonlyArray<StatementListNode>) {
      for (let i = 1; i < statements.length; i += 1) {
        const prev = statements[i - 1]!;
        const curr = statements[i]!;

        if (prev.type === "ImportDeclaration" && curr.type === "ImportDeclaration") continue;
        if (!isMultiline(prev) && !isMultiline(curr)) continue;

        const trailingCommentsOnSameLine = sourceCode
          .getCommentsAfter(prev)
          .filter((comment) => comment.loc.start.line === prev.loc.end.line);
        const fixTarget =
          trailingCommentsOnSameLine.length > 0
            ? trailingCommentsOnSameLine[trailingCommentsOnSameLine.length - 1]!
            : prev;
        const effectivePrevEndLine = fixTarget.loc.end.line;

        const leadingComments = sourceCode
          .getCommentsBefore(curr)
          .filter((comment) => comment.loc.start.line > effectivePrevEndLine);
        const effectiveStartLine =
          leadingComments.length > 0 ? leadingComments[0]!.loc.start.line : curr.loc.start.line;

        if (effectiveStartLine - effectivePrevEndLine >= 2) continue;

        context.report({
          node: curr,
          messageId: "expectedBlankLine",
          fix(fixer) {
            return fixer.insertTextAfter(fixTarget, "\n");
          },
        });
      }
    }

    return {
      Program(node) {
        checkStatements(node.body);
      },
      BlockStatement(node) {
        checkStatements(node.body);
      },
      SwitchCase(node) {
        checkStatements(node.consequent);
      },
      StaticBlock(node) {
        checkStatements(node.body);
      },
    };
  },
});
