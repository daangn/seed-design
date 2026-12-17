---
"@seed-design/css": minor
"@seed-design/lynx-css": minor
"@seed-design/rootage-artifacts": patch
---

FloatingActionButton의 높이와 아이콘 크기를 `extended` 여부와 관계없이 같게 맞춥니다.

- 높이: `extended={false}`일 때 56px에서 48px로 바뀌어, `extended={true}`와 같은 48px이 됩니다.
- 아이콘: `extended={true}`일 때 16px, `extended={false}`일 때 24px에서 모두 20px로 바뀝니다.

펼침과 접힘을 오갈 때 FAB 높이가 바뀌지 않으므로, FAB 위에 쌓인 요소가 더 이상 위아래로 움직이지 않습니다.
