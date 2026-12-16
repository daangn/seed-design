import {
  createPresence,
  createToggle,
  createValue,
  dismissGuard,
  type DismissDetails,
  type DismissPolicy,
  type DismissReason,
} from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface SheetPrimitiveOptions<Reason extends string = DismissReason> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details?: DismissDetails<Reason>) => void;
  /** Index into the platform's snap points. `null` when no snap point is active. */
  snapIndex?: number | null;
  defaultSnapIndex?: number | null;
  onSnapIndexChange?: (snapIndex: number | null) => void;
  /** @default true */
  dismissible?: boolean;
  /** @default true */
  closeOnEscape?: boolean;
  /** @default true */
  closeOnInteractOutside?: boolean;
}

/** @internal */
export interface SheetPrimitiveState {
  open: boolean;
  snapIndex: number | null;
}

type SheetDismissOptions = Pick<
  SheetPrimitiveOptions,
  "dismissible" | "closeOnEscape" | "closeOnInteractOutside"
>;

const isDismissible = (options: SheetDismissOptions) => options.dismissible ?? true;

/**
 * Close rules shared by every sheet. Trigger, close button, and cascade closes ignore `dismissible`.
 * @internal
 */
export const sheetDismissPolicy = {
  escape: (options) => isDismissible(options) && (options.closeOnEscape ?? true),
  "outside-press": (options) => isDismissible(options) && (options.closeOnInteractOutside ?? true),
  drag: isDismissible,
} satisfies DismissPolicy<SheetDismissOptions>;

/**
 * Builds a sheet primitive whose open guard judges closes with `policy`. A component with a reason
 * only it reports widens `Reason` instead of joining `DismissReason`.
 * @internal
 */
export function createSheetPrimitive<Reason extends string = DismissReason>(
  policy: DismissPolicy<SheetPrimitiveOptions<Reason>, Reason>,
) {
  return primitive<SheetPrimitiveOptions<Reason>>("sheet")
    .use(createToggle("open", { guard: dismissGuard(policy) }))
    .use(createValue("snapIndex", { fallback: null as number | null }))
    .use(createPresence("open"))
    .define({
      api: ({ open, snapIndex, presence }) => ({
        /** Rejects a close whose reason `policy` disallows. Reason-less closes always pass. */
        setOpen: open.set,
        setSnapIndex: snapIndex.set,
        settle: presence.settle,
      }),
    });
}

/** @internal */
export const sheetPrimitive = /*#__PURE__*/ createSheetPrimitive(sheetDismissPolicy);
