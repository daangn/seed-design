import "@testing-library/jest-dom";
import { fireEvent, render, waitSchedule } from "@lynx-js/react/testing-library";
import { beforeEach, describe, expect, it, rs } from "@rstest/core";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";

import { RadioGroup as HeadlessRadioGroup } from "@seed-design/lynx-react-radio-group";

import { Checkbox } from "../Checkbox";
import { Switch } from "../Switch";
import { RadioGroup } from "../RadioGroup";
import { Badge } from "../Badge";
import { List, ListHeader } from "./index";

function getRenderedRoot() {
  const root = elementTree.root;

  if (!root) {
    throw new Error("Expected Lynx render root to exist.");
  }

  return root;
}

function getListItem(className: string) {
  const item = getRenderedRoot().querySelector<HTMLElement>(`.${className}`);

  if (!item) {
    throw new Error(`Expected ${className} to exist.`);
  }

  return item;
}

describe("List", () => {
  it("renders the container and item slots", () => {
    render(
      <List.Root className="list-root">
        <List.Item highlighted className="static-item">
          <List.Prefix>앞</List.Prefix>
          <List.Content>
            <List.Title>제목</List.Title>
            <List.Detail>설명</List.Detail>
          </List.Content>
          <List.Suffix>뒤</List.Suffix>
        </List.Item>
      </List.Root>,
    );

    const item = getListItem("static-item");

    expect(getRenderedRoot().querySelector(".list-root")).toHaveClass("seed-list");

    expect(getRenderedRoot().querySelector(".list-root")).toHaveAttribute(
      "accessibility-element",
      "false",
    );

    expect(item.querySelector(".seed-list-item__title")).not.toHaveAttribute(
      "accessibility-elements-hidden",
      "true",
    );

    expect(item.querySelector(".seed-list-item__prefix")).toHaveTextContent("앞");
    expect(item.querySelector(".seed-list-item__title")).toHaveTextContent("제목");
    expect(item.querySelector(".seed-list-item__detail")).toHaveTextContent("설명");
    expect(item.querySelector(".seed-list-item__suffix")).toHaveTextContent("뒤");

    expect(item.querySelector(".seed-list-item__pressedOverlay")).toHaveClass(
      "seed-list-item__pressedOverlay--highlighted_true",
    );
  });

  it("tracks button pressed state and ignores a disabled tap", async () => {
    const onTap = rs.fn();

    const { rerender } = render(
      <List.ButtonItem className="button-item" bindtap={onTap} accessibility-label="열기">
        <List.Content>
          <List.Title>버튼</List.Title>
        </List.Content>
      </List.ButtonItem>,
      { enableMainThread: true, enableBackgroundThread: true },
    );

    await waitSchedule();
    let item = getListItem("button-item");
    fireEvent.touchstart(item, {});
    await waitSchedule();

    expect(item.querySelector(".seed-list-item__pressedOverlay")).toHaveClass(
      "seed-list-item__pressedOverlay--pressed_true",
    );

    fireEvent.tap(item);
    await waitSchedule();
    expect(onTap).toHaveBeenCalledTimes(1);

    rerender(
      <List.ButtonItem disabled className="button-item" bindtap={onTap} accessibility-label="열기">
        <List.Content>
          <List.Title>버튼</List.Title>
        </List.Content>
      </List.ButtonItem>,
    );

    item = getListItem("button-item");
    fireEvent.tap(item);
    await waitSchedule();

    expect(onTap).toHaveBeenCalledTimes(1);
    expect(item).toHaveAttribute("accessibility-traits", "disabled");

    expect(item.querySelector(".seed-list-item__title")).toHaveClass(
      "seed-list-item__title--disabled_true",
    );
  });

  it("derives a button row name from its title without including its detail", () => {
    render(
      <List.ButtonItem className="button-item">
        <List.Content>
          <List.Title>
            <Badge.Root>
              <Badge.Label>알림</Badge.Label>
            </Badge.Root>
            <Badge.Root>
              <Badge.Label>설정</Badge.Label>
            </Badge.Root>
          </List.Title>
          <List.Detail>알림 수신 방법을 변경합니다</List.Detail>
        </List.Content>
      </List.ButtonItem>,
    );

    const item = getListItem("button-item");
    expect(item).toHaveAttribute("flatten", "false");
    expect(item).toHaveAttribute("accessibility-label", "알림 설정");

    for (const slot of ["title", "detail"]) {
      expect(item.querySelector(`.seed-list-item__${slot}`)).toHaveAttribute(
        "accessibility-elements-hidden",
        "true",
      );
    }
  });

  it("requires an explicit row name when the title contains native JSX", () => {
    const warn = rs.spyOn(console, "warn").mockImplementation(() => {});

    try {
      render(
        <List.ButtonItem className="button-item">
          <List.Title>
            <text>알림 수신 동의</text>
          </List.Title>
        </List.ButtonItem>,
      );

      expect(getListItem("button-item")).not.toHaveAttribute("accessibility-label");
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("accessibility-label"));
    } finally {
      warn.mockRestore();
    }
  });

  it("lets native accessibility props override row and text defaults", () => {
    render(
      <List.ButtonItem className="button-item" flatten accessibility-label="직접 지정">
        <List.Title accessibility-element accessibility-elements-hidden={false}>
          제목
        </List.Title>
      </List.ButtonItem>,
    );

    const item = getListItem("button-item");
    expect(item).toHaveAttribute("flatten", "true");
    expect(item).toHaveAttribute("accessibility-label", "직접 지정");

    expect(item.querySelector(".seed-list-item__title")).toHaveAttribute(
      "accessibility-element",
      "true",
    );

    expect(item.querySelector(".seed-list-item__title")).toHaveAttribute(
      "accessibility-elements-hidden",
      "false",
    );
  });

  it("warns only for an unnamed accessibility row", () => {
    const warn = rs.spyOn(console, "warn").mockImplementation(() => {});

    try {
      const { rerender } = render(
        <List.ButtonItem className="button-item">
          <view />
        </List.ButtonItem>,
      );

      expect(warn).toHaveBeenCalledWith(expect.stringContaining("accessibility-label"));
      warn.mockClear();

      rerender(
        <List.ButtonItem className="button-item" accessibility-element={false}>
          <view />
        </List.ButtonItem>,
      );

      expect(warn).not.toHaveBeenCalledWith(expect.stringContaining("accessibility-label"));
    } finally {
      warn.mockRestore();
    }
  });

  it("exposes each control row as one accessibility element with the control contract", () => {
    render(
      <List.Root>
        <List.CheckboxItem className="checkbox-item" indeterminate>
          <List.Title>체크</List.Title>
          <List.Suffix>
            <Checkbox.Control />
          </List.Suffix>
        </List.CheckboxItem>
        <List.SwitchItem className="switch-item">
          <List.Title>스위치</List.Title>
          <List.Suffix>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
          </List.Suffix>
        </List.SwitchItem>
        <HeadlessRadioGroup.Root defaultValue="first">
          <List.RadioItem value="first" className="first-radio">
            <List.Title>첫 번째</List.Title>
          </List.RadioItem>
          <List.RadioItem value="second" className="second-radio">
            <List.Title>두 번째</List.Title>
            <List.Suffix>
              <RadioGroup.ItemControl>
                <RadioGroup.ItemIndicator />
              </RadioGroup.ItemControl>
            </List.Suffix>
          </List.RadioItem>
        </HeadlessRadioGroup.Root>
      </List.Root>,
    );

    const checkbox = getListItem("checkbox-item");
    const switchItem = getListItem("switch-item");
    const first = getListItem("first-radio");
    const second = getListItem("second-radio");

    for (const [row, label, role] of [
      [checkbox, "체크", "checkbox"],
      [switchItem, "스위치", "switch"],
      [second, "두 번째", "radio"],
    ] as const) {
      expect(row).toHaveAttribute("accessibility-element", "true");
      expect(row).toHaveAttribute("accessibility-label", label);
      expect(row).toHaveAttribute("accessibility-role-description", role);
      expect(row).toHaveAttribute("flatten", "false");

      expect(row.querySelector(".seed-list-item__title")).toHaveAttribute(
        "accessibility-elements-hidden",
        "true",
      );

      expect(row.querySelectorAll('[accessibility-element="true"]')).toHaveLength(0);
    }

    expect(checkbox).toHaveAttribute("accessibility-value", "mixed");

    expect(checkbox.querySelector(".seed-checkmark__root")).toHaveClass(
      "seed-checkmark__root--indeterminate_true",
    );

    expect(checkbox.querySelector(".seed-checkmark__root")).not.toHaveClass(
      "seed-checkbox__control",
    );

    expect(switchItem).toHaveAttribute("accessibility-value", "not checked");
    fireEvent.tap(switchItem);
    expect(switchItem).toHaveAttribute("accessibility-value", "checked");

    expect(switchItem.querySelector(".seed-switchmark__root")).toHaveClass(
      "seed-switchmark__root--checked_true",
    );

    expect(first).toHaveAttribute("accessibility-value", "selected");
    expect(second).toHaveAttribute("accessibility-value", "not selected");
    fireEvent.tap(second);
    expect(first).toHaveAttribute("accessibility-value", "not selected");
    expect(second).toHaveAttribute("accessibility-value", "selected");

    expect(second.querySelector(".seed-radiomark__root")).toHaveClass(
      "seed-radiomark__root--checked_true",
    );

    expect(second.querySelector(".seed-radiomark__root")).not.toHaveClass("seed-radio__control");
  });

  it("keeps controlled checkbox values with the parent and blocks disabled rows", () => {
    const onCheckedChange = rs.fn();
    const onSwitchChange = rs.fn();
    const onValueChange = rs.fn();

    render(
      <List.Root>
        <List.CheckboxItem
          className="checkbox-item"
          checked={false}
          onCheckedChange={onCheckedChange}
        >
          <List.Title>체크</List.Title>
        </List.CheckboxItem>
        <List.SwitchItem className="switch-item" disabled onCheckedChange={onSwitchChange}>
          <List.Title>스위치</List.Title>
        </List.SwitchItem>
        <HeadlessRadioGroup.Root disabled defaultValue="first" onValueChange={onValueChange}>
          <List.RadioItem value="second" className="second-radio">
            <List.Title>두 번째</List.Title>
          </List.RadioItem>
        </HeadlessRadioGroup.Root>
      </List.Root>,
    );

    const checkbox = getListItem("checkbox-item");
    fireEvent.tap(checkbox);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(checkbox).toHaveAttribute("accessibility-value", "not checked");

    const switchItem = getListItem("switch-item");
    fireEvent.tap(switchItem);
    expect(onSwitchChange).not.toHaveBeenCalled();
    expect(switchItem).toHaveAttribute("accessibility-traits", "disabled");

    const second = getListItem("second-radio");
    fireEvent.tap(second);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(second).toHaveAttribute("accessibility-value", "not selected");
    expect(second).toHaveAttribute("accessibility-traits", "disabled");

    expect(second.querySelector(".seed-list-item__title")).toHaveClass(
      "seed-list-item__title--disabled_true",
    );
  });

  it("scales only interactive row content and suppresses nested control targets", () => {
    render(
      <List.Root>
        <List.Item className="static-row">
          <List.Title>Static</List.Title>
        </List.Item>
        <List.CheckboxItem className="check-row">
          <List.Prefix>
            <Checkbox.Control />
          </List.Prefix>
          <List.Title>Check</List.Title>
        </List.CheckboxItem>
        <List.SwitchItem className="switch-row">
          <List.Title>Switch</List.Title>
          <List.Suffix>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
          </List.Suffix>
        </List.SwitchItem>
        <HeadlessRadioGroup.Root>
          <List.RadioItem value="a" className="radio-row">
            <List.Title>Radio</List.Title>
            <List.Prefix>
              <RadioGroup.ItemControl />
            </List.Prefix>
          </List.RadioItem>
        </HeadlessRadioGroup.Root>
      </List.Root>,
    );

    expect(getListItem("static-row").querySelector(".seed-list-item__layout")).not.toHaveAttribute(
      "flatten",
      "false",
    );

    for (const name of ["check-row", "switch-row", "radio-row"]) {
      const row = getListItem(name);
      const layout = row.querySelector(".seed-list-item__layout")!;
      expect(layout).toHaveAttribute("flatten", "false");
      expect(layout).not.toContainElement(row.querySelector(".seed-list-item__pressedOverlay"));

      if (name === "switch-row") {
        // Switch keeps its native view for its own thumb animation even without a scale target.
        expect(layout.querySelector(".seed-switchmark__root")).toHaveAttribute("flatten", "false");
      } else {
        expect(layout.querySelectorAll('[flatten="false"]')).toHaveLength(0);
      }
    }
  });

  it("tags the root, header, and every item kind with their Rootage components", () => {
    render(
      <List.Root>
        <ListHeader>목록</ListHeader>
        <List.Item className="static-item">
          <List.Title>제목</List.Title>
        </List.Item>
        <List.ButtonItem className="button-item">
          <List.Title>버튼</List.Title>
        </List.ButtonItem>
        <List.CheckboxItem className="checkbox-item">
          <List.Title>체크</List.Title>
        </List.CheckboxItem>
      </List.Root>,
    );

    expect(getRenderedRoot().querySelector(".seed-list")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:List",
    );

    expect(getRenderedRoot().querySelector(".seed-list-header")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:ListHeader;variant=mediumWeak",
    );

    for (const item of ["static-item", "button-item", "checkbox-item"]) {
      expect(getListItem(item)).toHaveAttribute("ios-platform-accessibility-id", "seed:ListItem");
    }
  });

  it("tags a passed header variant and lets consumer tags win", () => {
    render(
      <List.Root ios-platform-accessibility-id="settings-list">
        <ListHeader variant="boldSolid" ios-platform-accessibility-id="settings-header">
          목록
        </ListHeader>
        <List.Item className="static-item" ios-platform-accessibility-id="settings-row">
          <List.Title>제목</List.Title>
        </List.Item>
      </List.Root>,
    );

    expect(getRenderedRoot().querySelector(".seed-list")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "settings-list",
    );

    expect(getRenderedRoot().querySelector(".seed-list-header")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "settings-header",
    );

    expect(getListItem("static-item")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "settings-row",
    );

    render(<ListHeader variant="boldSolid">목록</ListHeader>);

    expect(getRenderedRoot().querySelector(".seed-list-header")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:ListHeader;variant=boldSolid",
    );
  });
});

describe("List.ButtonItem render scenarios", () => {
  // Matches `LONG_PRESS_DURATION` in `@seed-design/lynx-react-use-press-tap`.
  const LONG_PRESS_DURATION = 500;

  // The test environment runs Main Thread timer callbacks with Background globals active.
  beforeEach(() => {
    const originalSetTimeout = globalThis.setTimeout;

    const mainThreadSetTimeout = ((callback: () => void, ms?: number) => {
      if (!__MAIN_THREAD__) return originalSetTimeout(callback, ms);

      return originalSetTimeout(() => {
        const wasMainThread = __MAIN_THREAD__;
        if (!wasMainThread) lynxTestingEnv.switchToMainThread();

        try {
          callback();
        } finally {
          if (!wasMainThread) lynxTestingEnv.switchToBackgroundThread();
        }
      }, ms);
    }) as typeof setTimeout;

    globalThis.setTimeout = mainThreadSetTimeout;
    lynxTestingEnv.mainThread.globalThis["setTimeout"] = mainThreadSetTimeout;

    return () => {
      globalThis.setTimeout = originalSetTimeout;

      lynxTestingEnv.mainThread.globalThis["setTimeout"] =
        undefined as unknown as typeof setTimeout;
    };
  });

  function wait(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function isPressed() {
    return getListItem("button-item")
      .querySelector(".seed-list-item__pressedOverlay")
      ?.classList.contains("seed-list-item__pressedOverlay--pressed_true");
  }

  function ButtonItem(props: { onTap?: () => void; onLongPress?: () => void }) {
    return (
      <List.ButtonItem
        className="button-item"
        accessibility-label="열기"
        bindtap={props.onTap}
        onLongPress={props.onLongPress}
      >
        <List.Title>버튼</List.Title>
      </List.ButtonItem>
    );
  }

  function renderDualThread(ui: Parameters<typeof render>[0]) {
    return render(ui, { enableMainThread: true, enableBackgroundThread: true });
  }

  it("presses, releases, and taps", async () => {
    const onTap = rs.fn();

    await expectRenderSnapshot(() => {
      renderDualThread(<ButtonItem onTap={onTap} />);
    }, "mount");

    await expectRenderSnapshot(
      () => fireEvent.touchstart(getListItem("button-item"), {}),
      "touchstart",
    );

    expect(isPressed()).toBe(true);

    await expectRenderSnapshot(() => {
      fireEvent.touchend(getListItem("button-item"), {});
      fireEvent.tap(getListItem("button-item"), {});
    }, "touchend and tap");

    expect(isPressed()).toBe(false);
    expect(onTap).toHaveBeenCalledTimes(1);
  });

  it("fires a long press once, keeps the press until release, and skips the following tap", async () => {
    const onTap = rs.fn();
    const onLongPress = rs.fn();

    await expectRenderSnapshot(() => {
      renderDualThread(<ButtonItem onTap={onTap} onLongPress={onLongPress} />);
    }, "mount");

    await expectRenderSnapshot(async () => {
      fireEvent.touchstart(getListItem("button-item"), { detail: { x: 0, y: 0 } });
      await wait(LONG_PRESS_DURATION + 50);
    }, "long press");

    expect(onLongPress).toHaveBeenCalledTimes(1);
    expect(isPressed()).toBe(true);

    await expectRenderSnapshot(() => {
      fireEvent.touchend(getListItem("button-item"), {});
      fireEvent.tap(getListItem("button-item"), {});
    }, "touchend and tap after long press");

    expect(isPressed()).toBe(false);
    expect(onTap).not.toHaveBeenCalled();

    await expectRenderSnapshot(() => {
      fireEvent.touchstart(getListItem("button-item"), { detail: { x: 0, y: 0 } });
      fireEvent.touchend(getListItem("button-item"), {});
      fireEvent.tap(getListItem("button-item"), {});
    }, "next tap");

    expect(onTap).toHaveBeenCalledTimes(1);
    expect(onLongPress).toHaveBeenCalledTimes(1);
  });
});
