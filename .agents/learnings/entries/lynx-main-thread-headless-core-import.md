---
id: lynx-main-thread-headless-core-import
description: Lynx `"main thread"` 함수에서 `@seed-design/headless-core`의 순수 함수나 session(`createPullSession`·`stepPull`·`stepSheetDrag` 등)을 부르도록 제스처 계산을 옮기거나, 그 import에 `with { runtime: "shared" }`를 붙일지·lint 심각도를 정하거나, core를 import한 뒤 `main-thread.js`가 크게 늘어난 원인을 찾을 때 읽는다. 패키지 이름 shared import가 iOS·Android·rstest에서 동작한 근거, 속성을 빠뜨렸을 때의 증상(빌드 통과, 호출 시 `not a function`), core 최상위 primitive를 pure IIFE로 감싸야 루트 import가 tree-shake되는 이유를 다룬다. 같은 패키지 안의 상대 경로 shared import에는 `packages/lynx-react/AGENTS.md`「런타임 불변식」을 따른다.
scope: ["packages/utils/headless-core/**", "packages/lynx-react-headless/**", "packages/lynx-react/**", "tools/oxlint-plugin/**"]
status: active
verified_at: "2026-12-11"
---

# main thread 함수는 headless-core를 패키지 이름 shared import로 부를 수 있다

## 교훈과 다음 행동

- `import { createPullSession, stepPull } from "@seed-design/headless-core" with { runtime: "shared" }`처럼 패키지 이름 shared import는 main thread 함수에서 동작한다(검증은 당시 export였던 slider session `createSliderDrag`로 했다). headless 패키지 소스에 이 import를 두면 `tsc` 빌드가 속성을 `lib/`에 그대로 남기고, 앱이 그 `lib/`를 소비해도 동작한다. main thread에서 만든 session 객체는 `useMainThreadRef`에 넣어 다음 터치 이벤트에서 이어 쓸 수 있다.
- 속성을 빠뜨리면 빌드는 경고 없이 통과하고, main thread에서 import한 이름이 `undefined`가 되어 첫 호출에서 `TypeError`가 난다(기기 `not a function`, rstest `createSliderDrag is not a function`). 기기에서 처음 만져야 드러나므로 lint는 error로 막는다.
- core 패키지 루트 import는 쓰는 함수만 번들에 남는다. core `lib/index.js`는 bunchee 단일 파일이라, 최상위 `primitive(...).use(...).define(...)` 호출이 부수 효과로 남으면 쓰지 않는 primitive까지 모두 들어간다(main-thread.js 약 +17KB). 그래서 core의 모듈 최상위 primitive 정의는 `/*#__PURE__*/ (() => primitive(...).use(...).define(...))()`처럼 annotation 붙은 IIFE로 감싼다. 체인 앞에 `/*#__PURE__*/`만 붙이면 SWC(bunchee 빌드와 ReactLynx 변환 모두)가 annotation을 안쪽 `.use()` 호출에만 적용해 바깥 `.define()` 호출이 남는다. 새 primitive를 추가하거나 main-thread.js가 다시 크게 늘면 이 형태가 지켜졌는지 먼저 본다.

## 발생 근거와 적용 조건

- 측정: `examples/lynx-spa`에 임시 화면과 rspeedy 설정을 두고 production build(`DEBUG=rspeedy`로 `.lynx/<entry>/main-thread.js` 확인)를 비교했다. 수정 전에는 core 없는 기준 48.7KB, 루트 shared import(lib) 66.0KB, `src/index.ts` shared import 50.2KB, `src/slider.ts` shared import 50.2KB, 속성 없는 import 66.1KB였고, 속성 없는 import는 background 번들에도 core 전체가 들어갔다(48.0KB → 66.3KB). IIFE로 감싼 뒤 다른 최소 설정(entry별 `pluginReactLynx`만)에서 다시 잰 결과, 루트 shared import의 main-thread.js 증가분은 16.9KB에서 1.2KB로, 루트 일반 import의 background 증가분은 17.9KB에서 2.2KB로 줄어 `src/` 경유와 0.2KB 안쪽으로 같아졌다. 체인 앞에 `/*#__PURE__*/`만 붙인 형태는 1.2KB만 줄었다.
- 기기: host 앱의 Lynx 렌더러로 iOS 시뮬레이터와 Android 에뮬레이터에서 같은 bundle을 열고 수평 드래그를 두 번 보냈다. shared import 변형은 모두 값이 터치 위치를 따라 바뀌고 session 생성 1회, commit 2회였다. 속성 없는 변형은 두 플랫폼 모두 `typeof createSliderDrag`가 `undefined`였다.
- rstest: `createLynxRstestConfig`의 dual-thread render에서 `fireEvent.touchstart`·`touchmove`·`touchend`로 같은 결과를 재현했다. 테스트도 core `lib/`를 해석한다.
- 적용 조건: `@lynx-js/react` catalog 버전과 core `package.json`의 `exports`가 `lib/index.js` 하나(bunchee 단일 파일)일 때다. core 빌드가 모듈을 보존하거나 하위 경로 export가 생기면 크기 항목을 다시 잰다.

## 변경 이력

- 2026-12-11: main thread의 core shared import 검증 spike에서 기록했다.
- 2026-12-11: core 최상위 primitive를 pure IIFE로 감싸 루트 import 크기 비용을 없앤 결과와 SWC annotation 함정을 반영했다.
- 2026-12-14: slider session이 `sliderPrimitive` 안으로 들어가 `createSliderDrag`가 core 루트 export에서 빠졌다. 예시 import를 지금 main thread가 쓰는 pull session으로 바꾸고, 근거의 이름은 검증 당시대로 두었다.
