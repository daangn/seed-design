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

export function resetDeprecatedSheetPropWarnings(): void {
  warnedProps.clear();
}
