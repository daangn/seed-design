import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { fireInput, fireNativeEvent, recordUiMethodCalls } from "./native-input";
import { describeScenarios, getByLabel, type ScenarioView } from "./scenarios";

const uiMethodCalls = recordUiMethodCalls();

function textareas(view: ScenarioView) {
  return [...view.container.querySelectorAll("textarea")];
}

function focusRequests() {
  return uiMethodCalls.filter((call) => call.method === "focus").length;
}

function focusedFields(view: ScenarioView) {
  return view.container.querySelectorAll(".seed-text-input__root--focused_true").length;
}

async function editField(
  view: ScenarioView,
  label: string,
  value: string,
  { expectFocusRequest = true } = {},
) {
  const textarea = getByLabel(view, label);
  await expectRenderSnapshot(() => fireNativeEvent(textarea, "tap"), "tap");
  if (expectFocusRequest) {
    expect(focusRequests()).toBe(1);
  }
  await expectRenderSnapshot(() => fireNativeEvent(textarea, "focus"), "focus");
  expect(focusedFields(view)).toBe(1);
  await expectRenderSnapshot(() => fireInput(textarea, value), "type");
  await expectRenderSnapshot(() => fireNativeEvent(textarea, "blur", { value }), "blur");
  expect(focusedFields(view)).toBe(0);
}

async function typeEach(view: ScenarioView, names: string[]) {
  const fields = textareas(view);
  expect(fields).toHaveLength(names.length);
  for (const [index, name] of names.entries()) {
    await expectRenderSnapshot(() => fireInput(fields[index]!, "당근"), `type ${name}`);
  }
}

async function tapEach(view: ScenarioView, label: string, names: string[]) {
  const fields = [...view.container.querySelectorAll(`[accessibility-label="${label}"]`)];
  expect(fields).toHaveLength(names.length);
  for (const [index, name] of names.entries()) {
    await expectRenderSnapshot(() => fireNativeEvent(fields[index]!, "tap"), `tap ${name}`);
  }
  expect(focusRequests()).toBe(0);
}

const VARIANTS = ["outline", "outline invalid"];

describeScenarios(
  "text-field-textarea",
  import.meta.glob("../src/text-field-textarea/*.tsx", { eager: true }),
  {
    // `fixed-height`(autoresize=false) 렌더 뒤 같은 워커의 autoresize=true textarea에서 ref가 붙지 않아 focus 요청 검증은 생략한다.
    preview: (view) => editField(view, "라벨", "당근", { expectFocusRequest: false }),
    enabled: (view) => typeEach(view, VARIANTS),
    disabled: (view) => tapEach(view, "라벨", VARIANTS),
    "read-only": (view) => tapEach(view, "라벨", VARIANTS),
    size: (view) =>
      typeEach(view, ["outline large", "outline medium", "underline large", "underline medium"]),
    indicator: (view) => typeEach(view, ["indicator", "required", "required indicator"]),
    constraints: (view) => editField(view, "라벨", "당근\n마켓"),
    "fixed-height": (view) => editField(view, "라벨", "당근\n마켓"),
    "controlled-state": async (view) => {
      await editField(view, "자기소개", "반가워요");
      expect(view.container.textContent).toContain("입력값: 반가워요");
    },
    formatting: async (view) => {
      await expectRenderSnapshot(
        () => fireInput(getByLabel(view, "레이블"), "안녕 하세요"),
        "type with space",
      );
    },
    "grapheme-count": async (view) => {
      const textarea = getByLabel(view, "라벨");
      await expectRenderSnapshot(() => fireInput(textarea, "당근마켓"), "type");
      await expectRenderSnapshot(
        () => fireInput(textarea, "당근마켓당근마켓당근"),
        "type over limit",
      );
      const count = view.container.querySelector(".seed-field__characterCount");
      expect(count?.textContent).toBe("10");
    },
    "grapheme-count-controlled": async (view) => {
      await expectRenderSnapshot(() => fireInput(getByLabel(view, "라벨"), "🇰🇷"), "type flag");
      expect(view.container.textContent).toContain("graphemes.length: 1");
    },
    slicing: async (view) => {
      await expectRenderSnapshot(
        () => fireInput(getByLabel(view, "라벨"), "가나다라마바사"),
        "type over limit",
      );
      const count = view.container.querySelector(".seed-field__characterCount");
      expect(count?.textContent).toBe("6");
    },
  },
);
