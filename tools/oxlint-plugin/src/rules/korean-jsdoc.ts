import { defineRule } from "vite-plus/lint/plugins";
import { createPublicJsdocCheck } from "../public-jsdoc.ts";

const KOREAN_PATTERN = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;
const LATIN_PATTERN = /[A-Za-z]/;

const CODE_TAGS = new Set(["default", "defaultValue", "example", "see", "since"]);
const NAMED_TAGS = new Set(["param", "typeParam", "template", "property", "prop", "platform"]);

/**
 * JSDoc 본문에서 사람이 읽는 설명문만 남긴다.
 * 태그 이름, 코드·기본값·예시 태그, 매개변수·플랫폼 이름, 타입 표기, 인라인 코드, 코드 블록, URL은 뺀다.
 */
export function extractJsdocProse(value: string): string {
  const lines = value
    .replace(/```[\s\S]*?```/g, "")
    .split("\n")
    .map((line) => line.replace(/^\s*\*?/, ""));

  const sections: string[] = [];
  let skipping = false;
  for (const line of lines) {
    const tag = /^\s*@(\w+)\s*(.*)$/.exec(line);
    if (!tag) {
      if (!skipping) sections.push(line);
      continue;
    }

    const [, name, rest] = tag;
    skipping = CODE_TAGS.has(name);
    if (skipping) continue;

    const withoutType = rest.replace(/^\{[^}]*\}\s*/, "");
    sections.push(
      NAMED_TAGS.has(name) ? withoutType.replace(/^[\w$.[\]=]+\s*-?\s*/, "") : withoutType,
    );
  }

  return sections
    .join("\n")
    .replace(/\{@\w+\s+[^\s}|]+(?:[\s|]+([^}]*))?\}/g, "$1")
    .replace(/`[^`]*`/g, "")
    .replace(/https?:\/\/\S+/g, "");
}

export default defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Require public JSDoc prose to be written in Korean; the docs site prop tables read JSDoc as is. Source: TECH.md",
    },
    messages: {
      koreanJsdoc:
        "Write JSDoc of exported declarations in Korean, or tag declarations that users do not consume with @internal. Code, identifiers, URLs, and @default values may stay as they are.",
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
          if (!isPublic(comment)) continue;

          const prose = extractJsdocProse(comment.value);
          if (!LATIN_PATTERN.test(prose) || KOREAN_PATTERN.test(prose)) continue;

          context.report({ loc: comment.loc, messageId: "koreanJsdoc" });
        }
      },
    };
  },
});
