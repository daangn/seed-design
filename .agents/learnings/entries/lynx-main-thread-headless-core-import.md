---
id: lynx-main-thread-headless-core-import
description: Lynx `"main thread"` 함수에서 `@seed-design/headless-core`의 순수 함수나 session(`createSliderDrag` 등)을 부르도록 제스처 계산을 옮기거나, 그 import에 `with { runtime: "shared" }`를 붙일지·lint 심각도를 정하거나, core를 import한 뒤 `main-thread.js`가 크게 늘어난 원인을 찾을 때 읽는다. 패키지 이름 shared import가 iOS·Android·rstest에서 동작한 근거, 속성을 빠뜨렸을 때의 증상(빌드 통과, 호출 시 `not a function`), core `lib/` 단일 파일이 tree-shake되지 않는 크기 비용을 다룬다. 같은 패키지 안의 상대 경로 shared import에는 `packages/lynx-react/AGENTS.md`「런타임 불변식」을 따른다.
scope: ["packages/utils/headless-core/**", "packages/lynx-react-headless/**", "packages/lynx-react/**", "tools/oxlint-plugin/**"]
status: active
verified_at: "2026-12-11"
---

# main thread 함수는 headless-core를 패키지 이름 shared import로 부를 수 있다

## 교훈과 다음 행동

- `import { createSliderDrag, snapSliderValue } from "@seed-design/headless-core" with { runtime: "shared" }`는 main thread 함수에서 동작한다. headless 패키지 소스에 이 import를 두면 `tsc` 빌드가 속성을 `lib/`에 그대로 남기고, 앱이 그 `lib/`를 소비해도 동작한다. main thread에서 만든 session 객체는 `useMainThreadRef`에 넣어 다음 터치 이벤트에서 이어 쓸 수 있다.
- 속성을 빠뜨리면 빌드는 경고 없이 통과하고, main thread에서 import한 이름이 `undefined`가 되어 첫 호출에서 `TypeError`가 난다(기기 `not a function`, rstest `createSliderDrag is not a function`). 기기에서 처음 만져야 드러나므로 lint는 error로 막는다.
- core 패키지 루트를 import하면 core `lib/index.js`(bunchee 단일 파일) 전체가 들어간다. `lib/` 최상위의 `primitive(...).define(...)`·`dismissGuard(...)` 호출이 부수 효과로 남아 쓰지 않는 behavior·primitive까지 제거되지 않기 때문이다. main thread에서 shared import하면 `main-thread.js`가 약 17KB(minify 후) 늘고, background 코드에서 일반 import해도 두 스레드 번들이 모두 비슷하게 는다. 같은 함수를 `src/` 경유(barrel이든 `slider.ts` 직접이든)로 가져오면 약 1.5KB만 는다. 크기를 줄이려면 하위 경로 export나 빌드 방식 변경이 필요하고, 둘 다 core의 공개 진입점·빌드 설정을 바꾸므로 사용자 확인을 받는다.

## 발생 근거와 적용 조건

- 측정: `examples/lynx-spa`에 임시 화면과 rspeedy 설정을 두고 production build(`DEBUG=rspeedy`로 `.lynx/<entry>/main-thread.js` 확인)를 비교했다. core 없는 기준 48.7KB, 루트 shared import(lib) 66.0KB, `src/index.ts` shared import 50.2KB, `src/slider.ts` shared import 50.2KB, 속성 없는 import 66.1KB였다. 속성 없는 import는 background 번들에도 core 전체가 들어갔다(48.0KB → 66.3KB).
- 기기: 당근 앱 alpha의 Lynx 렌더러로 iOS 시뮬레이터와 Android 에뮬레이터에서 같은 bundle을 열고 수평 드래그를 두 번 보냈다. shared import 변형은 모두 값이 터치 위치를 따라 바뀌고 session 생성 1회, commit 2회였다. 속성 없는 변형은 두 플랫폼 모두 `typeof createSliderDrag`가 `undefined`였다.
- rstest: `createLynxRstestConfig`의 dual-thread render에서 `fireEvent.touchstart`·`touchmove`·`touchend`로 같은 결과를 재현했다. 테스트도 core `lib/`를 해석한다.
- 적용 조건: `@lynx-js/react` catalog 버전과 core `package.json`의 `exports`가 `lib/index.js` 하나일 때다. core 빌드가 모듈을 보존하거나 하위 경로 export가 생기면 크기 항목을 다시 잰다.

## 변경 이력

- 2026-12-11: main thread의 core shared import 검증 spike에서 기록했다.
