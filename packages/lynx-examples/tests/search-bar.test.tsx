import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { fireInput, fireNativeEvent, recordUiMethodCalls } from "./native-input";
import { describeScenarios, getByLabel, getByText } from "./scenarios";

const uiMethodCalls = recordUiMethodCalls();

function blurRequests() {
  return uiMethodCalls.filter((call) => call.method === "blur").length;
}

describeScenarios("search-bar", import.meta.glob("../src/search-bar/*.tsx", { eager: true }), {
  preview: async (view) => {
    const input = getByLabel(view, "검색");

    await expectRenderSnapshot(() => fireInput(input, "당근"), "type");
    expect(view.container.querySelector(".seed-search-input__clearButton")).not.toBeNull();

    await expectRenderSnapshot(
      () => fireNativeEvent(input, "confirm", { value: "당근" }),
      "submit",
    );
    expect(view.container.textContent).toContain('"당근" 검색');
    expect(blurRequests()).toBe(1);

    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "지우기")), "clear");
    expect(view.container.querySelector(".seed-search-input__clearButton")).toBeNull();
    expect(uiMethodCalls.filter((call) => call.method === "setValue").at(-1)?.params).toEqual({
      value: "",
    });

    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "뒤로")), "back");
    expect(view.container.textContent).toContain("마지막 액션: 뒤로");

    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "닫기")), "close");
    expect(view.container.textContent).toContain("마지막 액션: 닫기");

    const content = view.container.querySelector(".search-bar-preview__content") as HTMLElement;
    await expectRenderSnapshot(() => fireEvent.tap(content), "tap content to blur");
    expect(blurRequests()).toBe(2);
  },
});
