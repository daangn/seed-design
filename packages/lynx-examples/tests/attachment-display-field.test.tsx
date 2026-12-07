import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect, rs } from "@rstest/core";

import {
  describeScenarios,
  getByLabel,
  getByText,
  mountOnly,
  type ScenarioView,
} from "./scenarios";

function removeButtons(view: ScenarioView) {
  return [...view.container.querySelectorAll('[accessibility-label="파일 제거"]')];
}

function triggerButton(view: ScenarioView) {
  return getByLabel(view, "파일 선택");
}

describeScenarios(
  "attachment-display-field",
  import.meta.glob("../src/attachment-display-field/*.tsx", { eager: true }),
  {
    readonly: mountOnly,
    preview: async (view) => {
      expect(removeButtons(view).length).toBe(2);
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "add entry");
      expect(removeButtons(view).length).toBe(3);
      await expectRenderSnapshot(() => fireEvent.tap(removeButtons(view)[0]!), "remove entry");
      expect(removeButtons(view).length).toBe(2);
    },
    controlled: async (view) => {
      expect(removeButtons(view).length).toBe(0);
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "add first entry");
      expect(removeButtons(view).length).toBe(1);
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "add second entry");
      expect(removeButtons(view).length).toBe(2);
      await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "전체 삭제")), "clear all");
      expect(removeButtons(view).length).toBe(0);
    },
    "custom-inset": async (view) => {
      expect(removeButtons(view).length).toBe(8);
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "add entry");
      expect(removeButtons(view).length).toBe(9);
      await expectRenderSnapshot(() => fireEvent.tap(removeButtons(view)[0]!), "remove entry");
      expect(removeButtons(view).length).toBe(8);
    },
    "customizing-items": async (view) => {
      expect(removeButtons(view).length).toBe(3);
      expect(view.queryByText("대표사진")).not.toBeNull();
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "add entry");
      expect(removeButtons(view).length).toBe(4);
      await expectRenderSnapshot(
        () => fireEvent.tap(removeButtons(view)[0]!),
        "remove cover entry",
      );
      expect(removeButtons(view).length).toBe(3);
      expect(view.queryByText("대표사진")).not.toBeNull();
    },
    disabled: async (view) => {
      const before = removeButtons(view).length;
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "tap disabled trigger");
      expect(removeButtons(view).length).toBe(before);
    },
    "extend-safe-area": async (view) => {
      const toggle = getByLabel(view, "안전 영역까지 확장");
      await expectRenderSnapshot(() => fireEvent.tap(toggle), "extend safe area on");
      expect(view.queryByText("확장 후 (TO BE) · extendSafeAreaX=true")).not.toBeNull();
      await expectRenderSnapshot(() => fireEvent.tap(toggle), "extend safe area off");
      expect(view.queryByText("확장 전 (AS IS) · extendSafeAreaX=false")).not.toBeNull();
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "add entry");
      expect(removeButtons(view).length).toBe(7);
    },
    field: async (view) => {
      expect(removeButtons(view).length).toBe(1);
      await expectRenderSnapshot(() => fireEvent.tap(removeButtons(view)[0]!), "remove last entry");
      expect(removeButtons(view).length).toBe(0);
      expect(view.queryByText("최소 1장은 첨부해야 해요")).not.toBeNull();
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "add entry");
      expect(removeButtons(view).length).toBe(1);
      expect(view.queryByText("최소 1장은 첨부해야 해요")).toBeNull();
    },
    reorderable: async (view) => {
      expect(removeButtons(view).length).toBe(3);
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "add entry");
      expect(removeButtons(view).length).toBe(4);
      await expectRenderSnapshot(() => fireEvent.tap(removeButtons(view)[0]!), "remove entry");
      expect(removeButtons(view).length).toBe(3);
    },
    status: async (view) => {
      rs.useFakeTimers({ toFake: ["setTimeout"] });
      try {
        expect(removeButtons(view).length).toBe(3);
        await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "재시도")), "retry error");
        await expectRenderSnapshot(() => rs.advanceTimersByTimeAsync(750), "complete retry");
        expect(view.queryByText("재시도")).toBeNull();

        await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "add uploading entry");
        expect(removeButtons(view).length).toBe(4);
        await expectRenderSnapshot(() => rs.advanceTimersByTimeAsync(750), "complete upload");
      } finally {
        rs.useRealTimers();
      }
    },
    trigger: async (view) => {
      expect(removeButtons(view).length).toBe(1);
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "add second entry");
      expect(removeButtons(view).length).toBe(2);
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "add third entry");
      expect(removeButtons(view).length).toBe(3);
      await expectRenderSnapshot(() => fireEvent.tap(removeButtons(view)[0]!), "remove entry");
      expect(removeButtons(view).length).toBe(2);
    },
    "value-changes": async (view) => {
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "add entry");
      expect(view.queryByText("added: value-change-0")).not.toBeNull();
      await expectRenderSnapshot(() => fireEvent.tap(removeButtons(view)[0]!), "remove entry");
      expect(view.queryByText("removed: value-change-0")).not.toBeNull();
    },
    "video-duration": async (view) => {
      expect(removeButtons(view).length).toBe(3);
      await expectRenderSnapshot(() => fireEvent.tap(removeButtons(view)[0]!), "remove entry");
      expect(removeButtons(view).length).toBe(2);
    },
  },
);
