---
id: lynx-active-state-overlays
description: Lynx Recipe·styled 컴포넌트에서 선택 상태에 따라 눌림 overlay 색이 달라, 놓는 순간 선택이 바뀌면 색이 튀는 문제를 다룰 때 읽는다(Checkbox checkmark, SegmentedControl 등). 상태별로 색을 고정한 overlay를 두고 trigger의 `pressed` variant와 slot의 상태 variant class로 켜는 방법과, 눌림 시작 선택 상태 스냅샷을 쓰지 않는 이유를 다룬다. 선택 상태와 무관한 단일 눌림 색에는 적용하지 않는다.
scope: ["packages/lynx-qvism-preset/**", "packages/lynx-css/**", "packages/lynx-react/**", "packages/lynx-react-headless/**"]
status: active
related: ["lynx-headless-tree-parity"]
verified_at: "2026-09-29"
---

# 선택 상태별 눌림 색은 고정 overlay와 상태 class selector로 표현한다

## 교훈과 다음 행동

- 눌림 overlay의 색이 선택 상태에 따라 다르면 overlay 하나의 색을 상태로 바꾸지 않는다. 놓는 순간 tap이 선택을 바꾸면 fade-out 중인 overlay 색이 바뀐다. 눌림 시작 선택 상태를 Background에서 스냅샷해 색을 고정하지도 않는다. 다음 눌림 시작 때 이전 스냅샷 색이 먼저 보인다.
- 대신 상태마다 색을 고정한 overlay slot을 둔다(예: checkmark의 `background`·`selectedBackground`). trigger Recipe의 `pressed: true`(enabled 조건과 compound)에 `& .<slot>--<state>_<value>` selector를 써서 현재 상태에 맞는 overlay만 `opacity: 1`로 켠다. qvism은 모든 slot에 모든 variant class(`--checked_false` 등)를 붙이므로 상태 gate에 쓸 수 있다. 조건이 둘이면 `.slot--checked_false.slot--indeterminate_false`처럼 class를 이어 쓴다.
- trigger는 `:active`가 아니라 `pressed` variant다. 눌림 색이 스크롤 안 지연·취소를 따라야 하기 때문이다(`packages/lynx-qvism-preset/AGENTS.md`「상태와 slot」).

## 발생 근거와 적용 조건

- DES-2635에서 Lynx Checkbox의 checkmark `pressed` variant와 ghost overlay 눌림 시작 스냅샷을 제거하고 `background`(선택 전 색)·`selectedBackground`(선택 후 색) overlay를 checkbox root의 `:active` 상태 selector로 켰다.
- iOS PlayLynx(iOS 26.6, SDK 1.4.0)의 `lynx-spa` production bundle로 `lynx/checkbox/brand`에서 확인했다: ghost checked는 carrot-200, ghost unchecked는 회색 overlay, square checked는 brand pressed, square unchecked는 transparent pressed 색으로 눌렸고 놓은 뒤 선택이 바뀌었다. `lynx/checkbox/disabled`는 누르는 동안과 놓은 뒤 화면 차이가 없었다. Lynx는 `:active` 조상 뒤의 복합 class 후손 selector를 적용했다.

## 변경 이력

- 2026-09-29: DES-2635 Checkbox Headless 분리·Recipe `:active` 전환에서 처음 기록했다.
- 2026-10-22: Lynx 1.0 dev 병합 후 브랜치 전제·낡은 참조를 정리했다. 실행 재검증은 하지 않았다. `pressSelectionRef`가 #2364(`ac073875b`)에서 사라져 SegmentedControl 잔존 문장을 지웠다.
- 2026-11-18: 눌림 상태 캡처 방법을 저장소 밖 Lynx 검증 절차로 옮겼다.
- 2026-12-10: Lynx Recipe가 `:active`를 쓰지 않게 되어 overlay를 켜는 trigger를 `pressed` variant로 바꿨다. 실행 재검증은 하지 않았다.
