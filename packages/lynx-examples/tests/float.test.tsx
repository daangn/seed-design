import { describeScenarios, mountOnly } from "./scenarios";

describeScenarios("float", import.meta.glob("../src/float/*.tsx", { eager: true }), {
  "offset-x": mountOnly,
  "offset-y": mountOnly,
  preview: mountOnly,
});
