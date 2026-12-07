import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, getByLabel, mountOnly } from "./scenarios";

describeScenarios("skeleton", import.meta.glob("../src/skeleton/*.tsx", { eager: true }), {
  preview: mountOnly,
  radius: mountOnly,
  tone: mountOnly,
  "line-height": async (view) => {
    const toggle = getByLabel(view, "로딩 중");
    await expectRenderSnapshot(() => fireEvent.tap(toggle), "finish loading");
    expect(view.queryByText("콘텐츠 제목")).not.toBeNull();
    await expectRenderSnapshot(() => fireEvent.tap(toggle), "start loading");
    expect(view.queryByText("콘텐츠 제목")).toBeNull();
  },
});
