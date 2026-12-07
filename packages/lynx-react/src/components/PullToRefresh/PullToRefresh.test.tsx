import "@testing-library/jest-dom";
import { render } from "@lynx-js/react/testing-library";
import { describe, expect, it } from "@rstest/core";

import { PullToRefreshRoot } from "./PullToRefresh";

describe("PullToRefresh", () => {
  it("tags the root and lets a consumer ios-platform-accessibility-id win", () => {
    render(<PullToRefreshRoot />);
    expect(elementTree.root?.querySelector(".seed-pull-to-refresh__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:PullToRefresh",
    );

    render(<PullToRefreshRoot ios-platform-accessibility-id={undefined} />);
    expect(elementTree.root?.querySelector(".seed-pull-to-refresh__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:PullToRefresh",
    );

    render(<PullToRefreshRoot ios-platform-accessibility-id="feed-refresh" />);
    expect(elementTree.root?.querySelector(".seed-pull-to-refresh__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "feed-refresh",
    );
  });
});
