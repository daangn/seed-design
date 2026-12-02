---
"@seed-design/lynx-react": patch
---

iOS에서 SEED 컴포넌트 식별 태그를 `lynx-test-tag` 대신 `ios-platform-accessibility-id`로 넣습니다. Lynx DevTool이 포함된 iOS 앱에서 `lynx-test-tag`가 컴포넌트를 태그 라벨의 접근성 요소 하나로 만들어, 안쪽 요소가 접근성 트리에서 가려지고 `accessibility-label`이 덮이던 문제를 고칩니다. Android 등 다른 플랫폼은 계속 `lynx-test-tag`를 씁니다.
