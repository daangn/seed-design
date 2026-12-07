import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, getByLabel, type ScenarioView } from "./scenarios";

function remoteImages(view: ScenarioView) {
  return [...view.container.querySelectorAll("image")].filter((image) =>
    image.getAttribute("src")?.startsWith("https://"),
  );
}

async function loadImages(view: ScenarioView, hint = "load images") {
  const images = remoteImages(view);
  expect(images.length).toBeGreaterThan(0);
  await expectRenderSnapshot(() => {
    for (const image of images) fireEvent(image, new Event("bindEvent:load"));
  }, hint);
  for (const image of images) {
    expect(image.className).toContain("loaded_true");
  }
}

async function toggleReaction(view: ScenarioView) {
  const button = getByLabel(view, "좋아요");
  await expectRenderSnapshot(() => fireEvent.tap(button), "like");
  expect(button.querySelector("image")?.className).toContain("fillIcon");
  await expectRenderSnapshot(() => fireEvent.tap(button), "unlike");
  expect(button.querySelector("image")?.className).toContain("lineIcon");
}

describeScenarios("image-frame", import.meta.glob("../src/image-frame/*.tsx", { eager: true }), {
  preview: async (view) => {
    await loadImages(view);
    await loadImages(view, "load images again");
  },
  "border-radius": (view) => loadImages(view),
  ratio: (view) => loadImages(view),
  stroke: (view) => loadImages(view),
  fallback: async (view) => {
    const images = remoteImages(view);
    expect(images.length).toBe(3);
    await expectRenderSnapshot(() => {
      for (const image of images) fireEvent(image, new Event("bindEvent:error"));
    }, "error images");
    for (const image of images) {
      expect(image.className).not.toContain("loaded_true");
    }
    expect((view.queryAllByText("이미지") as HTMLElement[]).length).toBe(3);
  },
  "overlay-custom": (view) => loadImages(view),
  "overlay-inset": (view) => loadImages(view),
  overlay: async (view) => {
    await loadImages(view);
    await toggleReaction(view);
  },
  "overlay-multiple": async (view) => {
    await loadImages(view);
    await toggleReaction(view);
  },
  "extend-safe-area": async (view) => {
    await loadImages(view);
    const toggle = getByLabel(view, "안전 영역까지 확장");
    await expectRenderSnapshot(() => fireEvent.tap(toggle), "extend safe area on");
    expect(view.queryByText('확장 후 (TO BE) · bleedX="safeArea"')).not.toBeNull();
    await expectRenderSnapshot(() => fireEvent.tap(toggle), "extend safe area off");
    expect(view.queryByText("확장 전 (AS IS) · bleedX=0")).not.toBeNull();
  },
});
