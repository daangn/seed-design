import "@testing-library/jest-dom";
import { act, fireEvent, render } from "@lynx-js/react/testing-library";
import * as React from "@lynx-js/react";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { afterEach, describe, expect, it, rs } from "@rstest/core";

import { useAccordionContext } from "@seed-design/lynx-react-accordion";

import { Accordion } from "./index";

function getRenderedRoot() {
  const root = elementTree.root;

  if (!root) {
    throw new Error("Expected Lynx render root to exist.");
  }

  return root;
}

function TestAccordion(props: React.ComponentProps<typeof Accordion.Root> = {}) {
  return (
    <Accordion.Root {...props}>
      <Accordion.Item value="first">
        <Accordion.Header>
          <Accordion.Trigger className="first-trigger">
            <Accordion.Body>
              <Accordion.Title>첫 번째</Accordion.Title>
            </Accordion.Body>
          </Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Content className="first-content">
          <text>첫 번째 내용</text>
        </Accordion.Content>
      </Accordion.Item>
      <Accordion.Item value="second">
        <Accordion.Header>
          <Accordion.Trigger className="second-trigger">
            <Accordion.Body>
              <Accordion.Title>두 번째</Accordion.Title>
            </Accordion.Body>
          </Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Content>
          <text>두 번째 내용</text>
        </Accordion.Content>
      </Accordion.Item>
    </Accordion.Root>
  );
}

describe("Accordion", () => {
  afterEach(() => {
    rs.restoreAllMocks();
  });

  it("derives the trigger name and hides only trigger text slots", () => {
    render(
      <Accordion.Root defaultValues={["first"]}>
        <Accordion.Item value="first">
          <Accordion.Trigger className="first-trigger">
            <Accordion.Title>알림</Accordion.Title>
            <Accordion.Description>설정</Accordion.Description>
          </Accordion.Trigger>
          <Accordion.Content>
            <Accordion.Title className="content-title">내용 제목</Accordion.Title>
            <Accordion.Description className="content-description">내용 설명</Accordion.Description>
          </Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>,
    );

    const root = getRenderedRoot();
    const trigger = root.querySelector(".first-trigger");
    expect(trigger).toHaveAttribute("accessibility-element", "true");
    expect(trigger).toHaveAttribute("accessibility-label", "알림 설정");
    expect(trigger).toHaveAttribute("flatten", "false");

    for (const slot of [".seed-accordion__title", ".seed-accordion__description"]) {
      expect(trigger?.querySelector(slot)).toHaveAttribute("accessibility-element", "false");
      expect(trigger?.querySelector(slot)).toHaveAttribute("accessibility-elements-hidden", "true");
    }

    expect(root.querySelector(".content-title")).not.toHaveAttribute(
      "accessibility-elements-hidden",
    );

    expect(root.querySelector(".content-description")).not.toHaveAttribute(
      "accessibility-elements-hidden",
    );
  });

  it("preserves explicit trigger names, flattening, and text slot visibility", () => {
    const { rerender } = render(
      <Accordion.Root>
        <Accordion.Item value="first">
          <Accordion.Trigger className="first-trigger" accessibility-label="사용자 이름" flatten>
            <Accordion.Title accessibility-element accessibility-elements-hidden={false}>
              알림
            </Accordion.Title>
            <Accordion.Description accessibility-element accessibility-elements-hidden={false}>
              설정
            </Accordion.Description>
          </Accordion.Trigger>
        </Accordion.Item>
      </Accordion.Root>,
    );

    const trigger = getRenderedRoot().querySelector(".first-trigger");
    expect(trigger).toHaveAttribute("accessibility-label", "사용자 이름");
    expect(trigger).toHaveAttribute("flatten", "true");

    for (const slot of [".seed-accordion__title", ".seed-accordion__description"]) {
      expect(trigger?.querySelector(slot)).toHaveAttribute("accessibility-element", "true");

      expect(trigger?.querySelector(slot)).toHaveAttribute(
        "accessibility-elements-hidden",
        "false",
      );
    }

    rerender(
      <Accordion.Root>
        <Accordion.Item value="first">
          <Accordion.Trigger className="first-trigger" accessibility-element={false}>
            <Accordion.Title>알림</Accordion.Title>
          </Accordion.Trigger>
        </Accordion.Item>
      </Accordion.Root>,
    );

    const nonElementTrigger = getRenderedRoot().querySelector(".first-trigger");
    expect(nonElementTrigger).toHaveAttribute("accessibility-label", "알림");

    expect(nonElementTrigger?.querySelector(".seed-accordion__title")).not.toHaveAttribute(
      "accessibility-elements-hidden",
    );
  });

  it("warns only for an unnamed standalone trigger accessibility element", () => {
    const warn = rs.spyOn(console, "warn").mockImplementation(() => {});

    const { rerender } = render(
      <Accordion.Root>
        <Accordion.Item value="first">
          <Accordion.Trigger />
        </Accordion.Item>
      </Accordion.Root>,
    );

    expect(warn).toHaveBeenCalledWith(expect.stringContaining("accessibility-label"));
    warn.mockClear();

    rerender(
      <Accordion.Root>
        <Accordion.Item value="first">
          <Accordion.Trigger className="first-trigger">
            <text>알림</text>
          </Accordion.Trigger>
        </Accordion.Item>
      </Accordion.Root>,
    );

    expect(getRenderedRoot().querySelector(".first-trigger")).not.toHaveAttribute(
      "accessibility-label",
    );

    expect(warn).toHaveBeenCalledWith(expect.stringContaining("accessibility-label"));
    warn.mockClear();

    rerender(
      <Accordion.Root>
        <Accordion.Item value="first">
          <Accordion.Trigger accessibility-element={false} />
        </Accordion.Item>
      </Accordion.Root>,
    );

    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining("accessibility-label"));

    rerender(
      <Accordion.Root>
        <Accordion.Item value="first">
          <Accordion.Trigger accessibility-label="외부 이름">
            <Accordion.Trigger />
          </Accordion.Trigger>
        </Accordion.Item>
      </Accordion.Root>,
    );

    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining("accessibility-label"));
  });

  it("renders the SEED pressed overlay hidden from accessibility", () => {
    render(<TestAccordion />);

    const trigger = getRenderedRoot().querySelector<HTMLElement>(".first-trigger");
    const pressedOverlay = trigger?.querySelector<HTMLElement>(".seed-accordion__pressedOverlay");
    expect(pressedOverlay).not.toBeNull();
    expect(pressedOverlay).toHaveAttribute("accessibility-elements-hidden", "true");
  });

  it("wires a styled trigger tap to accessibility and measured content height", () => {
    render(<TestAccordion />);

    const root = getRenderedRoot();
    const trigger = root.querySelector<HTMLElement>(".first-trigger");
    const content = root.querySelector<HTMLElement>(".first-content");
    const contentInner = content?.querySelector<HTMLElement>(".seed-accordion__contentInner");

    expect(trigger).toHaveAttribute("accessibility-value", "접힘");
    expect(content).toHaveStyle({ height: "0px" });

    act(() => {
      fireEvent.layoutchange(contentInner as HTMLElement, { height: 84 });
    });

    fireEvent.tap(trigger as HTMLElement);
    expect(trigger).toHaveAttribute("accessibility-value", "펼쳐짐");
    expect(content).toHaveStyle({ height: "84px" });
    fireEvent.tap(trigger as HTMLElement);
    expect(trigger).toHaveAttribute("accessibility-value", "접힘");
    expect(content).toHaveStyle({ height: "0px" });
  });

  it("keeps open and disabled accessibility state over user native values", () => {
    render(
      <Accordion.Root defaultValues={["first"]}>
        <Accordion.Item value="first" disabled>
          <Accordion.Trigger
            className="first-trigger"
            accessibility-label="첫 번째"
            accessibility-role-description="섹션"
            {...{ "accessibility-value": "사용자 값", "accessibility-traits": "button" }}
          >
            <Accordion.Title>첫 번째</Accordion.Title>
          </Accordion.Trigger>
        </Accordion.Item>
      </Accordion.Root>,
    );

    const trigger = getRenderedRoot().querySelector<HTMLElement>(".first-trigger");
    expect(trigger).toHaveAttribute("accessibility-value", "펼쳐짐");
    expect(trigger).toHaveAttribute("accessibility-traits", "disabled");
    expect(trigger).toHaveAttribute("accessibility-role-description", "섹션");
  });

  it("renders a divider only between items", () => {
    render(<TestAccordion />);

    const items = getRenderedRoot().querySelectorAll(".seed-accordion__item");
    expect(items).toHaveLength(2);

    expect(items[0].querySelector(".seed-accordion__divider")).toHaveAttribute(
      "accessibility-elements-hidden",
      "true",
    );

    expect(items[1].querySelector(".seed-accordion__divider")).toBeNull();
  });

  it("keeps the headless root context current after an uncontrolled tap", () => {
    function OpenValues() {
      const { values } = useAccordionContext();
      return <text className="open-values">{values.join(",")}</text>;
    }

    render(
      <Accordion.Root>
        <Accordion.Item value="first">
          <Accordion.Trigger className="first-trigger">
            <Accordion.Title>첫 번째</Accordion.Title>
          </Accordion.Trigger>
          <OpenValues />
        </Accordion.Item>
      </Accordion.Root>,
    );

    const root = getRenderedRoot();
    fireEvent.tap(root.querySelector(".first-trigger") as HTMLElement);
    expect(root.querySelector(".open-values")).toHaveTextContent("first");
  });

  it("tags the root with the drawn Rootage variant axes", () => {
    render(<TestAccordion />);

    expect(getRenderedRoot().querySelector(".seed-accordion__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:Accordion;variant=inline;size=medium",
    );
  });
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
              <Accordion.Trigger className={`trigger-${value}`}>
                <Accordion.Body>
                  <Accordion.Title>{value}</Accordion.Title>
                </Accordion.Body>
                <Accordion.SuffixIcon />
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content>
              <text>{value}</text>
            </Accordion.Content>
          </Accordion.Item>
        ))}
      </Accordion.Root>
    );
  }

  function trigger(index: number) {
    const node = getRenderedRoot().querySelector<HTMLElement>(`.trigger-item-${index}`);
    if (!node) throw new Error(`Missing trigger ${index}`);
    return node;
  }

  async function mount(ui: React.ReactElement) {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = render(ui, threads);
    }, "mount");

    return view;
  }

  it.each([3, 6])("uncontrolled single with %i items", async (count) => {
    const view = await mount(<CountedAccordion count={count} />);

    await expectRenderSnapshot(() => view.rerender(<CountedAccordion count={count} />), "rerender");
    await expectRenderSnapshot(() => fireEvent.tap(trigger(0), {}), "open first");
    await expectRenderSnapshot(() => fireEvent.tap(trigger(1), {}), "switch to second");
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
    await expectRenderSnapshot(() => fireEvent.tap(trigger(0), {}), "close first");
    expect(trigger(0)).toHaveAttribute("accessibility-value", "접힘");
    expect(trigger(1)).toHaveAttribute("accessibility-value", "펼쳐짐");
  });

  it("controlled by a parent state", async () => {
    function Parent() {
      const [values, setValues] = React.useState<string[]>(["item-0"]);
      return <CountedAccordion count={3} values={values} onValuesChange={setValues} />;
    }

    await mount(<Parent />);
    await expectRenderSnapshot(() => fireEvent.tap(trigger(1), {}), "switch to second");
    expect(trigger(0)).toHaveAttribute("accessibility-value", "접힘");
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

  it("disabled item", async () => {
    await mount(<CountedAccordion count={3} disabledItem="item-1" />);
    await expectRenderSnapshot(() => fireEvent.tap(trigger(1), {}), "tap disabled");
    expect(trigger(1)).toHaveAttribute("accessibility-value", "접힘");
  });
});
