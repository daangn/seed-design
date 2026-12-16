import "@testing-library/jest-dom";
import { render } from "@lynx-js/react/testing-library";
import { describe, expect, it } from "@rstest/core";

import * as ChipTabs from "./ChipTabs.namespace";

describe("ChipTabs", () => {
  it("tags the root with the Rootage chip-tablist variant and lets a consumer tag win", () => {
    const { container, rerender } = render(
      <ChipTabs.Root defaultValue="all" variant="neutralOutline">
        <ChipTabs.List>
          <ChipTabs.Trigger value="all">전체</ChipTabs.Trigger>
        </ChipTabs.List>
      </ChipTabs.Root>,
    );

    expect(container.querySelector(".seed-chip-tabs__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:ChipTablist;variant=neutralOutline",
    );

    rerender(<ChipTabs.Root defaultValue="all" ios-platform-accessibility-id="feed-filter" />);

    expect(container.querySelector(".seed-chip-tabs__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "feed-filter",
    );
  });
});
