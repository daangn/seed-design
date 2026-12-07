import "@testing-library/jest-dom";
import type { ReactElement } from "@lynx-js/react";
import { fireEvent, render } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";
import { Image } from "./index";

function image() {
  const node = elementTree.root?.querySelector("image");
  if (!node) throw new Error("Missing image");
  return node;
}
function load(node: Element, name = "load") {
  fireEvent(node, new Event(`bindEvent:${name}`));
}
function Example({
  src = "a",
  visible = true,
  onStatus = () => {},
  onLoad = () => {},
}: {
  src?: string;
  visible?: boolean;
  onStatus?: (status: string) => void;
  onLoad?: () => void;
}) {
  return (
    <Image.Root onLoadingStatusChange={onStatus}>
      {visible ? <Image.Content src={src} alt="Photo" bindload={onLoad} /> : null}
      <Image.Fallback className="fallback">
        <text>Loading</text>
      </Image.Fallback>
    </Image.Root>
  );
}
describe("Image", () => {
  it("keeps the image mounted, merges events and removes fallback after loading", () => {
    const onStatus = rs.fn();
    const onLoad = rs.fn();
    render(<Example onStatus={onStatus} onLoad={onLoad} />);
    expect(elementTree.root?.querySelector(".fallback")).not.toBeNull();
    expect(image()).toHaveAttribute("accessibility-label", "Photo");
    load(image());
    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(onStatus.mock.calls).toEqual([["loading"], ["loaded"]]);
    expect(elementTree.root?.querySelector(".fallback")).toBeNull();
  });
  it("notifies each status change after the matching consumer event", () => {
    const calls: string[] = [];
    render(
      <Example onStatus={(status) => calls.push(status)} onLoad={() => calls.push("bindload")} />,
    );
    load(image());
    load(image());
    load(image(), "error");
    load(image(), "error");
    expect(calls).toEqual(["loading", "bindload", "loaded", "bindload", "error"]);
    expect(elementTree.root?.querySelector(".fallback")).not.toBeNull();
  });
  it("recreates native requests on src changes and ignores old events", () => {
    const onStatus = rs.fn();
    const { rerender } = render(<Example onStatus={onStatus} />);
    const first = image();
    load(first);
    rerender(<Example src="b" onStatus={onStatus} />);
    expect(image()).not.toBe(first);
    expect(onStatus).toHaveBeenLastCalledWith("loading");
    load(first);
    expect(elementTree.root?.querySelector(".fallback")).not.toBeNull();
    load(image(), "error");
    expect(onStatus).toHaveBeenLastCalledWith("error");
    rerender(<Example src="a" onStatus={onStatus} />);
    load(image());
    expect(elementTree.root?.querySelector(".fallback")).toBeNull();
  });
  it("restores fallback on content removal and handles an empty source", () => {
    const { rerender } = render(<Example />);
    load(image());
    rerender(<Example visible={false} />);
    expect(elementTree.root?.querySelector(".fallback")).not.toBeNull();
    rerender(<Example src="" />);
    load(image());
    expect(elementTree.root?.querySelector(".fallback")).not.toBeNull();
  });
});

describe("Image render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };
  const fallback = () => elementTree.root?.querySelector(".fallback") ?? null;

  async function mount(ui: ReactElement) {
    let view!: ReturnType<typeof render>;
    await expectRenderSnapshot(() => {
      view = render(ui, threads);
    }, "mount");
    return view;
  }

  it("loads", async () => {
    const view = await mount(<Example />);
    await expectRenderSnapshot(() => view.rerender(<Example />), "rerender");
    await expectRenderSnapshot(() => load(image()), "load");
    expect(fallback()).toBeNull();
    await expectRenderSnapshot(() => load(image()), "same load");
    await expectRenderSnapshot(() => view.rerender(<Example visible={false} />), "remove content");
    expect(fallback()).not.toBeNull();
  });

  it("fails", async () => {
    await mount(<Example />);
    await expectRenderSnapshot(() => load(image(), "error"), "error");
    await expectRenderSnapshot(() => load(image(), "error"), "same error");
    expect(fallback()).not.toBeNull();
  });

  it("changes src", async () => {
    const view = await mount(<Example />);
    await expectRenderSnapshot(() => load(image()), "load");
    const first = image();
    await expectRenderSnapshot(() => view.rerender(<Example src="b" />), "change src");
    expect(fallback()).not.toBeNull();
    await expectRenderSnapshot(() => load(first), "stale load");
    expect(fallback()).not.toBeNull();
    await expectRenderSnapshot(() => load(image()), "load new src");
    expect(fallback()).toBeNull();
  });
});
