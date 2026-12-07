import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { fireInput, fireNativeEvent, recordUiMethodCalls } from "./native-input";
import { describeScenarios, getByLabel, getByText, type ScenarioView } from "./scenarios";

const uiMethodCalls = recordUiMethodCalls();

function inputs(view: ScenarioView) {
  return [...view.container.querySelectorAll("input")];
}

function focusRequests() {
  return uiMethodCalls.filter((call) => call.method === "focus").length;
}

function filledDotCount(view: ScenarioView) {
  return view.container.querySelectorAll(".seed-segmented-text-input__filledDot").length;
}

describeScenarios(
  "segmented-text-input",
  import.meta.glob("../src/segmented-text-input/*.tsx", { eager: true }),
  {
    preview: async (view) => {
      const birth = getByLabel(view, "생년월일 6자리");
      const gender = getByLabel(view, "주민등록번호 뒷자리 첫 번째 자리");

      await expectRenderSnapshot(() => fireNativeEvent(birth, "focus"), "focus first");
      await expectRenderSnapshot(() => fireInput(birth, "931205"), "fill first segment");
      expect(focusRequests()).toBe(1);

      await expectRenderSnapshot(() => fireInput(gender, "1"), "fill second segment");
      await expectRenderSnapshot(() => fireNativeEvent(gender, "blur", { value: "1" }), "blur");
    },
    "card-number": async (view) => {
      const fields = inputs(view);
      expect(fields).toHaveLength(8);

      await expectRenderSnapshot(() => fireInput(fields[0]!, "1234"), "fill first card segment 1");
      expect(focusRequests()).toBe(1);

      await expectRenderSnapshot(
        () => fireInput(fields[2]!, "9012"),
        "fill first card masked segment",
      );
      expect(filledDotCount(view)).toBe(4);

      await expectRenderSnapshot(() => fireInput(fields[4]!, "5678"), "fill second card segment 1");
    },
    composition: async (view) => {
      const seg1 = getByLabel(view, "사업자등록번호 앞 3자리");
      const seg2 = getByLabel(view, "사업자등록번호 가운데 2자리");
      const seg3 = getByLabel(view, "사업자등록번호 뒤 5자리");

      await expectRenderSnapshot(() => fireInput(seg1, "123"), "fill segment 1");
      expect(focusRequests()).toBe(1);

      await expectRenderSnapshot(() => fireInput(seg2, "45"), "fill segment 2");
      expect(focusRequests()).toBe(2);

      await expectRenderSnapshot(() => fireInput(seg3, "67890"), "fill segment 3");
    },
    controlled: async (view) => {
      const birth = getByLabel(view, "생년월일 6자리");
      const gender = getByLabel(view, "주민등록번호 뒷자리 첫 번째 자리");

      await expectRenderSnapshot(() => fireInput(birth, "931205"), "fill birth date");
      expect(view.container.textContent).toContain('value: ["931205",""]');

      await expectRenderSnapshot(() => fireInput(gender, "1"), "fill gender digit");
      expect(view.container.textContent).toContain('value: ["931205","1"]');
    },
    "external-keypad": async (view) => {
      const first = getByLabel(view, "카드번호 1-4번째 자리");
      const masked = getByLabel(view, "카드번호 9-12번째 자리");

      await expectRenderSnapshot(() => fireInput(first, "1234"), "type first segment");

      await expectRenderSnapshot(() => fireNativeEvent(masked, "tap"), "open keypad");
      expect(getByText(view, "지우기")).toBeTruthy();

      await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "1")), "press 1");
      expect(filledDotCount(view)).toBe(1);

      await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "2")), "press 2");
      expect(filledDotCount(view)).toBe(2);

      await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "지우기")), "erase");
      expect(filledDotCount(view)).toBe(1);

      await expectRenderSnapshot(() => fireNativeEvent(first, "tap"), "close keypad");
      expect(view.queryByText("지우기")).toBeNull();
    },
    "resident-number-digits": async (view) => {
      const fields = inputs(view);
      expect(fields).toHaveLength(5);

      await expectRenderSnapshot(() => fireInput(fields[0]!, "931205"), "type digits 6");
      await expectRenderSnapshot(() => fireInput(fields[1]!, "931205"), "type digits 7");
      await expectRenderSnapshot(() => fireInput(fields[3]!, "931205"), "type digits 13");
      await expectRenderSnapshot(() => fireInput(fields[4]!, "1234567"), "type digits 13 masked");
      expect(filledDotCount(view)).toBe(7);
    },
    size: async (view) => {
      const fields = inputs(view);
      expect(fields).toHaveLength(8);

      await expectRenderSnapshot(() => fireInput(fields[0]!, "1234"), "type large");
      await expectRenderSnapshot(() => fireInput(fields[4]!, "5678"), "type medium");
    },
    state: async (view) => {
      const fields = inputs(view);
      expect(fields).toHaveLength(6);

      await expectRenderSnapshot(() => fireInput(fields[0]!, "931205"), "type enabled");
      await expectRenderSnapshot(() => fireInput(fields[2]!, "931205"), "type invalid");

      const callsBefore = focusRequests();
      await expectRenderSnapshot(() => fireNativeEvent(fields[4]!, "tap"), "tap disabled");
      const readOnlySegment = view.container.querySelectorAll(
        '[accessibility-label="생년월일 6자리"]',
      )[3]!;
      await expectRenderSnapshot(() => fireNativeEvent(readOnlySegment, "tap"), "tap read-only");
      expect(focusRequests()).toBe(callsBefore);
    },
  },
);
