import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { fireInput, fireNativeEvent, recordUiMethodCalls } from "./native-input";
import { describeScenarios, getByLabel } from "./scenarios";

const uiMethodCalls = recordUiMethodCalls();

describeScenarios("search-input", import.meta.glob("../src/search-input/*.tsx", { eager: true }), {
  preview: async (view) => {
    const input = getByLabel(view, "검색");

    await expectRenderSnapshot(() => fireInput(input, "당근"), "type");
    expect(view.container.querySelector(".seed-search-input__clearButton")).not.toBeNull();

    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "지우기")), "clear");
    expect(view.container.querySelector(".seed-search-input__clearButton")).toBeNull();
    expect(uiMethodCalls.filter((call) => call.method === "setValue").at(-1)?.params).toEqual({
      value: "",
    });
  },
  submit: async (view) => {
    const input = getByLabel(view, "검색");

    await expectRenderSnapshot(() => fireInput(input, "당근"), "type");
    expect(view.container.querySelector(".seed-search-input__clearButton")).not.toBeNull();

    await expectRenderSnapshot(
      () => fireNativeEvent(input, "confirm", { value: "당근" }),
      "submit",
    );
    expect(view.container.textContent).toContain("검색한 값: 당근");
    expect(uiMethodCalls.filter((call) => call.method === "blur")).toHaveLength(1);

    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "지우기")), "clear");
    expect(view.container.querySelector(".seed-search-input__clearButton")).toBeNull();
  },
});
