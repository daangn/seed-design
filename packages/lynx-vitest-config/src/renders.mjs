import { expect, inject, onTestFinished } from "vitest";

import { collectCommits, isNonEmpty } from "./commits.mjs";

function componentName(type) {
  if (typeof type !== "function") return undefined;
  const name = type.displayName || type.name || "Anonymous";
  return name === "Fragment" ? undefined : name;
}

function sortKeys(record) {
  return Object.fromEntries(Object.entries(record).sort(([a], [b]) => (a < b ? -1 : 1)));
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
    renders: sortKeys(Object.fromEntries(renders)),
    commits: { total: commits.length, nonEmpty: commits.filter(isNonEmpty).length },
  };
}

function add(total, metrics) {
  const renders = { ...total.renders };
  for (const [name, count] of Object.entries(metrics.renders)) {
    renders[name] = (renders[name] ?? 0) + count;
  }
  return {
    renders: sortKeys(renders),
    commits: {
      total: total.commits.total + metrics.commits.total,
      nonEmpty: total.commits.nonEmpty + metrics.commits.nonEmpty,
    },
  };
}

// 테스트마다 앞선 측정의 합. 테스트가 끝나면 지워 다음 테스트나 retry로 넘기지 않는다.
const totalsByTest = new Map();

function accumulate(metrics) {
  const { testPath, currentTestName } = expect.getState();
  const key = `${testPath}\0${currentTestName}`;
  const previous = totalsByTest.get(key);
  if (previous === undefined) onTestFinished(() => totalsByTest.delete(key));
  const total = previous === undefined ? metrics : add(previous, metrics);
  totalsByTest.set(key, total);
  return previous === undefined ? metrics : { ...metrics, total };
}

export async function expectRenderSnapshot(action, hint) {
  if (!inject("seedLynxMeasuredVersion")) {
    await collectCommits(action);
    return;
  }
  expect(accumulate(await measureRenders(action))).toMatchSnapshot(hint);
}
