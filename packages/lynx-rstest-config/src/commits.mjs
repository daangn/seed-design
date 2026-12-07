import { rs } from "@rstest/core";

// lynx-ui presence는 animation 시작을 최대 24 frame 기다린다. 열기·닫기가 한 측정 안에서 끝나도록 여유를 둔다.
const MAX_SETTLE_ROUNDS = 60;

// 테스트가 rAF를 수동 큐로 바꾸거나 timer를 가짜로 바꿔도 측정이 정착하도록, import 시점의 원래 함수를 쓴다.
const realRequestAnimationFrame = globalThis.requestAnimationFrame;
const realSetTimeout = globalThis.setTimeout;

// testing-library의 waitSchedule과 같은 대기. @lynx-js/react를 import하면 테스트 패키지와 다른 인스턴스가 될 수 있다.
// `setTimeout`까지 가짜면 runtime의 timer도 가짜이므로 한 frame만큼 시간을 진행한다. `Date`만 가짜인 테스트의 시계는 건드리지 않는다.
async function waitSchedule() {
  if (rs.isFakeTimers() && globalThis.setTimeout !== realSetTimeout) {
    await rs.advanceTimersByTimeAsync(16);
    return;
  }
  await new Promise((resolve) => realRequestAnimationFrame(() => realSetTimeout(resolve)));
}

// 테스트 환경에는 `lynx.requestAnimationFrame`이 없다. `setup.mjs`가 실제 frame으로 이어 주고, 정착은 남은 frame까지 기다린다.
// 테스트가 자기 구현으로 덮어쓰면 여기서 세지 않는다.
const pendingFrames = new Set();

export function installLynxAnimationFrames(lynx) {
  lynx.requestAnimationFrame = (callback) => {
    const handle = realRequestAnimationFrame((time) => {
      pendingFrames.delete(handle);
      callback(time);
    });
    pendingFrames.add(handle);
    return handle;
  };
  lynx.cancelAnimationFrame = (handle) => {
    pendingFrames.delete(handle);
    globalThis.cancelAnimationFrame(handle);
  };
}

export function cancelLynxAnimationFrames() {
  for (const handle of pendingFrames) globalThis.cancelAnimationFrame(handle);
  pendingFrames.clear();
}

// 런타임이 `flushOptions.emptyPatch`를 붙이는 조건과 같다. 0.123 미만에는 플래그가 없어 직접 판정한다.
export function isNonEmpty(payload) {
  const { patchList, delayedRunOnMainThreadData } = JSON.parse(payload.data);
  return (
    patchList.some((patch) => patch.snapshotPatch?.length > 0) ||
    delayedRunOnMainThreadData?.length > 0
  );
}

/**
 * `action`을 실행하고 commit이 더 생기지 않고 예약된 `lynx.requestAnimationFrame`이 없을 때까지 기다리며 그 사이의 `rLynxChange` payload를 hydration까지 모두 모은다.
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
    for (let round = 0; settledAt !== commits.length || pendingFrames.size > 0; round++) {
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
