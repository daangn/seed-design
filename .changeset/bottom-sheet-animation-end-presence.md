---
"@seed-design/react": patch
---

`BottomSheet.Root`, `SidePanel.Root`, `SwipeableMenuSheet.Root`의 `onAnimationEnd`와 `ResponsiveDialog.Root`·`ResponsiveSidePanel.Root`의 `bottomSheetRootProps.onAnimationEnd`, `ResponsiveSidePanel.Root`의 `sidePanelRootProps.onAnimationEnd`가 실제 열림·닫힘 애니메이션이 끝났을 때 호출됩니다.

- 이전에는 열 때도 200ms 타이머로 호출해 열림 애니메이션보다 먼저 불렸고, SidePanel은 닫힘 애니메이션(300ms)보다도 먼저 불렸습니다. 이제 content 요소의 CSS 애니메이션이 끝날 때 호출합니다.
- controlled `open` prop을 바꿔 열고 닫을 때도 호출합니다. 이전에는 Trigger, CloseButton 같은 내부 입력으로 바꿀 때만 호출했습니다.
- 애니메이션이 끝나기 전에 열림 상태가 다시 바뀌면 중단된 애니메이션에는 호출하지 않습니다. controlled 소유자가 `onOpenChange`로 받은 변경을 반영하지 않을 때도 호출하지 않습니다.
- `defaultOpen`으로 열린 채 mount되면 열림 애니메이션이 끝난 뒤 `true`로 호출합니다.
