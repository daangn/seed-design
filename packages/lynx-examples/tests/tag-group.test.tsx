import { describeScenarios, mountOnly } from "./scenarios";

describeScenarios("tag-group", import.meta.glob("../src/tag-group/*.tsx", { eager: true }), {
  "customizing-item": mountOnly,
  "customizing-separators": mountOnly,
  preview: mountOnly,
  sizes: mountOnly,
  tones: mountOnly,
  weights: mountOnly,
  "wrapping-behavior": mountOnly,
});
