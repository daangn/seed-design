---
"@seed-design/css": minor
"@seed-design/lynx-css": minor
"@seed-design/rootage-artifacts": patch
---

FloatingActionButton의 높이와 아이콘 크기를 `extended` 여부와 관계없이 48px, 20px로 맞춥니다.

- `extended={true}`: 아이콘이 16px에서 20px로 커집니다. 높이는 48px 그대로입니다.
- `extended={false}`: 높이가 56px에서 48px로, 아이콘이 24px에서 20px로 작아집니다.

펼침과 접힘을 오갈 때 FAB 높이가 바뀌지 않으므로, FAB 위에 쌓인 요소가 더 이상 위아래로 움직이지 않습니다.
