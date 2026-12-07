import { describeScenarios, mountOnly } from "./scenarios";

describeScenarios(
  "content-placeholder",
  import.meta.glob("../src/content-placeholder/*.tsx", { eager: true }),
  {
    preview: mountOnly,
    sizes: mountOnly,
    svg: mountOnly,
    type: mountOnly,
  },
);
