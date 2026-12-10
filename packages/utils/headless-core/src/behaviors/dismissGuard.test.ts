import { describe, expect, it } from "bun:test";
import { menuDismissReasons } from "../menu";
import { popoverDismissReasons } from "../popover";
import { selectDismissReasons } from "../select";
import { sheetDismissReasons } from "../sheet";
import { dismissGuard, type DismissReason } from "./dismissGuard";

describe("dismissGuard", () => {
  interface Options {
    closeOnInteractOutside?: boolean;
    closeOnEscape?: boolean;
  }

  const guard = dismissGuard<
    Options,
    "trigger" | "interactOutside" | "focusOut" | "escapeKeyDown" | "dismiss"
  >(
    {
      trigger: "trigger",
      interactOutside: "outside-press",
      focusOut: "focus-out",
      escapeKeyDown: "escape",
      dismiss: "back",
    },
    {
      "outside-press": (options) => options.closeOnInteractOutside ?? true,
      escape: (options) => options.closeOnEscape ?? true,
    },
  );

  const strict: Options = { closeOnInteractOutside: false, closeOnEscape: false };

  it("rejects a close whose policy returns false", () => {
    expect(guard(false, { reason: "interactOutside" }, strict)).toBe(false);
    expect(guard(false, { reason: "escapeKeyDown" }, strict)).toBe(false);
  });

  it("allows a close whose policy returns true", () => {
    expect(guard(false, { reason: "interactOutside" }, {})).toBe(true);
    expect(guard(false, { reason: "escapeKeyDown" }, { closeOnEscape: true })).toBe(true);
  });

  it("allows reasons without a policy", () => {
    expect(guard(false, { reason: "trigger" }, strict)).toBe(true);
    expect(guard(false, { reason: "focusOut" }, strict)).toBe(true);
    expect(guard(false, { reason: "dismiss" }, strict)).toBe(true);
  });

  it("always allows opening", () => {
    expect(guard(true, { reason: "interactOutside" }, strict)).toBe(true);
    expect(guard(true, undefined, strict)).toBe(true);
  });

  it("always allows a programmatic close", () => {
    expect(guard(false, undefined, strict)).toBe(true);
    expect(guard(false, {}, strict)).toBe(true);
  });

  it("judges component-specific reasons through a widened union", () => {
    const selectGuard = dismissGuard<
      { closeOnKeyboard: boolean },
      "keyboardClose" | "trigger",
      DismissReason | "keyboard-close"
    >(
      { keyboardClose: "keyboard-close", trigger: "trigger" },
      { "keyboard-close": (options) => options.closeOnKeyboard },
    );

    expect(selectGuard(false, { reason: "keyboardClose" }, { closeOnKeyboard: false })).toBe(false);
    expect(selectGuard(false, { reason: "trigger" }, { closeOnKeyboard: false })).toBe(true);
  });
});

// Public `onOpenChange` reasons and the core reason each maps to. The public values are public API
// and stay as they are; migrations of the listed components map their reasons with these rows.
// Values that only one component reports stay out of `DismissReason`; that component widens the
// union instead (see `componentOnly`).
const PUBLIC_DISMISS_REASONS: Record<
  string,
  { reasons: Record<string, string>; componentOnly?: string[] }
> = {
  "React Popover": {
    reasons: {
      trigger: "trigger",
      closeButton: "close-button",
      escapeKeyDown: "escape",
      interactOutside: "outside-press",
      focusOut: "focus-out",
      cascadeDismiss: "cascade",
    },
  },
  // Lynx Popover shares `popoverPrimitive`; its public `onOpenChange` reports no reason, and it
  // passes `trigger` and `interactOutside` to the primitive internally.
  "Lynx Popover": {
    reasons: { trigger: "trigger", interactOutside: "outside-press" },
  },
  "React Menu": {
    reasons: {
      trigger: "trigger",
      escapeKeyDown: "escape",
      interactOutside: "outside-press",
      cascadeDismiss: "cascade",
      itemClick: "item-select",
    },
  },
  "React Select": {
    reasons: {
      trigger: "trigger",
      itemSelect: "item-select",
      keyboardClose: "keyboard-close",
      escapeKeyDown: "escape",
      interactOutside: "outside-press",
      focusOut: "focus-out",
      cascadeDismiss: "cascade",
    },
    componentOnly: ["keyboard-close"],
  },
  "React Dialog": {
    reasons: {
      trigger: "trigger",
      closeButton: "close-button",
      escapeKeyDown: "escape",
      interactOutside: "outside-press",
      cascadeDismiss: "cascade",
    },
  },
  "React Drawer": {
    reasons: {
      trigger: "trigger",
      closeButton: "close-button",
      escapeKeyDown: "escape",
      interactOutside: "outside-press",
      cascadeDismiss: "cascade",
      drag: "drag",
      handleClickOnLastSnapPoint: "handle-press",
    },
    componentOnly: ["handle-press"],
  },
  // Android back arrives as `dismiss`.
  "Lynx Menu": {
    reasons: {
      trigger: "trigger",
      interactOutside: "outside-press",
      itemClick: "item-select",
      dismiss: "back",
    },
  },
  "Lynx Select": {
    reasons: {
      trigger: "trigger",
      interactOutside: "outside-press",
      itemSelect: "item-select",
      dismiss: "back",
    },
  },
  "Lynx BottomSheet": {
    reasons: {
      trigger: "trigger",
      closeButton: "close-button",
      interactOutside: "outside-press",
      drag: "drag",
    },
  },
};

const CORE_REASONS: Record<DismissReason, true> = {
  trigger: true,
  "close-button": true,
  "outside-press": true,
  "focus-out": true,
  escape: true,
  back: true,
  cascade: true,
  "item-select": true,
  drag: true,
  programmatic: true,
};

const rows = Object.entries(PUBLIC_DISMISS_REASONS);

describe("public dismiss reason mapping", () => {
  it.each(rows)("maps every public reason of %s to a core reason", (_, row) => {
    const allowed = new Set([...Object.keys(CORE_REASONS), ...(row.componentOnly ?? [])]);

    for (const core of Object.values(row.reasons)) {
      expect(allowed).toContain(core);
      // A reason-less close is `programmatic`; no public value names it.
      expect(core).not.toBe("programmatic");
    }
  });

  it("keeps component-only reasons to a single component", () => {
    const owners = new Map<string, string[]>();

    for (const [component, row] of rows) {
      for (const core of Object.values(row.reasons)) {
        if (core in CORE_REASONS) continue;
        owners.set(core, [...(owners.get(core) ?? []), component]);
      }
    }

    for (const components of owners.values()) expect(components).toHaveLength(1);
  });

  it("uses every core reason except programmatic", () => {
    const used = new Set(rows.flatMap(([, row]) => Object.values(row.reasons)));

    expect(Object.keys(CORE_REASONS).filter((core) => !used.has(core))).toEqual(["programmatic"]);
  });

  it("matches the table popoverPrimitive judges with", () => {
    expect(popoverDismissReasons).toEqual(
      PUBLIC_DISMISS_REASONS["React Popover"]!.reasons as typeof popoverDismissReasons,
    );
  });

  it("matches the table sheetPrimitive judges with on both platforms", () => {
    const { handleClickOnLastSnapPoint: _, ...drawerReasons } =
      PUBLIC_DISMISS_REASONS["React Drawer"]!.reasons;

    expect(sheetDismissReasons).toEqual({
      ...drawerReasons,
      ...PUBLIC_DISMISS_REASONS["Lynx BottomSheet"]!.reasons,
    } as typeof sheetDismissReasons);
  });

  it("matches the table menuPrimitive judges with on both platforms", () => {
    expect(menuDismissReasons).toEqual({
      ...PUBLIC_DISMISS_REASONS["React Menu"]!.reasons,
      ...PUBLIC_DISMISS_REASONS["Lynx Menu"]!.reasons,
    } as typeof menuDismissReasons);
  });

  it("matches the table selectPrimitive judges with", () => {
    expect(selectDismissReasons).toEqual(
      PUBLIC_DISMISS_REASONS["Lynx Select"]!.reasons as typeof selectDismissReasons,
    );
  });
});
