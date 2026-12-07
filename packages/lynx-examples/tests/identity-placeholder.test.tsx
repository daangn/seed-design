import { describeScenarios, mountOnly } from "./scenarios";

describeScenarios(
  "identity-placeholder",
  import.meta.glob("../src/identity-placeholder/*.tsx", { eager: true }),
  {
    "aspect-ratio": mountOnly,
    identity: mountOnly,
    preview: mountOnly,
  },
);
