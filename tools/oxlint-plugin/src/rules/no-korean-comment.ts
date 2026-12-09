import { defineRule } from "vite-plus/lint/plugins";

const KOREAN_PATTERN = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;

export default defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow Korean text in code comments; write comments in English.",
    },
    messages: {
      noKoreanComment: "Write code comments in English.",
    },
    schema: [],
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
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
