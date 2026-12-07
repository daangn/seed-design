import { describeScenarios, mountOnly } from "./scenarios";

describeScenarios("scroll-fog", import.meta.glob("../src/scroll-fog/*.tsx", { eager: true }), {
  preview: mountOnly,
  horizontal: mountOnly,
  size: mountOnly,
  sizes: mountOnly,
});
