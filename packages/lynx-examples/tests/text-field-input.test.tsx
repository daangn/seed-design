import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { fireInput, fireNativeEvent, recordUiMethodCalls } from "./native-input";
import { describeScenarios, getByLabel, type ScenarioView } from "./scenarios";

const uiMethodCalls = recordUiMethodCalls();

function inputs(view: ScenarioView) {
  return [...view.container.querySelectorAll("input")];
}

function focusRequests() {
  return uiMethodCalls.filter((call) => call.method === "focus").length;
}

function focusedFields(view: ScenarioView) {
  return view.container.querySelectorAll(".seed-text-input__root--focused_true").length;
}

/** 필드를 탭해 focus를 요청하고, native focus·입력·blur를 차례로 보낸다. */
async function editField(view: ScenarioView, label: string, value: string) {
  const input = getByLabel(view, label);
  await expectRenderSnapshot(() => fireNativeEvent(input, "tap"), "tap");
  expect(focusRequests()).toBe(1);
  await expectRenderSnapshot(() => fireNativeEvent(input, "focus"), "focus");
  expect(focusedFields(view)).toBe(1);
  await expectRenderSnapshot(() => fireInput(input, value), "type");
  await expectRenderSnapshot(() => fireNativeEvent(input, "blur", { value }), "blur");
  expect(focusedFields(view)).toBe(0);
}

/** 예제의 입력마다 값을 입력한다. `names`는 입력 순서대로 붙인 hint 이름이다. */
async function typeEach(view: ScenarioView, names: string[]) {
  const fields = inputs(view);
  expect(fields).toHaveLength(names.length);
  for (const [index, name] of names.entries()) {
    await expectRenderSnapshot(() => fireInput(fields[index]!, "당근"), `type ${name}`);
  }
}

/** 입력할 수 없는 필드를 탭한다. focus 요청이 없어야 한다. */
async function tapEach(view: ScenarioView, label: string, names: string[]) {
  const fields = [...view.container.querySelectorAll(`[accessibility-label="${label}"]`)];
  expect(fields).toHaveLength(names.length);
  for (const [index, name] of names.entries()) {
    await expectRenderSnapshot(() => fireNativeEvent(fields[index]!, "tap"), `tap ${name}`);
  }
  expect(focusRequests()).toBe(0);
}

const VARIANTS = ["outline", "outline invalid", "underline", "underline invalid"];

describeScenarios(
  "text-field-input",
  import.meta.glob("../src/text-field-input/*.tsx", { eager: true }),
  {
    preview: (view) => editField(view, "라벨", "당근"),
    enabled: (view) => typeEach(view, VARIANTS),
    disabled: (view) => tapEach(view, "라벨", VARIANTS),
    "read-only": (view) => tapEach(view, "라벨", VARIANTS),
    size: (view) =>
      typeEach(view, ["outline large", "outline medium", "underline large", "underline medium"]),
    prefix: (view) =>
      typeEach(view, ["outline text", "outline icon", "underline text", "underline icon"]),
    suffix: (view) =>
      typeEach(view, ["outline text", "outline icon", "underline text", "underline icon"]),
    "both-affixes": (view) =>
      typeEach(view, ["outline text", "outline icon", "underline text", "underline icon"]),
    indicator: (view) => typeEach(view, ["indicator", "required", "required indicator"]),
    "grapheme-count": async (view) => {
      const [field, invalidField] = inputs(view);
      await expectRenderSnapshot(() => fireInput(field!, "당근마켓"), "type");
      await expectRenderSnapshot(
        () => fireInput(field!, "당근마켓당근마켓당근"),
        "type over limit",
      );
      await expectRenderSnapshot(() => fireInput(invalidField!, "당근"), "type invalid");
      const counts = [...view.container.querySelectorAll(".seed-field__characterCount")];
      expect(counts.map((count) => count.textContent)).toEqual(["10", "2"]);
    },
    "grapheme-count-controlled": async (view) => {
      await expectRenderSnapshot(() => fireInput(getByLabel(view, "라벨"), "🇰🇷"), "type flag");
      expect(view.container.textContent).toContain("graphemes.length: 1");
    },
    "controlled-state": async (view) => {
      await editField(view, "이름", "반가워요");
      expect(view.container.textContent).toContain("입력값: 반가워요");
    },
    "number-formatting": async (view) => {
      await expectRenderSnapshot(() => fireInput(getByLabel(view, "금액"), "1,0005"), "type");
      expect(uiMethodCalls.filter((call) => call.method === "setValue").at(-1)?.params).toEqual({
        value: "10,005",
      });
    },
    slicing: async (view) => {
      await expectRenderSnapshot(
        () => fireInput(getByLabel(view, "라벨"), "가나다라마바사"),
        "type over limit",
      );
      expect(uiMethodCalls.filter((call) => call.method === "setValue").at(-1)?.params).toEqual({
        value: "가나다라마바",
      });
    },
    "seed-truncation-repro": async (view) => {
      await editField(view, "Input focus rendering", "당근");
      expect(view.container.textContent).toContain("Value: 당근");
    },
    "xelement-truncation-repro": async (view) => {
      const input = view.container.querySelector("input")!;
      await expectRenderSnapshot(() => fireNativeEvent(input, "focus"), "focus");
      expect(view.container.textContent).toContain("State: focused");
      await expectRenderSnapshot(() => fireInput(input, "당근"), "type");
      await expectRenderSnapshot(() => fireNativeEvent(input, "blur", { value: "당근" }), "blur");
      expect(view.container.textContent).toContain("State: blurred");
      expect(view.container.textContent).toContain("Value: 당근");
    },
  },
);
