import { describeScenarios, mountOnly } from "./scenarios";

describeScenarios(
  "manner-temp-badge",
  import.meta.glob("../src/manner-temp-badge/*.tsx", { eager: true }),
  {
    preview: mountOnly,
  },
);
