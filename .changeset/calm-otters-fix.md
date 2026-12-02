---
"@seed-design/react": patch
---

`MannerTempEmote`의 접근성 속성과 `level` prop 전환 동작을 수정합니다.

- 장식용 이모트 이미지에 기본 `alt=""` 속성을 추가합니다.
- `level` prop을 전달한 상태와 생략한 상태 사이를 전환할 때 렌더링 오류가 발생하던 문제를 수정합니다.
