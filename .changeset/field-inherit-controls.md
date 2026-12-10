---
"@seed-design/react": minor
"@seed-design/lynx-react": minor
"@seed-design/lynx-react-checkbox": minor
"@seed-design/lynx-react-switch": minor
"@seed-design/lynx-react-slider": minor
---

Field 안에 놓인 control이 Field의 상태를 물려받습니다. `disabled`·`readOnly`는 control과 Field 중 하나라도 `true`이면 적용되고, `invalid`·`required`는 control에 명시한 값이 Field보다 우선합니다. Field 밖에서는 이전과 같습니다.

- `@seed-design/react`: Checkbox와 Switch는 `disabled`·`invalid`·`required`를, Slider는 `disabled`·`readOnly`·`invalid`를, Select는 네 상태를 모두 물려받습니다. Field가 disabled이면 Slider를 더 이상 드래그하거나 키보드로 바꿀 수 없습니다. Slider thumb은 Field에서 label·description 연결만 받고, 상태 `aria-*`는 물려받은 상태로 정합니다.
- `@seed-design/lynx-react`, `@seed-design/lynx-react-checkbox`, `@seed-design/lynx-react-switch`: Checkbox와 Switch가 Field의 `disabled`를 물려받습니다.
- `@seed-design/lynx-react`, `@seed-design/lynx-react-slider`: Slider가 Field의 `disabled`·`readOnly`·`invalid`를 물려받습니다.

`readOnly` 상태가 없는 Checkbox와 Switch는 Field의 `readOnly`를 무시합니다.
