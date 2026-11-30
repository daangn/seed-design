---
id: recipe-transition-logical-shorthand
description: "recipe의 `transition`·`transitionProperty`에 속성 이름을 적거나 물리 속성을 논리 속성 shorthand(`inset-inline`, `padding-block` 등)로 바꿀 때, 또는 iOS·Safari에서만 눌림·hover 하이라이트가 사라질 때 아이템 전체 폭으로 번져 보이는 증상을 조사할 때 읽는다. WebKit이 트랜지션하지 않는 표기와 동작하는 표기, 150ms짜리 증상을 실기기 없이 캡처하는 방법을 다룬다. 값을 주는 선언(`insetInline: ...`)을 shorthand로 쓰는 것 자체에는 적용하지 않는다."
scope: ["packages/qvism-preset/src/recipes/**"]
status: active
verified_at: "2026-11-30"
---

# transition 대상에는 논리 속성 shorthand를 적지 않는다

## 교훈과 다음 행동

- `transitionProperty`나 `transition`의 속성 이름 자리에 `inset-inline` 같은 논리 속성 shorthand를 적지 않는다 → longhand(`inset-inline-start, inset-inline-end`)로 나눠 적는다. 물리 속성(`left, right`)으로 적어도 동작한다.
- 값을 주는 쪽은 shorthand(`insetInline: ...`) 그대로 둬도 된다. 문제가 되는 것은 transition 대상 목록의 표기뿐이다.
- Chrome에서는 재현되지 않으므로 Chromium 기반 검증(Storybook 캡처, headless Chrome)으로는 잡히지 않는다 → transition 대상 표기를 바꿨으면 WebKit에서 따로 본다.
- 증상은 트랜지션 시간(150ms) 동안만 보여 스크린샷으로 잡기 어렵다 → 검증용 사본에서 사라지는 쪽 `transition-duration`만 수십 초로 늘리고 나타나는 쪽은 0초로 둔 뒤, 탭하고 바로 캡처한다. iOS는 가볍게 탭하면 `:active`가 아주 잠깐만 걸리므로 나타나는 쪽에 시간을 두면 하이라이트가 채 보이지 않는다.

## 발생 근거와 적용 조건

- `ceec0011e`(#1744)가 하이라이트의 transition 대상을 `left, right`에서 `inset-inline`으로 바꿨다. `menu.ts`, `list-item.ts`, `accordion.ts`, `select.ts` 네 recipe가 이 표기를 썼고, 2026-11-30에 longhand로 고쳤다. 표기 규칙은 `packages/qvism-preset/AGENTS.md`「규칙」에도 있다.
- 증상: 하이라이트 `::before`가 `inset: 0`에서 눌림·hover 시 `inset-inline: 8px`·radius·배경색으로 바뀌는 구조에서, WebKit은 여백만 즉시 바꾸고 색과 radius만 트랜지션한다. 나타날 때는 티가 나지 않고, 사라질 때 색이 남은 하이라이트가 아이템 전체 폭으로 번져 보인다.
- 검증: iOS 27.2 시뮬레이터의 Safari에서 Menu recipe CSS를 그대로 인라인한 페이지로 세 표기를 비교했다. `inset-inline`은 손을 뗀 직후 하이라이트가 양 끝까지 찼고, `inset-inline-start, inset-inline-end`와 `left, right`는 여백이 색·radius와 함께 풀렸다.
- 확인하지 않은 것: 데스크톱 Safari의 hover, Menu 외 세 recipe의 실제 화면, 다른 논리 속성 shorthand(`padding-inline` 등). WebKit Bugzilla 258813이 `padding-block`에 대해 같은 제약을 다루므로 같은 종류로 본다.

## 변경 이력

- 2026-11-30: Menu hover 전환 비교 작업 중 발견해 기록.
- 2026-11-30: 네 recipe를 longhand로 고치고 표기 규칙을 `packages/qvism-preset/AGENTS.md`에 추가. WebKit 캡처 방법은 규칙에 없어 이 기록을 `active`로 둔다.
