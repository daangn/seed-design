export type Platform = "react" | "lynx";

/** slot 이름입니다. keyed slot은 `"item:b"`처럼 key를 붙입니다. */
export type SlotTarget<Part extends string> = Part | `${Part}:${string}`;

/** 기록한 콜백 호출입니다. prop 이름 뒤에 정규화한 인자가 옵니다. */
export type Call = readonly [name: string, ...args: unknown[]];

/** 콜백 인자를 시나리오가 비교할 플랫폼 중립 값으로 바꿉니다. */
export type CallbackNormalizers = Record<string, (...args: never[]) => readonly unknown[]>;

export type CallbackProps<Callbacks extends CallbackNormalizers> = {
  [Name in keyof Callbacks]: (...args: Parameters<Callbacks[Name]>) => void;
};

export type SlotExpectations<Slots> = {
  [Part in keyof Slots & string as SlotTarget<Part>]?: Partial<Slots[Part]>;
};

export type Step<Props, Slots, Reason extends string> =
  | { press: SlotTarget<keyof Slots & string> }
  | { dismiss: Reason }
  | { setProps: Partial<Props> }
  | { advance: number }
  | {
      expect: {
        /** 직전 `calls` 기대 이후 기록한 호출을 순서대로 비교합니다. */
        calls?: Call[];
        /** 각 slot에서 적은 key만 비교합니다. */
        slots?: SlotExpectations<Slots>;
      };
    };

export interface Scenario<Props, Slots, Reason extends string> {
  name: string;
  props?: Props;
  steps: Step<Props, Slots, Reason>[];
  /** 플랫폼별로 시나리오를 건너뜁니다. 값에는 두 플랫폼이 다른 이유를 씁니다. */
  skip?: Partial<Record<Platform, string>>;
}

export interface ScenarioSuite<
  Props,
  Slots,
  Reason extends string,
  Callbacks extends CallbackNormalizers,
> {
  name: string;
  callbacks: Callbacks;
  scenarios: Scenario<Props, Slots, Reason>[];
}

export interface HarnessSession<Props, Reason extends string> {
  setProps(props: Props): void | Promise<void>;
  press(part: string, key?: string): void | Promise<void>;
  dismiss?(reason: Reason): void | Promise<void>;
  advance?(ms: number): void | Promise<void>;
  readSlot(part: string, key?: string): Record<string, unknown> | Promise<Record<string, unknown>>;
}

export interface Harness<Props, Reason extends string = never> {
  platform: Platform;
  render(props: Props): HarnessSession<Props, Reason> | Promise<HarnessSession<Props, Reason>>;
}

type TestFn = () => Promise<void>;

export interface TestApi {
  describe(name: string, fn: () => void): void;
  it: { (name: string, fn: TestFn): void; skip(name: string, fn: TestFn): void };
  expect(actual: unknown): { toEqual(expected: unknown): void };
}

export type SuiteProps<Suite> =
  Suite extends ScenarioSuite<infer Props, unknown, string, infer Callbacks>
    ? Props & CallbackProps<Callbacks>
    : never;

export function defineScenarios<
  Props,
  Slots,
  Reason extends string = never,
  Callbacks extends CallbackNormalizers = CallbackNormalizers,
>(
  name: string,
  definition: {
    callbacks: Callbacks;
    scenarios: Scenario<Props, Slots, Reason>[];
  },
): ScenarioSuite<Props, Slots, Reason, Callbacks> {
  return { name, ...definition };
}

function parseTarget(target: string): [part: string, key: string | undefined] {
  const separator = target.indexOf(":");

  return separator === -1
    ? [target, undefined]
    : [target.slice(0, separator), target.slice(separator + 1)];
}

function pick(platform: Platform, target: string, actual: Record<string, unknown>, keys: string[]) {
  const unread = keys.filter((key) => !(key in actual));

  if (unread.length > 0) {
    throw new Error(`The ${platform} harness does not read ${unread.join(", ")} of \`${target}\`.`);
  }

  return Object.fromEntries(keys.map((key) => [key, actual[key]]));
}

function missing(platform: Platform, step: string): never {
  throw new Error(`The ${platform} harness does not implement \`${step}\`.`);
}

export function runScenarios<
  Props,
  Slots,
  Reason extends string,
  Callbacks extends CallbackNormalizers,
>(
  suite: ScenarioSuite<Props, Slots, Reason, Callbacks>,
  harness: Harness<Props & CallbackProps<Callbacks>, Reason>,
  { describe, it, expect }: TestApi,
): void {
  describe(`${suite.name} parity (${harness.platform})`, () => {
    for (const scenario of suite.scenarios) {
      const skipReason = scenario.skip?.[harness.platform];

      if (skipReason) {
        it.skip(`${scenario.name} (${skipReason})`, async () => {});
        continue;
      }

      it(scenario.name, async () => {
        let calls: Call[] = [];

        const callbacks: Record<string, (...args: never[]) => void> = {};

        for (const [name, normalize] of Object.entries(suite.callbacks)) {
          callbacks[name] = (...args) => {
            calls.push([name, ...normalize(...args)]);
          };
        }

        let props = { ...scenario.props, ...callbacks } as Props & CallbackProps<Callbacks>;
        const session = await harness.render(props);

        for (const step of scenario.steps) {
          if ("press" in step) {
            await session.press(...parseTarget(step.press));
          } else if ("dismiss" in step) {
            if (!session.dismiss) missing(harness.platform, "dismiss");
            await session.dismiss(step.dismiss);
          } else if ("setProps" in step) {
            props = { ...props, ...step.setProps };
            await session.setProps(props);
          } else if ("advance" in step) {
            if (!session.advance) missing(harness.platform, "advance");
            await session.advance(step.advance);
          } else {
            const { calls: expectedCalls, slots } = step.expect;

            if (expectedCalls) {
              expect({ calls }).toEqual({ calls: expectedCalls });
              calls = [];
            }

            for (const [target, expected] of Object.entries(slots ?? {})) {
              const actual = await session.readSlot(...parseTarget(target));
              const keys = Object.keys(expected as object);

              expect({ [target]: pick(harness.platform, target, actual, keys) }).toEqual({
                [target]: expected,
              });
            }
          }
        }
      });
    }
  });
}

export { checkboxScenarios } from "./checkbox";
export { POPOVER_EXIT_MS, popoverScenarios } from "./popover";
export { RADIO_GROUP_ITEMS, radioGroupScenarios } from "./radioGroup";
