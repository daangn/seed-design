import { createContext, type Context } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import {
  createPresence,
  createValue,
  dialogPrimitive,
  type PresencePhase,
} from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { UseDialogContext } from "./useDialogContext.js";

// Internal module; not exported from the package entry point.

type ViewProps = IntrinsicElements["view"];

/** Frames that Backdrop and Content stay closed after mounting, so CSS transitions start from it. */
const REVEAL_FRAMES = 8;

/** Frames to wait for an animation or transition to start before a phase settles without one. */
const START_WAIT_FRAMES = 24;

/**
 * Keeps the parts mounted until Backdrop and Content finish their exit and records which open
 * Backdrop and Content have been revealed for.
 * @internal
 */
export const lynxDialogPrimitive = /*#__PURE__*/ (() =>
  dialogPrimitive
    .extend("lynx-dialog")
    .use(createPresence("open"))
    .use(
      createValue("revealedEpoch", {
        fallback: null as number | null,
        value: () => undefined,
        defaultValue: () => undefined,
        onChange: () => undefined,
      }),
    )
    .define({
      api: ({ presence, revealedEpoch }) => ({
        settle: presence.settle,
        /** Returns `false` while open. */
        unmount: presence.unmount,
        reveal: (epoch: number) => revealedEpoch.set(epoch),
      }),
    }))();

/** @internal */
export const dialogParts = /*#__PURE__*/ (() => createLynxParts(lynxDialogPrimitive, {}))();

/** @internal */
export type LynxDialogInstance = ReturnType<typeof lynxDialogPrimitive.create>;

type LynxDialogState = ReturnType<LynxDialogInstance["get"]>;

/**
 * Phase of Backdrop and Content: closed until revealed for the current open.
 * @internal
 */
export function memberPhase(state: LynxDialogState): PresencePhase {
  return state.phase === "entering" && state.revealedEpoch !== state.openEpoch
    ? "left"
    : state.phase;
}

/**
 * Phase of the whole dialog, used by Root, Trigger, CloseButton and Positioner. An open that started
 * while closed counts as closed until Backdrop and Content are revealed; a dialog created open is
 * entering from the start.
 * @internal
 */
export function groupPhase(state: LynxDialogState): PresencePhase {
  return state.openEpoch !== 0 ? memberPhase(state) : state.phase;
}

/** @internal */
export function isBusy(phase: PresencePhase): boolean {
  return phase === "entering" || phase === "leaving";
}

/** @internal */
export interface DialogPresenceStatus {
  open: boolean;
  closed: boolean;
  entering: boolean;
  leaving: boolean;
  animating: boolean;
}

/**
 * A grouped status stays open while leaving so that a layer keeps its children until every part
 * has left.
 * @internal
 */
export function presenceStatus(phase: PresencePhase, grouped: boolean): DialogPresenceStatus {
  const entering = phase === "entering";
  const leaving = phase === "leaving";
  const open = entering || phase === "entered" || (grouped && leaving);

  return { open, closed: !open, entering, leaving, animating: entering || leaving };
}

/** @internal */
export function presenceClassName(
  className: string | undefined,
  phase: PresencePhase,
  transition: boolean | undefined,
  grouped: boolean,
): string {
  const status = presenceStatus(phase, grouped);
  const classes = className ? [className] : [];

  if (transition) {
    if (status.entering) classes.push("ui-entering");
    if (status.leaving) classes.push("ui-leaving");
    if (status.animating) classes.push("ui-animating");
  }

  classes.push(status.open ? "ui-open" : "ui-closed");
  return classes.join(" ");
}

/** Native events that Backdrop and Content bind to follow their enter and exit animations. */
export type PresenceHandlerKey =
  | "bindanimationstart"
  | "bindanimationend"
  | "bindanimationcancel"
  | "bindtransitionstart"
  | "bindtransitionend";

/** @internal */
export interface DialogPresenceMember {
  handlers: Required<Pick<ViewProps, PresenceHandlerKey>>;
  animating: { keyframes: boolean; transition: boolean };
  started: boolean;
  finished: boolean;
}

/** @internal */
export interface DialogPresenceCallbacks {
  onOpen?: () => void;
  onClose?: () => void;
}

interface FrameLynx {
  requestAnimationFrame: (callback: () => void) => number;
}

// Counts frames with `lynx.requestAnimationFrame`, the frame clock lynx-ui presence used. A stale
// chain stops at its next frame, so nothing needs cancelling.
function afterFrames(count: number, callback: () => void, isCurrent: () => boolean) {
  "background only";
  const frames = lynx as unknown as FrameLynx;
  let remaining = count;

  const tick = () => {
    if (!isCurrent()) return;
    remaining -= 1;
    if (remaining > 0) frames.requestAnimationFrame(tick);
    else callback();
  };

  frames.requestAnimationFrame(tick);
}

/**
 * Moves the presence of one dialog forward on the background thread: reveals Backdrop and Content
 * a few frames after an open, then settles each phase once every registered member finished its
 * animation, or once the wait ends for members whose animation never started.
 * @internal
 */
export function createDialogPresence(
  instance: LynxDialogInstance,
  callbacks: { current: DialogPresenceCallbacks },
) {
  const members = new Set<DialogPresenceMember>();
  let lastKey = "";
  let lastPhase: PresencePhase | undefined;
  let schedule = 0;
  let wait: { epoch: number; expired: boolean } | null = null;

  const check = () => {
    if (!wait || (!wait.expired && members.size === 0)) return;
    for (const member of members) if (!member.finished) return;
    instance.api.settle(wait.epoch);
  };

  const startWait = (epoch: number) => {
    const current = { epoch, expired: false };
    wait = current;

    for (const member of members) {
      member.started = false;
      member.finished = false;
    }

    afterFrames(
      START_WAIT_FRAMES,
      () => {
        current.expired = true;

        for (const member of members) {
          const { keyframes, transition } = member.animating;
          if (!member.started && !keyframes && !transition) member.finished = true;
        }

        check();
      },
      () => wait === current,
    );
  };

  // Re-entrant: `unmount` and `settle` notify subscribers, which call `sync` again before it returns.
  const sync = (force = false) => {
    const { phase, openEpoch, revealedEpoch } = instance.get();
    const revealed = revealedEpoch === openEpoch;
    const key = `${phase}:${openEpoch}:${revealed}`;
    if (key === lastKey && !force) return;

    const previousPhase = lastPhase;
    lastKey = key;
    lastPhase = phase;
    wait = null;
    const id = ++schedule;

    if (phase === "entering" && !revealed) {
      afterFrames(
        REVEAL_FRAMES,
        () => instance.api.reveal(openEpoch),
        () => schedule === id,
      );
    } else if (phase === "leaving" && !revealed) {
      instance.api.unmount();
    } else if (phase === "entering" || phase === "leaving") {
      startWait(openEpoch);
    }

    if (previousPhase === "entering" && phase === "entered") callbacks.current.onOpen?.();
    if (previousPhase === "leaving" && phase === "left") callbacks.current.onClose?.();
  };

  const createMember = (): DialogPresenceMember => {
    const member: DialogPresenceMember = {
      animating: { keyframes: false, transition: false },
      started: false,
      finished: false,
      handlers: {
        bindanimationstart: () => start("keyframes"),
        bindanimationend: () => end("keyframes"),
        bindanimationcancel: () => end("keyframes"),
        bindtransitionstart: () => start("transition"),
        bindtransitionend: () => end("transition"),
      },
    };

    function start(kind: keyof DialogPresenceMember["animating"]) {
      "background only";
      // A member that the start wait already settled stays settled for this phase.
      if (wait?.expired && member.finished) return;
      member.animating[kind] = true;
      member.started = true;
      member.finished = false;
    }

    function end(kind: keyof DialogPresenceMember["animating"]) {
      "background only";
      member.animating[kind] = false;
      if (!wait || member.animating.keyframes || member.animating.transition) return;
      member.finished = true;
      check();
    }

    return member;
  };

  return {
    createMember,
    /** Returns a function that unregisters the member. A new member restarts the current phase. */
    register: (member: DialogPresenceMember) => {
      members.add(member);
      sync(true);

      return () => {
        members.delete(member);
        check();
      };
    },
    /** Follows the instance until the returned function is called. */
    start: () => {
      const unsubscribe = instance.subscribe(() => sync());
      sync();

      return () => {
        unsubscribe();
        lastKey = "";
        lastPhase = undefined;
        wait = null;
        schedule += 1;
      };
    },
  };
}

/** @internal */
export type DialogPresence = ReturnType<typeof createDialogPresence>;

/**
 * Context behind the public `DialogProvider`.
 * @internal
 */
export const DialogContext: Context<UseDialogContext | null> =
  /*#__PURE__*/ createContext<UseDialogContext | null>(null);

/**
 * Value that DialogRoot provides.
 * @internal
 */
export interface DialogRootContextValue extends UseDialogContext {
  instance: LynxDialogInstance;
  presence: DialogPresence;
  forceMount: boolean;
  /**
   * `DialogContext` value around the Root. A part takes a `DialogProvider` value only when it differs
   * from this one, that is when the provider sits between the part and its Root.
   */
  outer: UseDialogContext | null;
}

/** @internal */
export const DialogRootContext: Context<DialogRootContextValue | null> =
  /*#__PURE__*/ createContext<DialogRootContextValue | null>(null);
