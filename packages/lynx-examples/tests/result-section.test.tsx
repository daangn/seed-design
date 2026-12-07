import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-vitest-config/renders";
import { afterEach, beforeEach, expect, vi } from "vitest";

import { describeScenarios, getByText, mountOnly } from "./scenarios";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout"] });
});

afterEach(() => {
  vi.useRealTimers();
});

describeScenarios(
  "result-section",
  import.meta.glob("../src/result-section/*.tsx", { eager: true }),
  {
    large: mountOnly,
    medium: mountOnly,
    preview: async (view) => {
      await expectRenderSnapshot(
        () => fireEvent.tap(getByText(view, "Primary Action")),
        "tap primary action",
      );
      expect(view.queryByText("Primary Action Clicked")).not.toBeNull();
      await expectRenderSnapshot(
        () => fireEvent.tap(getByText(view, "Secondary Action")),
        "tap secondary action",
      );
      expect(view.queryByText("Secondary Action Clicked")).not.toBeNull();
    },
    "with-cta-progress-circle": async (view) => {
      await expectRenderSnapshot(
        () => fireEvent.tap(getByText(view, "다시 시도")),
        "tap disabled retry",
      );
      expect(view.queryByText("환불을 요청하고 있어요")).not.toBeNull();

      await expectRenderSnapshot(() => vi.advanceTimersByTimeAsync(3000), "finish initial loading");
      expect(view.queryByText("다시 시도해주세요")).not.toBeNull();

      await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "다시 시도")), "tap retry");
      expect(view.queryByText("환불을 요청하고 있어요")).not.toBeNull();

      await expectRenderSnapshot(() => vi.advanceTimersByTimeAsync(3000), "finish retry");
      expect(view.queryByText("다시 시도해주세요")).not.toBeNull();
    },
  },
);
