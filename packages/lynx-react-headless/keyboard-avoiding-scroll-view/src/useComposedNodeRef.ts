import { useMemo, type Ref } from "@lynx-js/react";
import type { NodesRef } from "@lynx-js/types";

/** @internal */
export interface NodeRefObject {
  current: NodesRef | null;
}

/**
 * Connects both the internal ref read by the avoidance engine and the consumer ref. Without a
 * consumer ref, uses the internal ref as is.
 * @internal
 */
export function useComposedNodeRef(
  internalRef: NodeRefObject,
  forwardedRef: Ref<NodesRef> | undefined,
): Ref<NodesRef> {
  return useMemo<Ref<NodesRef>>(() => {
    if (!forwardedRef) return internalRef;

    return (node: NodesRef | null) => {
      internalRef.current = node;

      if (typeof forwardedRef === "function") {
        forwardedRef(node);
      } else {
        forwardedRef.current = node;
      }
    };
  }, [internalRef, forwardedRef]);
}
