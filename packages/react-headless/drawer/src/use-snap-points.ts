import React from "react";
import { TRANSITIONS } from "./constants";
import { isVertical, set } from "./helpers";
import type { DrawerDirection } from "./types";

export function useSnapPoints({
  activeSnapPoint,
  setActiveSnapPoint,
  snapPoints,
  drawerRef,
  overlayRef,
  fadeFromIndex,
  onSnapPointChange,
  direction = "bottom",
  container,
}: {
  activeSnapPoint: number | string | null;
  setActiveSnapPoint(snapPoint: number | null | string): void;
  snapPoints?: (number | string)[];
  fadeFromIndex?: number;
  drawerRef: React.RefObject<HTMLDivElement | null>;
  overlayRef: React.RefObject<HTMLDivElement | null>;
  onSnapPointChange(activeSnapPointIndex: number): void;
  direction?: DrawerDirection;
  container?: HTMLElement | null | undefined;
}) {
  const [windowDimensions, setWindowDimensions] = React.useState(
    typeof window !== "undefined"
      ? {
          innerWidth: window.innerWidth,
          innerHeight: window.innerHeight,
        }
      : undefined,
  );

  React.useEffect(() => {
    function onResize() {
      setWindowDimensions({
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
      });
    }

    window.addEventListener("resize", onResize);

    return () => window.removeEventListener("resize", onResize);
  }, []);

  const activeSnapPointIndex = React.useMemo(
    () => snapPoints?.findIndex((snapPoint) => snapPoint === activeSnapPoint) ?? null,
    [snapPoints, activeSnapPoint],
  );

  const shouldFade =
    (snapPoints &&
      snapPoints.length > 0 &&
      (fadeFromIndex || fadeFromIndex === 0) &&
      !Number.isNaN(fadeFromIndex) &&
      snapPoints[fadeFromIndex] === activeSnapPoint) ||
    !snapPoints;

  const snapPointsOffset = React.useMemo(() => {
    const containerSize = container
      ? {
          width: container.getBoundingClientRect().width,
          height: container.getBoundingClientRect().height,
        }
      : typeof window !== "undefined"
        ? { width: window.innerWidth, height: window.innerHeight }
        : { width: 0, height: 0 };

    return (
      snapPoints?.map((snapPoint) => {
        // FIXME
        // 1 -> container 100% << expected
        // 0.5 -> container 50% << expected
        // 300px -> 300 -> 300px << expected
        // 15rem -> 15 -> 15px << this makes no sense, should fix or disallow

        const isPx = typeof snapPoint === "string";
        let snapPointAsNumber = 0;

        if (isPx) {
          snapPointAsNumber = Number.parseInt(snapPoint, 10);
        }

        if (isVertical(direction)) {
          const height = isPx
            ? snapPointAsNumber
            : windowDimensions
              ? snapPoint * containerSize.height
              : 0;

          if (windowDimensions) {
            return direction === "bottom"
              ? containerSize.height - height
              : -containerSize.height + height;
          }

          return height;
        }

        const width = isPx
          ? snapPointAsNumber
          : windowDimensions
            ? snapPoint * containerSize.width
            : 0;

        if (windowDimensions) {
          return direction === "right" ? containerSize.width - width : -containerSize.width + width;
        }

        return width;
      }) ?? []
    );
  }, [snapPoints, windowDimensions, container, direction]);

  const snapToPoint = React.useCallback(
    (dimension: number) => {
      const newSnapPointIndex =
        snapPointsOffset?.findIndex((snapPointDim) => snapPointDim === dimension) ?? null;

      onSnapPointChange(newSnapPointIndex);

      set(drawerRef.current, {
        transition: `transform ${TRANSITIONS.ENTER_DURATION}s ${TRANSITIONS.CONTENT_ENTER_TIMING_FUNCTION}`,
        transform: isVertical(direction)
          ? `translate3d(0, ${dimension}px, 0)`
          : `translate3d(${dimension}px, 0, 0)`,
      });

      if (
        snapPointsOffset &&
        newSnapPointIndex !== snapPointsOffset.length - 1 &&
        fadeFromIndex !== undefined &&
        newSnapPointIndex !== fadeFromIndex &&
        newSnapPointIndex < fadeFromIndex
      ) {
        if (fadeFromIndex !== 0) {
          set(overlayRef.current, {
            transition: `opacity ${TRANSITIONS.EXIT_DURATION}s ${TRANSITIONS.OVERLAY_EXIT_TIMING_FUNCTION}`,
            opacity: "0",
          });
        }
      } else {
        set(overlayRef.current, {
          transition: `opacity ${TRANSITIONS.ENTER_DURATION}s ${TRANSITIONS.OVERLAY_ENTER_TIMING_FUNCTION}`,
          opacity: "1",
        });
      }

      setActiveSnapPoint(snapPoints?.[Math.max(newSnapPointIndex, 0)] ?? null);
    },
    [
      drawerRef,
      overlayRef,
      snapPoints,
      snapPointsOffset,
      fadeFromIndex,
      direction,
      onSnapPointChange,
      setActiveSnapPoint,
    ],
  );

  React.useEffect(() => {
    if (activeSnapPoint) {
      const newIndex = snapPoints?.findIndex((snapPoint) => snapPoint === activeSnapPoint) ?? -1;

      if (snapPointsOffset && newIndex !== -1 && typeof snapPointsOffset[newIndex] === "number") {
        snapToPoint(snapPointsOffset[newIndex] as number);
      }
    }
  }, [activeSnapPoint, snapPoints, snapPointsOffset, snapToPoint]);

  function getPercentageDragged(absDraggedDistance: number, isDraggingDown: boolean) {
    if (
      !snapPoints ||
      typeof activeSnapPointIndex !== "number" ||
      !snapPointsOffset ||
      fadeFromIndex === undefined
    )
      return null;

    // If this is true we are dragging to a snap point that is supposed to have an overlay
    const isOverlaySnapPoint = activeSnapPointIndex === fadeFromIndex - 1;
    const isOverlaySnapPointOrHigher = activeSnapPointIndex >= fadeFromIndex;

    if (isOverlaySnapPointOrHigher && isDraggingDown) {
      return 0;
    }

    // Don't animate, but still use this one if we are dragging away from the overlaySnapPoint
    if (isOverlaySnapPoint && !isDraggingDown) return 1;
    if (!shouldFade && !isOverlaySnapPoint) return null;

    // Either fadeFrom index or the one before
    const targetSnapPointIndex = isOverlaySnapPoint
      ? activeSnapPointIndex + 1
      : activeSnapPointIndex - 1;

    if (fadeFromIndex === 0 && activeSnapPointIndex === 0) {
      let firstSnapPoint = snapPoints[0];

      if (typeof firstSnapPoint === "string") {
        firstSnapPoint = Number.parseInt(firstSnapPoint, 10);
      }

      const snapPointDistance = firstSnapPoint;
      const percentageDragged = absDraggedDistance / Math.abs(snapPointDistance);
      return percentageDragged;
    }

    // Get the distance from overlaySnapPoint to the one before or vice-versa to calculate the opacity percentage accordingly
    const snapPointDistance = isOverlaySnapPoint
      ? snapPointsOffset[targetSnapPointIndex] - snapPointsOffset[targetSnapPointIndex - 1]
      : snapPointsOffset[targetSnapPointIndex + 1] - snapPointsOffset[targetSnapPointIndex];

    const percentageDragged = absDraggedDistance / Math.abs(snapPointDistance);

    if (isOverlaySnapPoint) {
      return 1 - percentageDragged;
    }

    return percentageDragged;
  }

  return {
    shouldFade,
    getPercentageDragged,
    activeSnapPointIndex,
    snapToPoint,
    snapPointsOffset,
  };
}
