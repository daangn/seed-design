import { createLynxRstestConfig } from "@seed-design/lynx-rstest-config";

export default await createLynxRstestConfig({
  include: ["tests/*-published.test.tsx"],
});
