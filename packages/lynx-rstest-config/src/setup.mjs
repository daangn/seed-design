import { afterEach, beforeAll, beforeEach } from "@rstest/core";

// Must stay before `./commits.mjs`: see `timers.mjs`.
import { clearPendingTimers, startTrackingTimers } from "./timers.mjs";
import { cancelLynxAnimationFrames, installLynxAnimationFrames } from "./commits.mjs";

// testing-library는 테스트가 끝날 때마다 `lynxTestingEnv.reset()`으로 thread 전역을 다시 주입한다.
// 첫 테스트 앞에는 이 reset이 없어, 테스트 파일이 import한 module이 바꾼 상태가 남는다.
// 예: BottomSheet 엔진(`@lynx-js/motion`)을 import하면 그 파일의 첫 dual-thread render가 hydration commit을 보내지 않는다.
// 첫 테스트도 다른 테스트와 같은 환경에서 시작하도록 한 번 reset한다.
beforeAll(() => {
  globalThis.lynxTestingEnv.reset();
  startTrackingTimers();
});

// reset이 `lynx`를 새로 만들므로 테스트마다 설치한다. 테스트 파일의 `beforeEach`가 다시 덮어쓸 수 있다.
beforeEach(() => {
  // Cleared here rather than in afterEach so timers scheduled by testing-library's cleanup are included.
  clearPendingTimers();
  installLynxAnimationFrames(globalThis.lynxTestingEnv.backgroundThread.globalThis.lynx);
  installLynxAnimationFrames(globalThis.lynxTestingEnv.mainThread.globalThis.lynx);
});

// 다음 테스트의 새 `lynx`에서 이전 테스트의 frame이 실행되지 않게 한다.
afterEach(() => {
  cancelLynxAnimationFrames();
});
