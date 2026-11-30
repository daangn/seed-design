---
"@seed-design/rootage-artifacts": patch
---

햅틱 선택 프리셋의 이름을 변경합니다. 기존 `$haptic.preset.select`는 `$haptic.preset.selection`으로, `system: select`는 `system: selection`으로 변경해야 합니다.

`$haptic.preset.light-feedback`과 `system: lightFeedback`을 제거합니다. 기존 사용처에서는 상호작용에 맞는 햅틱 프리미티브를 선택합니다.
