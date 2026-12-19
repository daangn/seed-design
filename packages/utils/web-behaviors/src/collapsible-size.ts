/** @internal */
export interface CollapsibleDimensions {
  readonly width: number;
  readonly height: number;
}

/** @internal */
export function measureCollapsibleContent(node: HTMLElement | null): CollapsibleDimensions {
  if (!node) return { width: 0, height: 0 };

  return {
    width: node.scrollWidth,
    height: node.scrollHeight,
  };
}

/** @internal */
export function observeCollapsibleSize(
  node: HTMLElement | null,
  onMeasure: (size: CollapsibleDimensions) => void,
): () => void {
  if (!node) return () => {};

  const report = () => {
    onMeasure(measureCollapsibleContent(node));
  };

  report();

  if (typeof ResizeObserver === "undefined") {
    return () => {};
  }

  const observer = new ResizeObserver(() => {
    report();
  });

  observer.observe(node);

  return () => observer.disconnect();
}

/** @internal */
export function getCollapsibleSizeVars(
  size: CollapsibleDimensions | undefined,
  open: boolean,
): Readonly<Record<string, string | undefined>> {
  return {
    "--seed-collapsible-content-height": open && size ? `${size.height}px` : undefined,
    "--seed-collapsible-content-width": open && size ? `${size.width}px` : undefined,
  };
}
