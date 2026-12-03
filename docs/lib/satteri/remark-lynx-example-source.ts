import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { EXAMPLES_DIRECTORY } from "@seed-design/lynx-examples/paths";
import type { Code, Nodes } from "mdast";
import { mdxJsxToMarkdown } from "mdast-util-mdx-jsx";
import { toMarkdown } from "mdast-util-to-markdown";
import { defineMdastPlugin, type MdxJsxFlowElement } from "satteri";
import { replaceSource } from "./replace-source";

const ELEMENT_NAME = "LynxComponentExample";
const EXAMPLE_NAME = /^lynx\/([a-z0-9-]+)\/([a-z0-9-]+)$/;

/**
 * `<LynxComponentExample name="lynx/<component>/<scenario>" />`의 children으로 예제 원천
 * `packages/lynx-examples/src/<component>/<scenario>.tsx`를 코드 블록으로 넣는다. MDX에는 원천 경로를 쓰지 않는다.
 *
 * llms·검색 출력은 작성한 원문을 잘라 쓰므로, 원문 자리에 코드 블록을 담은 태그 Markdown을 남긴다.
 */
export function remarkLynxExampleSource() {
  return defineMdastPlugin({
    name: "seed-docs-lynx-example-source",
    options: { position: true },
    async mdxJsxFlowElement(node, context) {
      if (node.name !== ELEMENT_NAME) return;

      const name = node.attributes.find(
        (attribute) => attribute.type === "mdxJsxAttribute" && attribute.name === "name",
      )?.value;
      const match = typeof name === "string" ? EXAMPLE_NAME.exec(name) : null;
      if (!match) {
        throw new Error(
          `[lynx-example-source] ${ELEMENT_NAME}의 name은 lynx/<component>/<scenario> 문자열이어야 합니다: ${String(name)}`,
        );
      }
      if (node.children.length > 0) {
        throw new Error(
          `[lynx-example-source] ${name}: 코드는 name으로 채워지므로 children을 쓰지 않습니다. <${ELEMENT_NAME} name="${name}" />로 쓰세요.`,
        );
      }

      const [, component, scenario] = match;
      const source = resolve(EXAMPLES_DIRECTORY, component, `${scenario}.tsx`);
      const value = (await readFile(source, "utf8")).trim();
      const code: Code = { type: "code", lang: "tsx", value };

      context.appendChild(node, code);
      replaceSource(
        context,
        node,
        toMarkdown({ ...(node as MdxJsxFlowElement), children: [code] } as Nodes, {
          extensions: [mdxJsxToMarkdown()],
          fences: true,
        }).trimEnd(),
      );
    },
  });
}
