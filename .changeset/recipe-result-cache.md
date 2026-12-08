---
"@seed-design/css": patch
"@seed-design/lynx-css": patch
---

recipe 함수가 같은 variant 조합으로 다시 호출되면 이전에 만든 클래스 이름 결과를 그대로 반환합니다. 슬롯 recipe가 반환하는 객체는 고정(frozen) 객체이므로 값을 직접 바꿀 수 없고, 반환 타입도 `Readonly<Record<SlotName, string>>`입니다.
