import { expect, inject } from "vitest";

import { collectCommits, isNonEmpty } from "./commits.mjs";

function componentName(type) {
  if (typeof type !== "function") return undefined;
  const name = type.displayName || type.name || "Anonymous";
  return name === "Fragment" ? undefined : name;
}

async function measureRenders(action) {
  // 개발 버전에서만 import한다. peer 하한 matrix의 다른 인스턴스를 건드리지 않는다.
  const { options } = await import("@lynx-js/react/internal");
  const renders = new Map();
  // Preact의 mangled `options._render`. 컴포넌트를 렌더하기 직전마다 불린다.
  const previousRender = options.__r;
  options.__r = (vnode) => {
    const name = componentName(vnode.type);
    if (name !== undefined && !__MAIN_THREAD__) renders.set(name, (renders.get(name) ?? 0) + 1);
    previousRender?.(vnode);
  };
  let commits;
  try {
    commits = await collectCommits(action);
  } finally {
    options.__r = previousRender;
  }
  return {
    renders: Object.fromEntries([...renders].sort(([a], [b]) => (a < b ? -1 : 1))),
    commits: { total: commits.length, nonEmpty: commits.filter(isNonEmpty).length },
  };
}

export async function expectRenderSnapshot(action) {
  if (!inject("seedLynxMeasuredVersion")) {
    await collectCommits(action);
    return;
  }
  expect(await measureRenders(action)).toMatchSnapshot();
}
