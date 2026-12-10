---
"@seed-design/react": minor
"@seed-design/lynx-react": minor
---

Field의 header, description, errorMessage, 글자 수, footer를 렌더할지 계산하는 `resolveFieldSlots`를 추가합니다. `null`, `undefined`, `false`, `""`는 값이 없는 것으로 봅니다. errorMessage는 `invalid`일 때만 표시하고, 그동안 description은 `"assistive"`(화면에서는 숨기고 보조 기술에는 남김)로 돌려줍니다.

Registry의 form snippet(text-field, select, slider 등)이 이 함수를 쓰므로, 새 snippet은 `@seed-design/react` 3.7.0, `@seed-design/lynx-react` 1.7.0 이상이 필요합니다.
