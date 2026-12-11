import { act, fireEvent, render } from "@lynx-js/react/testing-library";
import * as actualLynxUiCommon from "@lynx-js/lynx-ui-common" with { rstest: "importActual" };
import { popoverScenarios, runScenarios, type SuiteProps } from "@seed-design/headless-parity";
import { SafeAreaProvider } from "@seed-design/lynx-react-use-safe-area";
import { beforeEach, describe, expect, it, rs } from "@rstest/core";

import { Popover, usePopoverContext } from "./index.js";

type Props = SuiteProps<typeof popoverScenarios>;

const geometry = rs.hoisted(() => ({ getRectByRef: rs.fn() }));

rs.mock("@lynx-js/lynx-ui-common", () => ({
  ...actualLynxUiCommon,
  getRectByRef: geometry.getRectByRef,
  invokeByRef: (ref: { current: unknown }) => geometry.getRectByRef(ref, true),
}));

const ROOT = { root: true };
const frames: Array<() => void> = [];

function toRect(left: number, top: number, width: number, height: number) {
  return { left, top, width, height, right: left + width, bottom: top + height };
}

function query(selector: string) {
  const element = elementTree.root?.querySelector(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}

function isContent(ref: { current: unknown }) {
  const { current } = ref;
  if (!current || typeof current !== "object" || !("refAttr" in current)) return false;
  const refAttr = current.refAttr;
  if (!Array.isArray(refAttr)) return false;

  return (
    elementTree.root?.querySelector(`[react-ref-${refAttr[0]}-${refAttr[1]}]`) === query(".content")
  );
}

// Measurement goes through rAF and async native queries, so alternate frames and macrotasks.
async function flush() {
  for (let round = 0; round < 20; round += 1) {
    await act(async () => {
      for (const callback of frames.splice(0)) callback();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
}

beforeEach(() => {
  frames.length = 0;
  const createSelectorQuery = () => ({ selectRoot: () => ROOT });
  const requestAnimationFrame = (callback: () => void) => frames.push(callback);

  for (const target of [
    lynxTestingEnv.backgroundThread.globalThis,
    lynxTestingEnv.mainThread.globalThis,
    globalThis,
  ] as Array<Record<string, unknown>>) {
    target["requestAnimationFrame"] = requestAnimationFrame;
    target["cancelAnimationFrame"] = () => {};
    target["lynx"] = { ...(target["lynx"] as object), createSelectorQuery, requestAnimationFrame };
  }

  // The trigger sits at 100..140 × 300..340 and the content measures 120 × 40.
  geometry.getRectByRef.mockImplementation(async (ref: { current: unknown }) => {
    if (ref.current === ROOT) return toRect(0, 0, 390, 844);
    if (isContent(ref)) return toRect(0, 0, 120, 40);
    return toRect(100, 300, 40, 40);
  });
});

function State() {
  const { open } = usePopoverContext();
  return <text className="state">{JSON.stringify({ open })}</text>;
}

function Harness(props: Props) {
  return (
    <SafeAreaProvider insets={{ top: 0, right: 0, bottom: 0, left: 0 }}>
      <Popover.Root {...props}>
        <State />
        <Popover.Trigger className="trigger" />
        <Popover.Positioner className="positioner">
          <Popover.Content className="content">
            <Popover.CloseButton className="close" />
          </Popover.Content>
        </Popover.Positioner>
      </Popover.Root>
    </SafeAreaProvider>
  );
}

runScenarios(
  popoverScenarios,
  {
    platform: "lynx",
    async render(props) {
      const { rerender } = render(<Harness {...props} />);
      await flush();

      return {
        async setProps(next) {
          rerender(<Harness {...next} />);
          await flush();
        },
        async press() {
          fireEvent.tap(query(".trigger"));
          await flush();
        },
        async dismiss(reason) {
          if (reason === "closeButton") {
            fireEvent.tap(query(".close"));
          } else {
            const positioner = query(".positioner") as Element & { eventMap?: object };

            // The Positioner binds `global-bindtap` only while `closeOnInteractOutside` is on, so without it the tap reaches nothing.
            if (positioner.eventMap && "global-bindEvent:tap" in positioner.eventMap) {
              fireEvent.tap(positioner, {
                eventType: "global-bindEvent",
                detail: { x: 10, y: 10 },
              });
            }
          }

          await flush();
        },
        async advance(ms) {
          await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, ms));
          });

          await flush();
        },
        readSlot(part) {
          if (part === "trigger") {
            return { open: query(".trigger").getAttribute("accessibility-value") === "expanded" };
          }

          return {
            ...JSON.parse(query(".state").textContent ?? ""),
            mounted: elementTree.root?.querySelector(".content") != null,
          };
        },
      };
    },
  },
  { describe, it, expect },
);
