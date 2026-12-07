import "@testing-library/jest-dom";
import { render } from "@lynx-js/react/testing-library";
import { describe, expect, it } from "@rstest/core";

import { NotificationBadge, NotificationBadgePositioner } from "./NotificationBadge";

describe("NotificationBadge", () => {
  it("inherits the positioner's size and preserves user class names", () => {
    render(
      <view>
        <NotificationBadgePositioner attach="text" size="small" className="custom-positioner">
          <NotificationBadge className="custom-badge" />
        </NotificationBadgePositioner>
      </view>,
    );

    const positioner = elementTree.root?.querySelector(".seed-notification-badge-positioner");
    const badge = elementTree.root?.querySelector(".seed-notification-badge__root");
    const label = elementTree.root?.querySelector(".seed-notification-badge__label");

    expect(positioner).toHaveClass("custom-positioner");
    expect(positioner).toHaveClass("seed-notification-badge-positioner--attach_text");
    expect(positioner).toHaveClass("seed-notification-badge-positioner--size_small");
    expect(badge).toHaveClass("custom-badge");
    expect(badge).toHaveClass("seed-notification-badge__root--size_small");
    expect(label).toHaveAttribute("text-single-line-vertical-align", "center");
  });

  it("lets a directly passed size override the positioner's size", () => {
    render(
      <view>
        <NotificationBadgePositioner attach="text" size="small">
          <NotificationBadge size="large">3</NotificationBadge>
        </NotificationBadgePositioner>
      </view>,
    );

    const positioner = elementTree.root?.querySelector(".seed-notification-badge-positioner");
    const badge = elementTree.root?.querySelector(".seed-notification-badge__root");

    expect(positioner).toHaveClass("seed-notification-badge-positioner--size_small");
    expect(badge).toHaveClass("seed-notification-badge__root--size_large");
    expect(badge).not.toHaveClass("seed-notification-badge__root--size_small");
  });

  it("tags the badge with the size it draws, including the positioner's size", () => {
    render(<NotificationBadge>3</NotificationBadge>);
    expect(elementTree.root?.querySelector(".seed-notification-badge__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:NotificationBadge;size=large",
    );

    render(
      <view>
        <NotificationBadgePositioner attach="text" size="small">
          <NotificationBadge />
        </NotificationBadgePositioner>
      </view>,
    );
    expect(elementTree.root?.querySelector(".seed-notification-badge__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:NotificationBadge;size=small",
    );

    render(<NotificationBadge ios-platform-accessibility-id="chat-unread">3</NotificationBadge>);
    expect(elementTree.root?.querySelector(".seed-notification-badge__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "chat-unread",
    );
  });
});
