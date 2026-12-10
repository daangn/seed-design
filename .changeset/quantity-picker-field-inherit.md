---
"@seed-design/react": minor
"@seed-design/lynx-react": minor
"@seed-design/lynx-react-quantity-picker": minor
---

Field 안에 놓인 QuantityPicker가 Field의 `disabled`·`readOnly`·`invalid`를 물려받습니다. `disabled`·`readOnly`는 QuantityPicker와 Field 중 하나라도 `true`이면 적용되고, `invalid`는 QuantityPicker에 명시한 값이 Field보다 우선합니다. Field 밖에서는 이전과 같습니다.
