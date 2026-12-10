import type { Comment, ESTree } from "vite-plus/lint/plugins";

type Node = { type: string; start: number; end: number };
type Range = { start: number; end: number };

const INTERNAL_TAG = /@internal\b/;
const FUNCTION_TYPES = new Set([
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
]);

export const isJsdoc = (comment: Comment) =>
  comment.type === "Block" && comment.value.startsWith("*");

function declaredNames(node: Node): string[] {
  const declaration = node as unknown as {
    id?: { name?: string } | null;
    declarations?: { id: { type: string; name?: string } }[];
  };
  if (declaration.declarations)
    return declaration.declarations.flatMap(({ id }) => (id.name ? [id.name] : []));

  return declaration.id?.name ? [declaration.id.name] : [];
}

function functionBodies(root: Node): Range[] {
  const bodies: Range[] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }

    if (!value || typeof value !== "object" || typeof (value as Node).type !== "string") return;

    const node = value as Node & { body?: Node };
    if (FUNCTION_TYPES.has(node.type) && node.body?.type === "BlockStatement") {
      bodies.push(node.body);
      return;
    }

    for (const [key, child] of Object.entries(node)) if (key !== "parent") visit(child);
  };
  visit(root);

  return bodies;
}

/**
 * JSDoc의 공개 여부를 판정한다. 공개 JSDoc은 export한 선언(`export` 키워드나 같은 파일의
 * `export { name }`)의 바로 앞이나 그 선언 안에 있으면서, 함수 본문 안이 아니고, 자신과 그
 * 선언의 JSDoc 어디에도 `@internal`이 없는 JSDoc이다. 문서 사이트 prop 표는 이 JSDoc을 읽는다.
 */
export function createPublicJsdocCheck(
  program: ESTree.Program,
  comments: readonly Comment[],
  text: string,
) {
  const statements = program.body as unknown as Node[];
  const exportedNames = new Set<string>();
  for (const statement of statements) {
    const exportDeclaration = statement as unknown as {
      type: string;
      source?: unknown;
      declaration?: unknown;
      specifiers?: { local: { name?: string } }[];
    };
    if (exportDeclaration.type !== "ExportNamedDeclaration") continue;
    if (exportDeclaration.source || exportDeclaration.declaration) continue;

    for (const { local } of exportDeclaration.specifiers ?? [])
      if (local.name) exportedNames.add(local.name);
  }

  const jsdocs = comments.filter(isJsdoc);
  const leadingJsdoc = (node: Node) => {
    const comment = jsdocs.findLast((candidate) => candidate.end <= node.start);
    if (!comment || text.slice(comment.end, node.start).trim() !== "") return;

    return comment;
  };

  const exported = statements.flatMap((statement) => {
    const isExported =
      statement.type === "ExportDefaultDeclaration" ||
      (statement.type === "ExportNamedDeclaration" &&
        (statement as unknown as { declaration?: unknown }).declaration) ||
      declaredNames(statement).some((name) => exportedNames.has(name));
    if (!isExported) return [];

    const leading = leadingJsdoc(statement);
    if (leading && INTERNAL_TAG.test(leading.value)) return [];

    return [{ statement, leading, bodies: functionBodies(statement) }];
  });

  return (comment: Comment) => {
    if (!isJsdoc(comment) || INTERNAL_TAG.test(comment.value)) return false;

    return exported.some(
      ({ statement, leading, bodies }) =>
        comment === leading ||
        (comment.start >= statement.start &&
          comment.end <= statement.end &&
          !bodies.some((body) => comment.start >= body.start && comment.end <= body.end)),
    );
  };
}
