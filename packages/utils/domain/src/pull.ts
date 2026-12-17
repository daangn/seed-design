/** @internal */
export type PullState = "idle" | "pulling" | "ready" | "loading";

/** @internal */
export interface PullContext {
  /** Finger position where the current displacement starts. */
  y0: number;
  y: number;
  displacement: number;
  /** `displacement / threshold`, capped at 1. */
  displacementRatio: number;
}

/**
 * Whether the current contact pulls. A contact stays `pending` until it moves past the direction
 * slop.
 * @internal
 */
export type PullDecision = "pending" | "accepted" | "rejected";

/** @internal */
export interface PullSession {
  state: PullState;
  context: PullContext;
  /** Finger position at gesture begin, or `null` outside a contact. */
  origin: number | null;
  contact: {
    x: number;
    y: number;
    decision: PullDecision;
    /**
     * Cleared on every touchstart and set on the first move, so a gesture that begins again with a
     * touchmove continues the same contact. Setting it on begin would not work: with iOS
     * `enableMultiTouch`, touchstart arrives after the gesture begins.
     */
    touching: boolean;
  };
  /**
   * Last scroll offset of the content. A `resetScroll` sets it to 0 before the driver scrolls back,
   * so it can differ from the native offset until the next scroll event.
   */
  scrollTop: number;
}

/** @internal */
export interface PullConfig {
  threshold: number;
  displacementMultiplier: number;
  /** Measured indicator height, or 0 before layout. */
  indicatorSize: number;
  disabled: boolean;
  hasRefresh: boolean;
}

/** @internal */
export type PullInput =
  /** A touch starts. A gesture may begin before or after it. */
  | { type: "touchstart" }
  /** The native gesture begins. `touchmove` tells that a touchmove event began it. */
  | { type: "begin"; x: number; y: number; touchmove: boolean }
  | { type: "move"; x: number; y: number; prevented: boolean }
  /** Pulls to `y` without the contact's direction slop or decision, for platforms that own scrolling. */
  | { type: "drag"; y: number }
  | { type: "end" }
  /** The touch is canceled, or the pull is aborted because it was disabled. */
  | { type: "cancel" }
  | { type: "scroll"; scrollTop: number }
  /** The refresh finished, successfully or not. */
  | { type: "settle" };

/**
 * Effects in the order the driver runs them.
 * - `intercept`: the contact decided whether the pull takes over the native scroll.
 * - `start`, `move`, `end`, `ready`: callback notifications.
 * - `state`: the state changed.
 * - `render`: show `session.context`, at once or by animating to it.
 * - `refresh`: run the refresh; answer with a `settle` input when it finishes.
 * - `resetScroll`: native scrolling left the top during a pull; scroll the content back.
 * @internal
 */
export type PullEffect =
  | { type: "intercept"; accepted: boolean }
  | { type: "start" | "move" | "end"; context: PullContext }
  | { type: "ready" }
  | { type: "state"; state: PullState }
  | { type: "render"; animate: boolean }
  | { type: "refresh" }
  | { type: "resetScroll" };

/** @internal */
export interface PullVisual {
  content: number;
  indicator: number;
}

/**
 * Distance (px) the finger must move before the direction is decided, so jitter in the first few px
 * does not steal a horizontal swipe.
 */
const DIRECTION_SLOP = 10;

const RUBBER_BAND_COEFFICIENT = 0.55;

/** @internal */
export const PULL_RETURN_DURATION = 300;

function pullContext(y0 = 0, y = -1, displacement = 0, threshold = 88): PullContext {
  return { y0, y, displacement, displacementRatio: Math.min(displacement / threshold, 1) };
}

/**
 * Resisted part of a displacement beyond `limit`; approaches `limit` asymptotically.
 * @internal
 */
export function pullRubberBand(excess: number, limit: number): number {
  return (excess * limit * RUBBER_BAND_COEFFICIENT) / (limit + RUBBER_BAND_COEFFICIENT * excess);
}

/**
 * A pull-to-refresh gesture session. It holds no timers or platform objects, so it can live in a
 * main thread ref; the driver turns events into `stepPull` inputs and runs the returned effects.
 * @internal
 */
export function createPullSession(): PullSession {
  return {
    state: "idle",
    context: pullContext(),
    origin: null,
    contact: { x: 0, y: 0, decision: "rejected", touching: false },
    scrollTop: 0,
  };
}

/** @internal */
export function stepPull(session: PullSession, config: PullConfig, input: PullInput): PullEffect[] {
  const previous = session.state;
  let effects: PullEffect[];

  switch (input.type) {
    case "touchstart":
      session.contact.touching = false;
      return [];
    case "begin":
      begin(session, input);
      return [];
    case "scroll":
      return scroll(session, input.scrollTop);
    case "move":
      effects = move(session, config, input);
      break;
    case "drag":
      effects = [];
      pull(session, config, input.y, false, effects);
      if (effects.length > 0) effects.push({ type: "render", animate: false });
      break;
    case "end":
      effects = end(session, config);
      release(session);
      break;
    case "cancel":
      effects = cancel(session);
      release(session);
      break;
    case "settle":
      if (session.state !== "loading") return [];
      session.state = "idle";
      session.context = pullContext();
      effects = [{ type: "render", animate: true }];
      break;
  }

  if (session.state !== previous) {
    const index = effects.findIndex(
      (effect) => effect.type === "render" || effect.type === "refresh",
    );

    const state: PullEffect = { type: "state", state: session.state };

    if (index === -1) effects.push(state);
    else effects.splice(index, 0, state);
  }

  return effects;
}

/**
 * Content and indicator offsets (px) for `displacement`. The indicator hangs above the content and
 * stops at its resting position.
 * @internal
 */
export function pullVisual(
  displacement: number,
  config: Pick<PullConfig, "threshold" | "indicatorSize">,
): PullVisual {
  return {
    content: displacement,
    indicator: Math.min(displacement - (config.indicatorSize || config.threshold), 0),
  };
}

/**
 * Displacement `elapsed` ms into the return animation from `from` to `to`. The animation ends at
 * `PULL_RETURN_DURATION`.
 * @internal
 */
export function pullReturnAt(from: number, to: number, elapsed: number): number {
  return from + (to - from) * ease(elapsed / PULL_RETURN_DURATION);
}

/**
 * CSS `ease`, `cubic-bezier(0.25, 0.1, 0.25, 1)`.
 * @internal
 */
export function ease(time: number): number {
  const x = Math.max(0, Math.min(1, time));
  let low = 0;
  let high = 1;
  let t = x;

  for (let i = 0; i < 20; i++) {
    const sample = ((t - 0.75) * t + 0.75) * t;
    if (Math.abs(sample - x) < 0.000001) break;

    if (sample < x) low = t;
    else high = t;

    t = (low + high) / 2;
  }

  return ((-1.7 * t + 2.4) * t + 0.3) * t;
}

function begin(session: PullSession, input: Extract<PullInput, { type: "begin" }>): void {
  const contact = session.contact;

  // A NativeGesture that ends mid-touch begins again on the next touchmove (observed on iOS).
  // Within the same touch, the original contact continues.
  if (!input.touchmove || !contact.touching) {
    contact.x = input.x;
    contact.y = input.y;
    contact.decision = "pending";
    contact.touching = false;
  }

  session.origin = contact.y;
}

function scroll(session: PullSession, scrollTop: number): PullEffect[] {
  if (session.contact.decision === "accepted" && scrollTop > 0) {
    session.scrollTop = 0;
    return [{ type: "resetScroll" }];
  }

  session.scrollTop = scrollTop;
  return [];
}

function move(
  session: PullSession,
  config: PullConfig,
  input: Extract<PullInput, { type: "move" }>,
): PullEffect[] {
  const contact = session.contact;
  const effects: PullEffect[] = [];
  contact.touching = true;

  if (contact.decision === "pending") {
    const dx = input.x - contact.x;
    const dy = input.y - contact.y;
    if (Math.hypot(dx, dy) < DIRECTION_SLOP) return effects;

    const accepted =
      !config.disabled &&
      !input.prevented &&
      session.state === "idle" &&
      session.scrollTop <= 0 &&
      dy > 0 &&
      Math.abs(dy) > Math.abs(dx);

    contact.decision = accepted ? "accepted" : "rejected";
    effects.push({ type: "intercept", accepted });
  }

  if (contact.decision !== "accepted") return effects;
  pull(session, config, input.y, input.prevented, effects);
  effects.push({ type: "render", animate: false });
  return effects;
}

function pull(
  session: PullSession,
  config: PullConfig,
  y: number,
  prevented: boolean,
  effects: PullEffect[],
): void {
  if (config.disabled || prevented || session.state === "loading") return;

  if (session.state === "idle") {
    if (session.origin === null || session.scrollTop > 0 || y <= session.origin) return;
    session.context = pullContext(y, y, 0, config.threshold);
    session.state = "pulling";
    effects.push({ type: "start", context: session.context });
    return;
  }

  const raw = (y - session.context.y0) * config.displacementMultiplier;
  const limit = Math.max(config.indicatorSize, config.threshold);
  const displacement = raw <= limit ? raw : limit + pullRubberBand(raw - limit, limit);

  session.context = pullContext(
    displacement <= 0 ? y : session.context.y0,
    y,
    Math.max(0, displacement),
    config.threshold,
  );

  session.state = displacement > config.threshold ? "ready" : "pulling";
  effects.push({ type: "move", context: session.context });
  if (session.state === "ready") effects.push({ type: "ready" });
}

function end(session: PullSession, config: PullConfig): PullEffect[] {
  session.origin = null;
  if (config.disabled || session.state === "loading" || session.state === "idle") return [];
  const effects: PullEffect[] = [{ type: "end", context: session.context }];

  if (session.state === "ready" && config.hasRefresh) {
    session.state = "loading";
    session.context = pullContext(0, -1, config.threshold, config.threshold);
    effects.push({ type: "render", animate: true }, { type: "refresh" });
  } else {
    session.state = "idle";
    session.context = pullContext();
    effects.push({ type: "render", animate: true });
  }

  return effects;
}

function cancel(session: PullSession): PullEffect[] {
  session.origin = null;
  if (session.state !== "pulling" && session.state !== "ready") return [];
  session.state = "idle";
  session.context = pullContext();

  return [
    { type: "end", context: session.context },
    { type: "render", animate: true },
  ];
}

/**
 * A contact that ends before the decision stays pending so the next begin in the same touch
 * continues the decision.
 */
function release(session: PullSession): void {
  if (session.contact.decision === "accepted") session.contact.decision = "rejected";
}

/**
 * Progress the indicator shows on a 0–100 scale, or `undefined` for an indeterminate indicator
 * while the refresh runs.
 * @internal
 */
export function pullIndicatorValue(
  phase: PullState,
  displacementRatio: number,
): number | undefined {
  return phase === "loading" ? undefined : displacementRatio * 100;
}
