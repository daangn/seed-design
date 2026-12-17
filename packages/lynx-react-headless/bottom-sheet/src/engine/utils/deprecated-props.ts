import type { SheetRootProps } from "../types";

type DeprecatedSheetProp =
  | "dismissThreshold"
  | "flingEnabled"
  | "claimedGestureAngles"
  | "rubberBand";

const replacements: Record<DeprecatedSheetProp, string | undefined> = {
  dismissThreshold: "closeThreshold",
  flingEnabled: "snapToSequentialPoint",
  claimedGestureAngles: undefined,
  rubberBand: undefined,
};

const warnedProps = new Set<DeprecatedSheetProp>();

/** 넘겨받은 deprecated 드래그 prop마다 개발 빌드에서 한 번 경고한다. */
export function warnDeprecatedSheetProps(props: SheetRootProps): void {
  if (process.env.NODE_ENV === "production") return;

  for (const prop of Object.keys(replacements) as DeprecatedSheetProp[]) {
    if (props[prop] === undefined || warnedProps.has(prop)) continue;
    warnedProps.add(prop);
    const replacement = replacements[prop];
    console.warn(
      `[@seed-design/lynx-react-bottom-sheet] \`${prop}\` is deprecated, has no effect, and will be removed in the next major version.${replacement ? ` Use \`${replacement}\` instead.` : ""}`,
    );
  }
}

/** 테스트에서 prop별 1회 경고 상태를 초기화한다. */
export function resetDeprecatedSheetPropWarnings(): void {
  warnedProps.clear();
}
