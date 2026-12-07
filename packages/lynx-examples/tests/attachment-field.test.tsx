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

function triggerButtons(view: ScenarioView) {
  return [...view.container.querySelectorAll('[accessibility-label="파일 선택"]')];
}

function triggerButton(view: ScenarioView) {
  return getByLabel(view, "파일 선택");
}

describeScenarios(
  "attachment-field",
  import.meta.glob("../src/attachment-field/*.tsx", { eager: true }),
  {
    readonly: mountOnly,
    preview: async (view) => {
      expect(removeButtons(view).length).toBe(0);
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "select file");
      expect(removeButtons(view).length).toBe(1);
      await expectRenderSnapshot(() => fireEvent.tap(removeButtons(view)[0]!), "remove file");
      expect(removeButtons(view).length).toBe(0);
    },
    "accept-image": async (view) => {
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "accept image");
      expect(removeButtons(view).length).toBe(1);
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "reject non-image");
      expect(view.queryByText("지원하지 않는 파일 형식입니다")).not.toBeNull();
    },
    controlled: async (view) => {
      expect(removeButtons(view).length).toBe(0);
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "select file");
      expect(removeButtons(view).length).toBe(1);
      await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "전체 삭제")), "clear all");
      expect(removeButtons(view).length).toBe(0);
    },
    "custom-inset": async (view) => {
      expect(removeButtons(view).length).toBe(8);
      await expectRenderSnapshot(() => fireEvent.tap(removeButtons(view)[0]!), "remove file");
      expect(removeButtons(view).length).toBe(7);
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "add file");
      expect(removeButtons(view).length).toBe(8);
    },
    "custom-validation": async (view) => {
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "reject long filename");
      expect(
        view.queryByText('"filename-too-long.txt"은(는) 파일 이름이 8자를 초과합니다.'),
      ).not.toBeNull();
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "accept valid filename");
      expect(removeButtons(view).length).toBe(1);
      expect(
        view.queryByText('"filename-too-long.txt"은(는) 파일 이름이 8자를 초과합니다.'),
      ).toBeNull();
    },
    "customizing-items": async (view) => {
      rs.useFakeTimers({ toFake: ["setTimeout"] });
      try {
        await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "select image");
        expect(removeButtons(view).length).toBe(1);
        expect(view.queryByText("대표사진")).not.toBeNull();
        await expectRenderSnapshot(() => rs.advanceTimersByTimeAsync(500), "finish upload");
        await expectRenderSnapshot(() => fireEvent.tap(removeButtons(view)[0]!), "remove image");
        expect(removeButtons(view).length).toBe(0);
      } finally {
        rs.useRealTimers();
      }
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
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "select file");
      expect(removeButtons(view).length).toBe(7);
    },
    field: async (view) => {
      const triggers = triggerButtons(view);
      expect(triggers.length).toBe(2);
      await expectRenderSnapshot(
        () => fireEvent.tap(triggers[1]!),
        "select file in optional field",
      );
      expect(removeButtons(view).length).toBe(1);
      await expectRenderSnapshot(() => fireEvent.tap(removeButtons(view)[0]!), "remove file");
      expect(removeButtons(view).length).toBe(0);
    },
    "invalid-file-type": async (view) => {
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "reject pdf");
      expect(view.queryByText('"document.pdf": 지원하지 않는 파일 형식입니다')).not.toBeNull();
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "accept jpeg");
      expect(removeButtons(view).length).toBe(1);
      expect(view.queryByText('"document.pdf": 지원하지 않는 파일 형식입니다')).toBeNull();
    },
    "max-files": async (view) => {
      expect(removeButtons(view).length).toBe(1);
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "select 3 files");
      const countAfterSelect = removeButtons(view).length;
      expect(countAfterSelect).toBeGreaterThanOrEqual(1);
      await expectRenderSnapshot(() => fireEvent.tap(removeButtons(view)[0]!), "remove file");
      expect(removeButtons(view).length).toBe(countAfterSelect - 1);
    },
    reorderable: async (view) => {
      expect(removeButtons(view).length).toBe(3);
      await expectRenderSnapshot(() => fireEvent.tap(removeButtons(view)[0]!), "remove file");
      expect(removeButtons(view).length).toBe(2);
    },
    status: async (view) => {
      rs.useFakeTimers({ toFake: ["setTimeout"] });
      try {
        await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "start upload");
        expect(removeButtons(view).length).toBe(1);
        await expectRenderSnapshot(() => rs.advanceTimersByTimeAsync(250), "upload 50%");
        await expectRenderSnapshot(() => rs.advanceTimersByTimeAsync(250), "upload error");
        expect(view.queryByText("재시도")).not.toBeNull();
        await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "재시도")), "retry upload");
        await expectRenderSnapshot(() => rs.advanceTimersByTimeAsync(500), "retry success");
        expect(view.queryByText("재시도")).toBeNull();
      } finally {
        rs.useRealTimers();
      }
    },
    trigger: async (view) => {
      expect(removeButtons(view).length).toBe(1);
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "add second file");
      expect(removeButtons(view).length).toBe(2);
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "add third file");
      expect(removeButtons(view).length).toBe(3);
      await expectRenderSnapshot(() => fireEvent.tap(removeButtons(view)[0]!), "remove file");
      expect(removeButtons(view).length).toBe(2);
    },
    validation: async (view) => {
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "reject small file");
      expect(view.queryByText('"small.txt": 크기가 1KB 미만입니다')).not.toBeNull();
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "accept valid file");
      expect(removeButtons(view).length).toBe(1);
      expect(view.queryByText('"small.txt": 크기가 1KB 미만입니다')).toBeNull();
    },
    "value-changes": async (view) => {
      rs.useFakeTimers({ toFake: ["setTimeout"] });
      try {
        await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "select file");
        expect(view.queryByText("onFileAccept: value-changes.txt")).not.toBeNull();
        await expectRenderSnapshot(() => rs.advanceTimersByTimeAsync(500), "finish upload");
        await expectRenderSnapshot(() => fireEvent.tap(removeButtons(view)[0]!), "remove file");
        expect(removeButtons(view).length).toBe(0);
      } finally {
        rs.useRealTimers();
      }
    },
    "video-duration": async (view) => {
      expect(removeButtons(view).length).toBe(3);
      await expectRenderSnapshot(() => fireEvent.tap(triggerButton(view)), "select files");
      expect(removeButtons(view).length).toBe(6);
      await expectRenderSnapshot(() => fireEvent.tap(removeButtons(view)[0]!), "remove file");
      expect(removeButtons(view).length).toBe(5);
    },
  },
);
