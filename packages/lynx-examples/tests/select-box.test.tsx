import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, mountOnly, type ScenarioView } from "./scenarios";

function getColumn(view: ScenarioView, index: number) {
  const columns = view.container.querySelectorAll(".select-box-preview__column");
  const column = columns[index];
  if (column === undefined) throw new Error(`Missing column ${index}`);
  return column;
}

function getItemInColumn(view: ScenarioView, columnIndex: number, label: string) {
  const element = getColumn(view, columnIndex).querySelector(`[accessibility-label="${label}"]`);
  if (element === null) throw new Error(`Missing item "${label}" in column ${columnIndex}`);
  return element;
}

describeScenarios("select-box", import.meta.glob("../src/select-box/*.tsx", { eager: true }), {
  preview: async (view) => {
    const checkMelon = getItemInColumn(view, 0, "Melon");
    const checkApple = getItemInColumn(view, 0, "Apple");
    const radioMango = getItemInColumn(view, 1, "Mango");

    await expectRenderSnapshot(() => fireEvent.tap(checkMelon), "check Melon");
    expect(checkMelon.getAttribute("accessibility-value")).toBe("checked");

    await expectRenderSnapshot(() => fireEvent.tap(checkApple), "uncheck Apple");
    expect(checkApple.getAttribute("accessibility-value")).not.toBe("checked");

    await expectRenderSnapshot(() => fireEvent.tap(radioMango), "select radio Mango");
    expect(radioMango.getAttribute("accessibility-value")).toBe("selected");
  },
  "collapsible-footer": async (view) => {
    const checkWhenSelected = getItemInColumn(view, 0, "선택 시에만 표시 (기본값)");
    const checkWhenNotSelected = getItemInColumn(view, 0, "미선택 시에만 표시");
    const radioWhenNotSelected = getItemInColumn(view, 1, "미선택 시에만 표시");

    expect(
      checkWhenSelected
        .querySelector(".seed-select-box__footer")
        ?.getAttribute("accessibility-elements-hidden"),
    ).toBe("true");
    await expectRenderSnapshot(() => fireEvent.tap(checkWhenSelected), "check when-selected");
    expect(
      checkWhenSelected
        .querySelector(".seed-select-box__footer")
        ?.getAttribute("accessibility-elements-hidden"),
    ).toBe("false");

    expect(
      checkWhenNotSelected
        .querySelector(".seed-select-box__footer")
        ?.getAttribute("accessibility-elements-hidden"),
    ).toBe("false");
    await expectRenderSnapshot(
      () => fireEvent.tap(checkWhenNotSelected),
      "check when-not-selected",
    );
    expect(
      checkWhenNotSelected
        .querySelector(".seed-select-box__footer")
        ?.getAttribute("accessibility-elements-hidden"),
    ).toBe("true");

    await expectRenderSnapshot(
      () => fireEvent.tap(radioWhenNotSelected),
      "select radio when-not-selected",
    );
    expect(radioWhenNotSelected.getAttribute("accessibility-value")).toBe("selected");
    expect(
      radioWhenNotSelected
        .querySelector(".seed-select-box__footer")
        ?.getAttribute("accessibility-elements-hidden"),
    ).toBe("true");
  },
  columns: mountOnly,
  "customizing-label": mountOnly,
  "with-suffix": mountOnly,
  "value-changes": async (view) => {
    const checkApple = getItemInColumn(view, 0, "Apple");
    const radioBanana = getItemInColumn(view, 1, "Banana");

    await expectRenderSnapshot(() => fireEvent.tap(checkApple), "check Apple");
    expect(getColumn(view, 0).querySelector(".select-box-preview__status")?.textContent).toBe(
      "onCheckedChange called: 1 times, last value: true",
    );

    await expectRenderSnapshot(() => fireEvent.tap(radioBanana), "select Banana");
    expect(getColumn(view, 1).querySelector(".select-box-preview__status")?.textContent).toBe(
      "onValueChange called: 1 times, last value: banana",
    );
  },
});
