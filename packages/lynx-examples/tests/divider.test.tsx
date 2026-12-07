import { describeScenarios, mountOnly } from "./scenarios";

describeScenarios("divider", import.meta.glob("../src/divider/*.tsx", { eager: true }), {
  inset: mountOnly,
  orientation: mountOnly,
  preview: mountOnly,
});
