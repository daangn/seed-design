import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { defineRule } from "vite-plus/lint/plugins";

/** @type {Map<string, string | null>} 디렉터리 → 그 디렉터리를 소유한 workspace 패키지 이름 */
const ownerCache = new Map();

/**
 * `dir`부터 위로 올라가며 처음 만나는 workspace 패키지의 이름을 찾는다.
 * `name`이 없는 package.json(`{"type":"module"}` 같은 표시용)은 경계로 보지 않고,
 * `workspaces`를 가진 루트에 닿으면 어느 패키지에도 속하지 않은 것으로 본다.
 * @param {string} dir
 * @returns {string | null}
 */
function findOwnerPackage(dir) {
  const cached = ownerCache.get(dir);
  if (cached !== undefined) return cached;

  let owner = null;
  const manifestPath = path.join(dir, "package.json");
  const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : null;
  if (manifest?.workspaces) {
    owner = null;
  } else if (typeof manifest?.name === "string") {
    owner = manifest.name;
  } else {
    const parent = path.dirname(dir);
    owner = parent === dir ? null : findOwnerPackage(parent);
  }

  ownerCache.set(dir, owner);
  return owner;
}

/**
 * 상대 경로가 가리키는 위치의 소유 패키지. 대상이 디렉터리 자체(`../foo`)일 수도 있으므로
 * 존재하는 디렉터리면 그 디렉터리부터, 아니면 부모부터 찾는다.
 * @param {string} target
 */
function findTargetOwner(target) {
  const hasManifest = existsSync(path.join(target, "package.json"));
  return findOwnerPackage(hasManifest ? target : path.dirname(target));
}

export default defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow relative imports that reach into another workspace package (packages/AGENTS.md).",
    },
    messages: {
      crossPackage:
        "'{{specifier}}' reaches into workspace package '{{target}}' by relative path. Import it by package name and an `exports` path instead; if the symbol is not exported, add it to '{{target}}' exports.",
    },
    schema: [],
  },
  create(context) {
    const filename = context.physicalFilename;
    const fromDir = path.dirname(filename);
    const importer = findOwnerPackage(fromDir);

    /** @param {import("vite-plus/lint/plugins").ESTree.Node | null | undefined} source */
    function check(source) {
      if (source?.type !== "Literal" || typeof source.value !== "string") return;
      const specifier = source.value;
      if (!specifier.startsWith("./") && !specifier.startsWith("../")) return;

      const target = findTargetOwner(path.resolve(fromDir, specifier));
      if (target === null || target === importer) return;

      context.report({ node: source, messageId: "crossPackage", data: { specifier, target } });
    }

    return {
      ImportDeclaration: (node) => check(node.source),
      ExportNamedDeclaration: (node) => check(node.source),
      ExportAllDeclaration: (node) => check(node.source),
      ImportExpression: (node) => check(node.source),
      TSImportEqualsDeclaration: (node) => {
        if (node.moduleReference.type === "TSExternalModuleReference") {
          check(node.moduleReference.expression);
        }
      },
      CallExpression: (node) => {
        if (node.callee.type === "Identifier" && node.callee.name === "require") {
          check(node.arguments[0]);
        }
      },
    };
  },
});
