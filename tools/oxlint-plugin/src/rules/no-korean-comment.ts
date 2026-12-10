import { defineRule } from "vite-plus/lint/plugins";
import { createPublicJsdocCheck } from "../public-jsdoc.ts";

const KOREAN_PATTERN = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;

export default defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow Korean text in code comments other than public JSDoc; write comments in English. Source: TECH.md",
    },
    messages: {
      noKoreanComment: "Write code comments in English.",
    },
    schema: [],
  },
  create(context) {
    return {
      Program(program) {
        const { sourceCode } = context;
        const comments = sourceCode.getAllComments();
        const isPublic = createPublicJsdocCheck(program, comments, sourceCode.text);

        for (const comment of comments) {
          if (isPublic(comment)) continue;
          if (!KOREAN_PATTERN.test(comment.value)) continue;
          context.report({
            loc: comment.loc,
            messageId: "noKoreanComment",
          });
        }
      },
    };
  },
});
