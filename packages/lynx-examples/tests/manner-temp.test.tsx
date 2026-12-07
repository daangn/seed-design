import { describeScenarios, mountOnly } from "./scenarios";

describeScenarios("manner-temp", import.meta.glob("../src/manner-temp/*.tsx", { eager: true }), {
  preview: mountOnly,
});
