import { runOnBackground, useMainThreadRef } from "@lynx-js/react";
import { fireEvent, render, waitSchedule } from "@lynx-js/react/testing-library";
import { beforeEach, describe, expect, it, rs } from "@rstest/core";
import { HelpBubbleCloseButton, HelpBubbleRoot } from "./HelpBubble";

describe("HelpBubble close feedback", () => {
  beforeEach(() => {
    const mainThread = lynxTestingEnv.mainThread.globalThis;
    const systemInfo = mainThread["SystemInfo"];
    mainThread["SystemInfo"] = { ...systemInfo, lynxSdkVersion: "3.6" };

    return () => {
      mainThread["SystemInfo"] = systemInfo;
    };
  });

  it.each([
    { transform: undefined, finish: "touchend" },
    { transform: "translateX(8px)", finish: "touchend" },
    { transform: "translateX(8px)", finish: "touchcancel" },
  ] as const)(
    "scales the content and preserves the button transform on $finish ($transform)",
    async ({ transform, finish }) => {
      function Example({
        report,
        onOpenChange,
        onTap,
      }: {
        report: (attached: boolean) => void;
        onOpenChange: (open: boolean) => void;
        onTap: () => void;
      }) {
        const userRef = useMainThreadRef(null);

        function handleTouch() {
          "main thread";
          runOnBackground(report)(userRef.current !== null);
        }

        return (
          <HelpBubbleRoot defaultOpen onOpenChange={onOpenChange}>
            <HelpBubbleCloseButton
              accessibility-label="닫기"
              style={transform ? { transform } : undefined}
              main-thread:ref={userRef}
              main-thread:bindtouchstart={handleTouch}
              bindtap={onTap}
            />
          </HelpBubbleRoot>
        );
      }

      const report = rs.fn();
      const onOpenChange = rs.fn();
      const onTap = rs.fn();

      const { container } = render(
        <Example report={report} onOpenChange={onOpenChange} onTap={onTap} />,
        { enableMainThread: true, enableBackgroundThread: true },
      );

      await waitSchedule();
      const button = container.querySelector<HTMLElement>(".seed-help-bubble__closeButton")!;
      const content = button.querySelector<HTMLElement>(".seed-help-bubble__closeButtonContent")!;

      content.style.width = "40px";
      content.style.height = "40px";
      fireEvent.touchstart(button, {});
      await waitSchedule();
      expect(report.mock.calls).toEqual([[true]]);

      expect([...elementTree.animationMap.values()]).toMatchObject([
        { element: content, keyframes: [expect.anything(), { transform: "scale(0.95)" }] },
      ]);

      fireEvent[finish](button, {});
      await waitSchedule();

      expect([...elementTree.animationMap.values()]).toMatchObject([
        { element: content, keyframes: [expect.anything(), { transform: "scale(1)" }] },
      ]);

      expect(button.style.transform).toBe(transform ?? "");

      fireEvent(content, new Event("bindEvent:tap", { bubbles: true }));
      await waitSchedule();
      expect(onTap).toHaveBeenCalledTimes(1);
      expect(onOpenChange).toHaveBeenCalledWith(false);
    },
  );
});
