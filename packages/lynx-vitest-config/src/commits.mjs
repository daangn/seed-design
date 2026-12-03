import { appendFileSync, mkdirSync } from "node:fs";
import path from "node:path";

import { expect, vi } from "vitest";

const MAX_SETTLE_ROUNDS = 20;

// 테스트가 rAF를 수동 큐로 바꾸거나 timer를 가짜로 바꿔도 측정이 정착하도록, import 시점의 원래 함수를 쓴다.
const realRequestAnimationFrame = globalThis.requestAnimationFrame;
const realSetTimeout = globalThis.setTimeout;

// testing-library의 waitSchedule과 같은 대기. @lynx-js/react를 import하면 테스트 패키지와 다른 인스턴스가 될 수 있다.
// `setTimeout`까지 가짜면 runtime의 timer도 가짜이므로 한 frame만큼 시간을 진행한다. `Date`만 가짜인 테스트의 시계는 건드리지 않는다.
async function waitSchedule() {
  if (vi.isFakeTimers() && globalThis.setTimeout !== realSetTimeout) {
    await vi.advanceTimersByTimeAsync(16);
    return;
  }
  await new Promise((resolve) => realRequestAnimationFrame(() => realSetTimeout(resolve)));
}

// 런타임이 `flushOptions.emptyPatch`를 붙이는 조건과 같다. 0.123 미만에는 플래그가 없어 직접 판정한다.
export function isNonEmpty(payload) {
  const { patchList, delayedRunOnMainThreadData } = JSON.parse(payload.data);
  return (
    patchList.some((patch) => patch.snapshotPatch?.length > 0) ||
    delayedRunOnMainThreadData?.length > 0
  );
}

const reportDir = process.env.SEED_LYNX_COMMITS_REPORT_DIR;
const callsByTest = new Map();

// `bun lynx:commits`가 기준·현재 소스의 측정값을 비교할 때 읽는다. 뒤의 단언이 실패해도 남도록 반환 전에 동기로 쓴다.
function record(counts) {
  const { testPath, currentTestName } = expect.getState();
  const file = path.relative(process.cwd(), testPath);
  const index = callsByTest.get(`${file}\0${currentTestName}`) ?? 0;
  callsByTest.set(`${file}\0${currentTestName}`, index + 1);
  mkdirSync(reportDir, { recursive: true });
  appendFileSync(
    path.join(reportDir, `${file.replaceAll(path.sep, "__")}.ndjson`),
    `${JSON.stringify({ file, test: currentTestName, index, ...counts })}\n`,
  );
}

/**
 * `action`을 실행하고 commit이 더 생기지 않을 때까지 기다리며 그 사이의 `rLynxChange` payload를 hydration까지 모두 모은다.
 * `measureCommits`와 `renders.mjs`가 같은 정착 기준을 쓴다.
 */
export async function collectCommits(action) {
  // testing-library가 테스트마다 env를 다시 만들므로 호출할 때 app을 찾는다.
  const app = globalThis.lynxTestingEnv.backgroundThread.globalThis.lynx.getNativeApp();
  const original = app.callLepusMethod;
  const commits = [];
  app.callLepusMethod = function (name, payload, ...rest) {
    if (name === "rLynxChange") commits.push(payload);
    return original.call(this, name, payload, ...rest);
  };
  try {
    await action();
    let settledAt = -1;
    for (let round = 0; settledAt !== commits.length; round++) {
      if (round === MAX_SETTLE_ROUNDS) {
        throw new Error(`Commits did not settle after ${MAX_SETTLE_ROUNDS} schedules.`);
      }
      settledAt = commits.length;
      await waitSchedule();
    }
  } finally {
    app.callLepusMethod = original;
  }
  return commits;
}

export async function measureCommits(action) {
  const commits = (await collectCommits(action)).filter(
    (payload) => !payload.patchOptions?.isHydration,
  );
  const counts = {
    total: commits.length,
    nonEmpty: commits.filter(isNonEmpty).length,
    bytes: commits.reduce((sum, payload) => sum + payload.data.length, 0),
  };
  if (reportDir) record(counts);
  return counts;
}
