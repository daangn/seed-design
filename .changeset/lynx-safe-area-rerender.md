---
"@seed-design/lynx-react": patch
"@seed-design/lynx-react-use-safe-area": patch
---

safe area inset이나 global props가 바뀔 때 safe area를 쓰지 않는 `Box`·`HStack`·`VStack`·`Skeleton` 등이 모두 다시 렌더링되던 문제를 수정합니다.

- style prop을 받는 컴포넌트는 padding·bleed prop에 `"safeArea"`를 지정했을 때만 inset 변경을 구독합니다.
- `SeedProvider`의 `safeAreaInsets`나 `SafeAreaProvider`로 inset을 받는 `useSafeArea`는 `globalPropsMode: "event"`에서 global props가 바뀌어도 다시 렌더링되지 않습니다.
