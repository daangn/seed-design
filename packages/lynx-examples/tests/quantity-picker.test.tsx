import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, getByLabel, getByText, type ScenarioView } from "./scenarios";

function valueTexts(view: ScenarioView) {
  return [...view.container.querySelectorAll(".seed-quantity-picker__valueDisplayText")].map(
    (node) => node.textContent,
  );
}

describeScenarios(
  "quantity-picker",
  import.meta.glob("../src/quantity-picker/*.tsx", { eager: true }),
  {
    preview: async (view) => {
      await expectRenderSnapshot(
        () => fireEvent.tap(getByLabel(view, "수량 줄이기")),
        "tap disabled decrement",
      );
      expect(valueTexts(view)).toEqual(["1"]);

      await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "수량 늘리기")), "increment");
      expect(valueTexts(view)).toEqual(["2"]);

      await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "수량 줄이기")), "decrement");
      expect(valueTexts(view)).toEqual(["1"]);
    },
    controlled: async (view) => {
      await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "수량 늘리기")), "increment");
      expect(view.container.textContent).toContain("현재 수량: 3개");

      await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "수량 줄이기")), "decrement");
      expect(view.container.textContent).toContain("현재 수량: 2개");
    },
    layout: async (view) => {
      const incrementButtons = [
        ...view.container.querySelectorAll<HTMLElement>('[accessibility-label="수량 늘리기"]'),
      ];
      expect(incrementButtons).toHaveLength(2);

      await expectRenderSnapshot(() => fireEvent.tap(incrementButtons[0]!), "increment hug");
      expect(valueTexts(view)).toEqual(["2", "1"]);

      await expectRenderSnapshot(() => fireEvent.tap(incrementButtons[1]!), "increment fill");
      expect(valueTexts(view)).toEqual(["2", "2"]);
    },
    loading: async (view) => {
      await expectRenderSnapshot(
        () => fireEvent.tap(getByText(view, "감소 켜기")),
        "enable decrement loading",
      );
      expect(view.container.textContent).toContain("감소: loading · 증가: 준비");

      await expectRenderSnapshot(
        () => fireEvent.tap(getByLabel(view, "수량 줄이기")),
        "tap loading decrement",
      );
      expect(valueTexts(view)).toEqual(["2"]);

      await expectRenderSnapshot(
        () => fireEvent.tap(getByLabel(view, "수량 늘리기")),
        "increment while decrement loading",
      );
      expect(valueTexts(view)).toEqual(["3"]);

      await expectRenderSnapshot(
        () => fireEvent.tap(getByText(view, "증가 켜기")),
        "enable increment loading",
      );
      expect(view.container.textContent).toContain("감소: loading · 증가: loading");

      await expectRenderSnapshot(
        () => fireEvent.tap(getByText(view, "전체 끄기")),
        "disable all loading",
      );
      expect(view.container.textContent).toContain("감소: 준비 · 증가: 준비");
    },
    removable: async (view) => {
      await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "수량 늘리기")), "increment");
      expect(valueTexts(view)).toEqual(["2"]);

      await expectRenderSnapshot(
        () => fireEvent.tap(getByLabel(view, "수량 줄이기")),
        "decrement to min",
      );
      expect(valueTexts(view)).toEqual(["1"]);

      await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "상품 삭제")), "remove");
      expect(view.container.textContent).toContain("상품을 삭제했습니다.");

      await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "되돌리기")), "restore");
      expect(valueTexts(view)).toEqual(["1"]);
    },
    "value-text": async (view) => {
      await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "수량 늘리기")), "increment");
      expect(valueTexts(view)).toEqual(["2개"]);

      await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "수량 줄이기")), "decrement");
      expect(valueTexts(view)).toEqual(["1개"]);
    },
  },
);
