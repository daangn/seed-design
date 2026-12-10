import { expect, onTestFinished } from "@rstest/core";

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
  const { options } = await import("@lynx-js/react/internal");
  const renders = new Map();
  // Preact's mangled `options._render`, called right before each component renders.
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

// Running totals per test. Deleted when the test finishes so they do not carry over to the next test or a retry.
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
  expect(accumulate(await measureRenders(action))).toMatchSnapshot(hint);
}
