import { useCallbackRef } from "@radix-ui/react-use-callback-ref";
import { useEffect, useMemo, useRef } from "react";
import { useGlobalInteractionContext } from "./useGlobalInteractionContext";

export interface UseSwipeBackProps {
  /**
   * The threshold to determine whether the swipe back is intentional, by displacement ratio.
   * @default 0.4
   */
  swipeBackDisplacementRatioThreshold?: number;

  /**
   * The threshold to determine whether the swipe back is intentional, by velocity.
   * @default 1
   */
  swipeBackVelocityThreshold?: number;

  onSwipeBackStart?: () => void;
  onSwipeBackMove?: (props: { displacement: number; displacementRatio: number }) => void;
  onSwipeBackEnd?: (props: { swiped: boolean }) => void;
}

export function useSwipeBack(props: UseSwipeBackProps) {
  const {
    swipeBackDisplacementRatioThreshold: displacementRatioThreshold,
    swipeBackVelocityThreshold: velocityThreshold,
  } = props;

  const onSwipeStart = useCallbackRef(props.onSwipeBackStart);
  const onSwipeMove = useCallbackRef(props.onSwipeBackMove);
  const onSwipeEnd = useCallbackRef(props.onSwipeBackEnd);

  const { startSwipeBack, moveSwipeBack, endSwipeBack, resetSwipeBack } =
    useGlobalInteractionContext();

  // Non-null also serves as the one-move-per-frame lock.
  const moveRAFRef = useRef<number | null>(null);

  const cancelPendingMove = useCallbackRef(() => {
    if (moveRAFRef.current !== null) {
      cancelAnimationFrame(moveRAFRef.current);
      moveRAFRef.current = null;
    }
  });

  useEffect(() => {
    return () => {
      cancelPendingMove();
      resetSwipeBack();
    };
  }, [resetSwipeBack, cancelPendingMove]);

  return useMemo(
    () => ({
      activityProps: {
        "data-swipe-back": "",
      } as React.HTMLAttributes<HTMLDivElement>,
      layerProps: {} as React.HTMLAttributes<HTMLDivElement>,
      edgeProps: {
        tabIndex: -1,
        onTouchStart: (e: React.TouchEvent) => {
          // Dismiss input focus before moving the screen, even if the swipe is cancelled.
          const activeElement = e.currentTarget.ownerDocument.activeElement;
          if (
            activeElement &&
            "blur" in activeElement &&
            typeof activeElement.blur === "function"
          ) {
            activeElement.blur();
          }
          const x0 = e.touches[0].clientX;
          const t0 = Date.now();
          cancelPendingMove();
          startSwipeBack({ x0, t0 });
          onSwipeStart();
        },
        onTouchMove: (e: React.TouchEvent) => {
          // rAF lock: process at most once per animation frame
          if (moveRAFRef.current !== null) return;
          const x = e.touches[0].clientX;
          const t = Date.now();
          moveRAFRef.current = requestAnimationFrame(() => {
            moveRAFRef.current = null;
            const ctx = moveSwipeBack({ x, t });
            onSwipeMove({
              displacement: ctx.displacement,
              displacementRatio: ctx.displacementRatio,
            });
          });
        },
        onTouchEnd: () => {
          cancelPendingMove();
          const swiped = endSwipeBack({ displacementRatioThreshold, velocityThreshold });
          onSwipeEnd({ swiped });
        },
        onTouchCancel: () => {
          cancelPendingMove();
          const swiped = endSwipeBack({ displacementRatioThreshold, velocityThreshold });
          onSwipeEnd({ swiped });
        },
      } as React.HTMLAttributes<HTMLElement>,
    }),
    [
      startSwipeBack,
      moveSwipeBack,
      endSwipeBack,
      onSwipeStart,
      onSwipeMove,
      onSwipeEnd,
      cancelPendingMove,
      displacementRatioThreshold,
      velocityThreshold,
    ],
  );
}
