import { describeScenarios, mountOnly } from "./scenarios";

describeScenarios(
  "progress-circle",
  import.meta.glob("../src/progress-circle/*.tsx", { eager: true }),
  {
    "24": mountOnly,
    "40": mountOnly,
    brand: mountOnly,
    determinate: mountOnly,
    indeterminate: mountOnly,
    neutral: mountOnly,
    preview: mountOnly,
    "static-white": mountOnly,
  },
);
