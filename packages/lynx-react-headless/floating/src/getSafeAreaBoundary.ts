import type { SafeAreaInsets } from "@seed-design/lynx-react-use-safe-area";

import type { Rect } from "./computePosition.js";

/** @internal */
export function toRect(left: number, top: number, right: number, bottom: number): Rect {
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

/**
 * 위치 계산 경계를 반환합니다. `root`와 `container`를 감싸는 rect에서 `insets`를 뺀 안전 영역을 `root`,
 * `container`와 교집합합니다.
 *
 * `container`는 레이어 rect입니다. 화면을 덮는 레이어 안이면 레이어 rect, 그런 레이어 없이 페이지 안이면 `root`를
 * 넘깁니다. inset은 화면 가장자리 기준이므로 `root`와 `container` 중 바깥쪽 가장자리에서 뺍니다. 레이어가 Lynx
 * view 밖까지 덮으면 레이어 가장자리에서, 시트처럼 이미 안전 영역 안쪽에 그려진 레이어 안이면 `root` 가장자리에서
 * 빼므로 inset을 두 번 빼지 않습니다. `relativeTo: "screen"` 기준이 플랫폼마다 달라도 같은 기준으로 측정한
 * rect끼리 계산합니다. `insets`가 없으면 0으로 봅니다.
 */
export function getSafeAreaBoundary(
  root: Rect,
  container: Rect,
  insets: SafeAreaInsets | undefined,
): Rect {
  const safeLeft = Math.min(root.left, container.left) + (insets?.left ?? 0);
  const safeTop = Math.min(root.top, container.top) + (insets?.top ?? 0);
  const safeRight = Math.max(root.right, container.right) - (insets?.right ?? 0);
  const safeBottom = Math.max(root.bottom, container.bottom) - (insets?.bottom ?? 0);
  const left = Math.max(root.left, container.left, safeLeft);
  const top = Math.max(root.top, container.top, safeTop);
  const right = Math.max(left, Math.min(root.right, container.right, safeRight));
  const bottom = Math.max(top, Math.min(root.bottom, container.bottom, safeBottom));
  return toRect(left, top, right, bottom);
}
