import { createEvent, fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, getByLabel, getByText, type ScenarioView } from "./scenarios";

function dispatchInput(element: Element, value: string) {
  const payload = { detail: { value } };
  const event = createEvent("bindEvent:input", element, payload);
  Object.assign(event, payload);
  element.dispatchEvent(event);
}

function dispatchNativeEvent(element: Element, name: string) {
  element.dispatchEvent(new Event(`bindEvent:${name}`));
}

async function focusTypeBlur(view: ScenarioView, element: Element, value: string, prefix = "") {
  const tag = prefix ? `${prefix} ` : "";
  await expectRenderSnapshot(() => dispatchNativeEvent(element, "focus"), `${tag}focus`);
  expect(view.container.querySelector('[class*="focused_true"]')).not.toBeNull();
  await expectRenderSnapshot(() => dispatchInput(element, value), `${tag}input`);
  await expectRenderSnapshot(() => dispatchNativeEvent(element, "blur"), `${tag}blur`);
  expect(view.container.querySelector('[class*="focused_true"]')).toBeNull();
}

function findInput(view: ScenarioView, selector: string) {
  const el = view.container.querySelector(selector);
  if (!el) throw new Error(`Missing ${selector}`);
  return el;
}

describeScenarios(
  "keyboard-avoiding-scroll-view",
  import.meta.glob("../src/keyboard-avoiding-scroll-view/*.tsx", { eager: true }),
  {
    input: async (view) => {
      const input = getByLabel(view, "주소");
      await focusTypeBlur(view, input, "서초동");
    },
    "autoresizing-textarea": async (view) => {
      const textarea = getByLabel(view, "자기소개");
      await focusTypeBlur(view, textarea, "안녕하세요\n반갑습니다");
    },
    footer: async (view) => {
      const input = getByLabel(view, "닉네임");
      await focusTypeBlur(view, input, "당근이");
      const button = getByText(view, "완료");
      await expectRenderSnapshot(() => fireEvent.tap(button), "tap submit");
    },
    "segmented-text-input": async (view) => {
      const first = findInput(view, "input");
      await focusTypeBlur(view, first, "900101", "first segment");
    },
  },
);
