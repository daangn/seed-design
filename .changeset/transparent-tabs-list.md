---
"@seed-design/css": minor
"@seed-design/lynx-css": minor
"@seed-design/rootage-artifacts": patch
---

Tabs에 `tone` variant를 추가합니다. `TabsRoot`에 `tone="transparent"`를 지정하면 `TabsList`가 배경을 그리지 않아, Bottom Sheet처럼 `bg.layerDefault`가 아닌 표면 위에서도 부모 표면의 색이 그대로 보입니다. 기본값 `layer`는 기존과 같이 `bg.layerDefault` 배경을 그립니다.

- Rootage `tablist` 컴포넌트 명세에서 `root.color`를 제거합니다. Tabs 목록 배경은 Recipe의 `tone` variant가 `bg.layerDefault` 토큰을 직접 참조합니다.
