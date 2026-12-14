---
"@seed-design/lynx-react": minor
---

`BottomSheetRoot` (`BottomSheet.Root`) and `MenuSheetRoot` (`MenuSheet.Root`) now drag by the same rules as the web Drawer. Users will notice these changes when they drag a sheet:

- One snap point (every `MenuSheet`, and `BottomSheet` with the default `['fit']`): releasing the sheet closes it when it moved a quarter of its size toward closing (at most a quarter of the screen size) or moved fast toward closing. Otherwise it returns to the snap point. Once a drag has started, the sheet resists being pulled above the snap point. Before, it closed past 15% of the screen height or by a projected fling.
- `BottomSheet` with two or more snap points: a slow release goes to the nearest snap point and never closes the sheet. A fast release moves to the next higher or lower snap point and skips snap points at the same height, and a very fast one goes to the highest snap point or closes the sheet. The sheet stops at the highest snap point instead of stretching past it.
- `enableDragToClose={false}`: a sheet with one snap point does not drag at all. With two or more snap points, it stops at the lowest snap point and a fast release returns to it.
- A vertical sheet does not drag for 500ms after it starts opening, and with two or more snap points, after it starts snapping to the highest one.
- A vertical sheet resting fully open does not drag toward opening, and moves within 100ms after such a blocked move do not drag it either. It drags toward opening only while it sits below its fully open position or after the drag has started toward closing. Horizontal sheets drag both ways.
- A drag more than 10px toward closing starts at any angle. Within 10px toward closing, the sheet takes the drag only when it moves more along the sheet's axis than across it. With `handleOnly`, a drag on the Handle starts without this direction check.
- `BottomSheetBody`, `MenuSheet` lists and lists that use `useBottomSheetScrollHandoff()` keep the gesture only while the sheet is fully open. Below that position the sheet takes the gesture, even on a scrolled list. After the list takes a gesture, the sheet does not drag for 100ms. Areas that use `useBottomSheetNoDrag()` still never drag the sheet.
- Horizontal `BottomSheet`s (`side` `left`, `right`, `start`, `end`) skip the scroll handoff and the 500ms lock. With one snap point they draw past their opened size with resistance, and `onPositionChange` reports that position.
- Release speeds (400px/s, 2000px/s) are the average from touchstart to release, including any time the finger held still. `resolveRelease` receives that average as `velocity` (px/s), not the speed at release.

New props on both roots: `closeThreshold` (default `0.25`) sets the fraction a sheet with one snap point must travel to close. `snapToSequentialPoint` (default `false`) makes every fast release of a `BottomSheet` with two or more snap points move one snap point.

Deprecated props on both roots: `dismissThreshold`, `flingEnabled`, `claimedGestureAngles` and `rubberBand` no longer have an effect. Development builds warn once per prop. They will be removed in the next major version.
