import "@testing-library/jest-dom";
import { fireEvent, render } from "@lynx-js/react/testing-library";
import * as React from "@lynx-js/react";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";
import { useCollapsibleTrigger } from "@seed-design/lynx-react-collapsible";
import { Accordion } from "./index.js";

function root() {
  const node = elementTree.root;
  if (!node) throw new Error("Expected Lynx render root.");
  return node;
}

function node(selector: string): HTMLElement {
  const result = root().querySelector<HTMLElement>(selector);
  if (!result) throw new Error(`Missing ${selector}`);
  return result;
}

function TestAccordion({
  firstDisabled = false,
  secondDisabled = false,
  ...rootProps
}: React.ComponentProps<typeof Accordion.Root> & {
  firstDisabled?: boolean;
  secondDisabled?: boolean;
}) {
  return (
    <Accordion.Root {...rootProps}>
      <Accordion.Item value="first" disabled={firstDisabled}>
        <Accordion.Header>
          <Accordion.Trigger className="first-trigger">First</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Content className="first-content">
          <text>First content</text>
        </Accordion.Content>
      </Accordion.Item>
      <Accordion.Item value="second" disabled={secondDisabled}>
        <Accordion.Header>
          <Accordion.Trigger className="second-trigger">Second</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Content className="second-content">
          <text>Second content</text>
        </Accordion.Content>
      </Accordion.Item>
    </Accordion.Root>
  );
}

function tap(selector: string) {
  fireEvent.tap(node(selector));
}

function touch(selector: string, name: string) {
  fireEvent(node(selector), new Event(`bindEvent:${name}`));
}

function PressedProbe() {
  const { pressed, triggerProps } = useCollapsibleTrigger();
  return <view className="pressed-probe" {...triggerProps} data-pressed={String(pressed)} />;
}

describe("Accordion headless components", () => {
  it("closes the previous item in single mode", () => {
    render(<TestAccordion defaultValues={["first"]} />);
    tap(".second-trigger");
    expect(node(".first-trigger")).toHaveAttribute("accessibility-value", "접힘");
    expect(node(".second-trigger")).toHaveAttribute("accessibility-value", "펼쳐짐");
    expect(node(".first-content")).toHaveAttribute("accessibility-elements-hidden", "true");
    expect(node(".second-content")).toHaveAttribute("accessibility-elements-hidden", "false");
  });

  it("keeps both items open in multiple mode", () => {
    render(<TestAccordion multiple defaultValues={["first"]} />);
    tap(".second-trigger");
    expect(node(".first-trigger")).toHaveAttribute("accessibility-value", "펼쳐짐");
    expect(node(".second-trigger")).toHaveAttribute("accessibility-value", "펼쳐짐");
  });

  it("reports controlled changes without changing rendered values", () => {
    const onValuesChange = rs.fn();
    render(<TestAccordion values={[]} onValuesChange={onValuesChange} />);
    tap(".first-trigger");
    expect(onValuesChange).toHaveBeenCalledWith(["first"]);
    expect(node(".first-trigger")).toHaveAttribute("accessibility-value", "접힘");
  });

  it("renders transformed controlled values supplied by its parent", () => {
    function Controlled() {
      const [values, setValues] = React.useState<string[]>([]);
      return <TestAccordion values={values} onValuesChange={() => setValues(["second"])} />;
    }

    render(<Controlled />);
    tap(".first-trigger");
    expect(node(".first-trigger")).toHaveAttribute("accessibility-value", "접힘");
    expect(node(".second-trigger")).toHaveAttribute("accessibility-value", "펼쳐짐");
  });

  it.each(["root", "item"] as const)(
    "blocks tap and pressed feedback when the %s is disabled",
    (scope) => {
      const onValuesChange = rs.fn();

      render(
        <Accordion.Root onValuesChange={onValuesChange} disabled={scope === "root"}>
          <Accordion.Item value="first" disabled={scope === "item"}>
            <Accordion.Trigger className="first-trigger" />
            <Accordion.Content className="first-content">Content</Accordion.Content>
            <PressedProbe />
          </Accordion.Item>
        </Accordion.Root>,
      );

      touch(".pressed-probe", "touchstart");
      expect(node(".pressed-probe")).toHaveAttribute("data-pressed", "false");
      tap(".first-trigger");
      expect(onValuesChange).not.toHaveBeenCalled();
      expect(node(".first-trigger")).toHaveAttribute("accessibility-traits", "disabled");
      expect(node(".first-trigger")).toHaveAttribute("accessibility-value", "접힘");
      expect(node(".first-content")).toHaveAttribute("accessibility-elements-hidden", "true");
    },
  );
});

// Snapshots render and commit counts across dual-thread rendering (mount includes hydration).
describe("Accordion render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  function CountedAccordion({
    count,
    disabledItem,
    ...rootProps
  }: React.ComponentProps<typeof Accordion.Root> & { count: number; disabledItem?: string }) {
    return (
      <Accordion.Root {...rootProps}>
        {Array.from({ length: count }, (_, index) => `item-${index}`).map((value) => (
          <Accordion.Item key={value} value={value} disabled={value === disabledItem}>
            <Accordion.Header>
              <Accordion.Trigger className={`trigger-${value}`}>{value}</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content className={`content-${value}`}>
              <text>{value}</text>
            </Accordion.Content>
          </Accordion.Item>
        ))}
      </Accordion.Root>
    );
  }

  function trigger(index: number) {
    return node(`.trigger-item-${index}`);
  }

  async function mount(ui: React.ReactElement) {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = render(ui, threads);
    }, "mount");

    return view;
  }

  it.each([3, 6])("uncontrolled single with %i items", async (count) => {
    const view = await mount(<CountedAccordion count={count} defaultValues={["item-0"]} />);

    await expectRenderSnapshot(
      () => view.rerender(<CountedAccordion count={count} defaultValues={["item-0"]} />),
      "rerender",
    );

    await expectRenderSnapshot(() => fireEvent.touchstart(trigger(1), {}), "press");
    await expectRenderSnapshot(() => fireEvent.touchend(trigger(1), {}), "release");
    await expectRenderSnapshot(() => fireEvent.tap(trigger(1), {}), "open second");
    expect(trigger(0)).toHaveAttribute("accessibility-value", "접힘");
    expect(trigger(1)).toHaveAttribute("accessibility-value", "펼쳐짐");
    await expectRenderSnapshot(() => fireEvent.tap(trigger(1), {}), "close second");
    expect(trigger(1)).toHaveAttribute("accessibility-value", "접힘");
  });

  it("uncontrolled multiple", async () => {
    await mount(<CountedAccordion count={3} multiple defaultValues={["item-0"]} />);
    await expectRenderSnapshot(() => fireEvent.tap(trigger(1), {}), "open second");
    expect(trigger(0)).toHaveAttribute("accessibility-value", "펼쳐짐");
    expect(trigger(1)).toHaveAttribute("accessibility-value", "펼쳐짐");
  });

  it("controlled by a parent state", async () => {
    function Parent() {
      const [values, setValues] = React.useState<string[]>([]);
      return <CountedAccordion count={3} values={values} onValuesChange={setValues} />;
    }

    await mount(<Parent />);
    await expectRenderSnapshot(() => fireEvent.tap(trigger(1), {}), "open second");
    expect(trigger(1)).toHaveAttribute("accessibility-value", "펼쳐짐");
  });

  it("controlled values prop change", async () => {
    const view = await mount(<CountedAccordion count={3} values={[]} />);

    await expectRenderSnapshot(
      () => view.rerender(<CountedAccordion count={3} values={["item-1"]} />),
      "open second",
    );

    expect(trigger(1)).toHaveAttribute("accessibility-value", "펼쳐짐");
  });

  it("disabled root", async () => {
    const view = await mount(<CountedAccordion count={3} disabled />);
    await expectRenderSnapshot(() => fireEvent.touchstart(trigger(1), {}), "press disabled");
    await expectRenderSnapshot(() => fireEvent.tap(trigger(1), {}), "tap disabled");
    expect(trigger(1)).toHaveAttribute("accessibility-value", "접힘");
    await expectRenderSnapshot(() => view.rerender(<CountedAccordion count={3} />), "enable");
  });

  it("disabled item", async () => {
    await mount(<CountedAccordion count={3} disabledItem="item-1" />);
    await expectRenderSnapshot(() => fireEvent.touchstart(trigger(1), {}), "press disabled");
    await expectRenderSnapshot(() => fireEvent.tap(trigger(1), {}), "tap disabled");
    expect(trigger(1)).toHaveAttribute("accessibility-value", "접힘");
  });
});
