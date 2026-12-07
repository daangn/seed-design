import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, mountOnly, type ScenarioView } from "./scenarios";

function remoteImages(view: ScenarioView) {
  return [...view.container.querySelectorAll("image")].filter((image) =>
    image.getAttribute("src")?.startsWith("https://"),
  );
}

/** 원격 이미지마다 native `load`를 보낸다. 불러온 이미지만 탭을 받는다. */
async function loadImages(view: ScenarioView, hint = "load images") {
  const images = remoteImages(view);
  await expectRenderSnapshot(() => {
    for (const image of images) fireEvent(image, new Event("bindEvent:load"));
  }, hint);
  for (const image of images) {
    expect(image.parentElement?.getAttribute("user-interaction-enabled")).toBe("true");
  }
}

describeScenarios("avatar", import.meta.glob("../src/avatar/*.tsx", { eager: true }), {
  preview: async (view) => {
    await loadImages(view);
    await loadImages(view, "load images again");
  },
  badge: (view) => loadImages(view),
  fallback: mountOnly,
  size: (view) => loadImages(view),
  stack: (view) => loadImages(view),
});
