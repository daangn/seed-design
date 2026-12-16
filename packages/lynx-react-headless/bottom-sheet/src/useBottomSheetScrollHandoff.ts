import { useMainThreadRef } from "@lynx-js/react";
import type { MainThread } from "@lynx-js/types";
import { useSheetDragContext } from "./engine";

// The sheet does not claim a gesture until the list picks its owner, so only the list's decision uses this distance.
const SCROLL_DECISION_DISTANCE = 4;

export interface UseBottomSheetScrollHandoffOptions {
  /** false면 목록이 스크롤하지 않고, 목록 위에서 시작한 제스처를 시트가 목록 밖에서처럼 판정한다. 기본 true */
  scrollEnabled?: boolean;
  /** scrollTop이 이 값 이하면 위쪽 끝으로 본다. 기본 0 */
  topThreshold?: number;
}

/**
 * Bottom Sheet 안의 세로 `scroll-view`·`list`에 펼칠 props를 돌려준다. `enable-scroll`을 포함한다.
 *
 * 시트가 완전히 열려 있을 때, 제스처를 시작할 때 목록이 스크롤되어 있으면 목록이 받는다. 위쪽 끝에서 시작하면
 * 손가락을 위로 움직일 때 목록이, 아래로 움직일 때 시트가 받는다. 목록이 제스처를 받은 뒤 100ms 안에 이어진
 * 제스처도 시트가 받지 않는다. 시트가 완전히 열려 있지 않으면(가장 큰 snap 지점보다 작게 열려 있으면) 목록 위에서
 * 시작한 제스처도 시트가 받는다. `scrollEnabled`가 false면 목록 위에서 시작한 제스처를 시트가 목록 밖에서처럼
 * 판정하므로, 완전히 열린 세로 시트는 위로 미는 제스처를 받지 않는다. 가로 시트는 목록과 관계없이 제스처를 받는다.
 * 같은 이벤트의 `main-thread:bindscroll`과 touch 핸들러를 직접 넘기면 이 props와 겹치므로 함께 쓰지 않는다.
 * `BottomSheetContent` 밖에서는 판정 없이 `enable-scroll`만 준다.
 */
export function useBottomSheetScrollHandoff(
  options: UseBottomSheetScrollHandoffOptions = {},
): Record<string, unknown> {
  const { scrollEnabled = true, topThreshold = 0 } = options;
  const { gestureOwnerMTRef: ownerRef, handleOnly } = useSheetDragContext();
  const scrollTopMTRef = useMainThreadRef(0);

  // Start position of the gesture this list left `pending`. Gestures another child decided first are not judged.
  const decisionMTRef = useMainThreadRef<{ deciding: boolean; startY: number }>({
    deciding: false,
    startY: 0,
  });

  if (!ownerRef) return { "enable-scroll": scrollEnabled };

  function handleScrollMT(event: { detail: { scrollTop: number } }) {
    "main thread";
    scrollTopMTRef.current = event.detail.scrollTop;
  }

  function handleTouchStartMT(event: MainThread.TouchEvent) {
    "main thread";
    decisionMTRef.current = { deciding: false, startY: event.detail.y };
    // Keep the owner an inner child (a no-drag area) already picked.
    if (ownerRef!.current !== "none") return;

    if (!scrollEnabled) {
      ownerRef!.current = "sheet";
    } else if (scrollTopMTRef.current > topThreshold) {
      ownerRef!.current = "child";
    } else {
      ownerRef!.current = "pending";
      decisionMTRef.current.deciding = true;
    }
  }

  function handleTouchMoveMT(event: MainThread.TouchEvent) {
    "main thread";
    const decision = decisionMTRef.current;

    if (decision.deciding && ownerRef!.current === "pending") {
      const deltaY = event.detail.y - decision.startY;

      if (Math.abs(deltaY) >= SCROLL_DECISION_DISTANCE) {
        decision.deciding = false;
        ownerRef!.current = deltaY > 0 ? "sheet" : "child";
      }
    }

    // The sheet's own touch handler keeps a claimed gesture from reaching an outer sheet. A handle-only
    // sheet has no such handler on its content, so the list does it.
    if (handleOnly && ownerRef!.current !== "none") event.stopPropagation();
  }

  function handleTouchEndMT() {
    "main thread";
    decisionMTRef.current.deciding = false;
    ownerRef!.current = "none";
  }

  return {
    "enable-scroll": scrollEnabled,
    "main-thread:bindscroll": handleScrollMT,
    "main-thread:bindtouchstart": handleTouchStartMT,
    "main-thread:bindtouchmove": handleTouchMoveMT,
    "main-thread:bindtouchend": handleTouchEndMT,
    "main-thread:bindtouchcancel": handleTouchEndMT,
  };
}

/**
 * 웹의 `data-no-drag`에 해당하는 props를 돌려준다. 이 props를 펼친 요소에서 시작한 제스처는 시트가 받지 않는다.
 * `BottomSheetContent` 밖에서는 빈 객체다.
 */
export function useBottomSheetNoDrag(): Record<string, unknown> {
  const { gestureOwnerMTRef: ownerRef, handleOnly } = useSheetDragContext();
  if (!ownerRef) return {};

  function handleTouchStartMT() {
    "main thread";
    ownerRef!.current = "block";
  }

  // Same reason as the list: a handle-only sheet's content does not stop the move.
  function handleTouchMoveMT(event: MainThread.TouchEvent) {
    "main thread";
    event.stopPropagation();
  }

  function handleTouchEndMT() {
    "main thread";
    ownerRef!.current = "none";
  }

  return {
    "main-thread:bindtouchstart": handleTouchStartMT,
    ...(handleOnly ? { "main-thread:bindtouchmove": handleTouchMoveMT } : {}),
    "main-thread:bindtouchend": handleTouchEndMT,
    "main-thread:bindtouchcancel": handleTouchEndMT,
  };
}
