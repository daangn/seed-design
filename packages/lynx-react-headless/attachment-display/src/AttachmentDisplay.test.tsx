import "@testing-library/jest-dom";
import { useState, type ReactElement } from "@lynx-js/react";
import { act, fireEvent, render, renderHook } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";
import {
  AttachmentDisplay,
  AttachmentDisplayItemProvider,
  useAttachmentDisplay,
  useAttachmentDisplayContext,
  useAttachmentDisplayItem,
  type DisplayItemEntry,
  type UseAttachmentDisplayContext,
  type UseAttachmentDisplayProps,
} from "./index.js";

function element(selector: string) {
  const node = elementTree.root?.querySelector<HTMLElement>(selector);
  if (!node) throw new Error(`Missing ${selector}`);
  return node;
}

function entry(id: string, extra: Partial<DisplayItemEntry> = {}): DisplayItemEntry {
  return { id, thumbnailUrl: `https://fixture/${id}.png`, status: "success", ...extra };
}

function ids(entries: DisplayItemEntry[]) {
  return entries.map((current) => current.id);
}

function Item({ value }: { value: DisplayItemEntry }) {
  const item = useAttachmentDisplayItem(value);
  return (
    <AttachmentDisplayItemProvider value={item}>
      <view className={`item item-${value.id}`}>
        <AttachmentDisplay.ItemImage className={`image-${value.id}`} />
        <AttachmentDisplay.ItemBackdrop className={`progress-${value.id}`} status="uploading">
          {(current) => <text>{current.status === "uploading" ? current.progress : ""}</text>}
        </AttachmentDisplay.ItemBackdrop>
        <AttachmentDisplay.ItemRemoveButton className={`remove-${value.id}`} />
      </view>
    </AttachmentDisplayItemProvider>
  );
}

function Display(
  props: UseAttachmentDisplayProps & {
    onTrigger?: (api: UseAttachmentDisplayContext) => void;
    onApi?: (api: UseAttachmentDisplayContext) => void;
  },
) {
  const { onTrigger, onApi, ...rootProps } = props;
  return (
    <AttachmentDisplay.Root className="root" {...rootProps}>
      <AttachmentDisplay.Context>
        {(api) => {
          onApi?.(api);
          return (
            <>
              <AttachmentDisplay.Trigger
                className="trigger"
                accessibility-label="사진 추가"
                bindtap={() => onTrigger?.(api)}
              />
              {api.entries.map((current) => (
                <Item key={current.id} value={current} />
              ))}
            </>
          );
        }}
      </AttachmentDisplay.Context>
    </AttachmentDisplay.Root>
  );
}

function renderedIds() {
  return Array.from(elementTree.root?.querySelectorAll(".item") ?? []).map((node) =>
    node.className.replace(/.*item-/, ""),
  );
}

describe("AttachmentDisplay trigger", () => {
  it("calls the trigger callback once per tap and caps added entries at maxEntries", () => {
    const onTrigger = rs.fn((api: UseAttachmentDisplayContext) =>
      api.addEntries([entry("b"), entry("c"), entry("d")]),
    );
    render(<Display defaultEntries={[entry("a")]} maxEntries={3} onTrigger={onTrigger} />);

    fireEvent.tap(element(".trigger"));

    expect(onTrigger).toHaveBeenCalledOnce();
    expect(renderedIds()).toEqual(["a", "b", "c"]);
    expect(element(".trigger")).toHaveAttribute("accessibility-traits", "disabled");

    fireEvent.tap(element(".trigger"));
    expect(onTrigger).toHaveBeenCalledOnce();
  });

  it("replaces the list with the first entry when maxEntries is 1", () => {
    let api!: UseAttachmentDisplayContext;
    render(<Display defaultEntries={[entry("a")]} onApi={(current) => (api = current)} />);

    act(() => api.addEntries([entry("b"), entry("c")]));

    expect(renderedIds()).toEqual(["b"]);
  });

  it("clamps maxEntries to 1, so 0 behaves as single mode", () => {
    let api!: UseAttachmentDisplayContext;
    render(<Display maxEntries={0} onApi={(current) => (api = current)} />);

    expect(element(".trigger")).toHaveAttribute("accessibility-traits", "button");
    expect(api.maxEntries).toBe(1);

    act(() => api.addEntries([entry("a"), entry("b")]));
    act(() => api.addEntries([entry("c")]));

    expect(renderedIds()).toEqual(["c"]);
  });

  it("blocks the trigger when disabled or readOnly", () => {
    const onTrigger = rs.fn();
    const { rerender } = render(<Display maxEntries={5} disabled onTrigger={onTrigger} />);
    fireEvent.tap(element(".trigger"));
    rerender(<Display maxEntries={5} readOnly onTrigger={onTrigger} />);
    fireEvent.tap(element(".trigger"));

    expect(onTrigger).not.toHaveBeenCalled();
  });
});

describe("AttachmentDisplay actions", () => {
  function setup(props: UseAttachmentDisplayProps) {
    const onEntriesChange = rs.fn();
    const hook = renderHook(
      (current: UseAttachmentDisplayProps) => useAttachmentDisplay({ onEntriesChange, ...current }),
      { initialProps: props },
    );
    return { onEntriesChange, hook };
  }

  it("does not report a change when nothing changes", () => {
    const { onEntriesChange, hook } = setup({
      defaultEntries: [entry("a"), entry("b")],
      maxEntries: 2,
    });

    act(() => hook.result.current.addEntries([entry("c")]));
    act(() => hook.result.current.addEntries([]));
    act(() => hook.result.current.reorderEntry(1, 1));
    act(() => hook.result.current.reorderEntry(0, 2));

    expect(onEntriesChange).not.toHaveBeenCalled();
    expect(ids(hook.result.current.entries)).toEqual(["a", "b"]);
  });

  it("lets disabled remove, clear and update status but not add or reorder", () => {
    const { hook } = setup({
      defaultEntries: [entry("a"), entry("b"), entry("c")],
      maxEntries: 5,
      disabled: true,
    });

    act(() => hook.result.current.addEntries([entry("d")]));
    act(() => hook.result.current.reorderEntry(0, 2));
    expect(ids(hook.result.current.entries)).toEqual(["a", "b", "c"]);

    act(() => hook.result.current.updateEntryStatus("a", { status: "error" }));
    act(() => hook.result.current.removeEntry("b"));
    expect(hook.result.current.entries.map((e) => [e.id, e.status])).toEqual([
      ["a", "error"],
      ["c", "success"],
    ]);

    act(() => hook.result.current.clearEntries());
    expect(hook.result.current.entries).toEqual([]);
  });

  it("lets readOnly only update status", () => {
    const { hook } = setup({
      defaultEntries: [entry("a"), entry("b")],
      maxEntries: 5,
      readOnly: true,
    });

    act(() => hook.result.current.addEntries([entry("c")]));
    act(() => hook.result.current.removeEntry("a"));
    act(() => hook.result.current.clearEntries());
    act(() => hook.result.current.reorderEntry(0, 1));
    act(() => hook.result.current.updateEntryStatus("b", { status: "uploading", progress: 30 }));

    expect(hook.result.current.entries.map((e) => [e.id, e.status])).toEqual([
      ["a", "success"],
      ["b", "uploading"],
    ]);
  });

  it("replaces status details while keeping remote metadata", () => {
    const { hook } = setup({
      defaultEntries: [
        entry("a", {
          name: "a.png",
          type: "image/png",
          size: 12,
          status: "uploading",
          progress: 80,
        }),
      ],
    });

    act(() => hook.result.current.updateEntryStatus("a", { status: "success" }));

    expect(hook.result.current.entries[0]).toEqual({
      id: "a",
      thumbnailUrl: "https://fixture/a.png",
      name: "a.png",
      type: "image/png",
      size: 12,
      status: "success",
    });
  });

  it("applies consecutive async helper calls to the latest list", () => {
    const { hook } = setup({ maxEntries: 5 });
    const { addEntries, updateEntryStatus } = hook.result.current;

    act(() => {
      addEntries([entry("a", { status: "uploading", progress: 0 })]);
      addEntries([entry("b")]);
      updateEntryStatus("a", { status: "uploading", progress: 50 });
    });

    expect(hook.result.current.entries.map((e) => [e.id, e.status])).toEqual([
      ["a", "uploading"],
      ["b", "success"],
    ]);
  });
});

describe("AttachmentDisplay controlled entries", () => {
  it("renders the parent value and follows external resets", () => {
    let setParent!: (entries: DisplayItemEntry[]) => void;
    const onEntriesChange = rs.fn();
    function Parent() {
      const [entries, setEntries] = useState<DisplayItemEntry[]>([entry("a")]);
      setParent = setEntries;
      return (
        <Display
          entries={entries}
          maxEntries={5}
          onEntriesChange={(next) => {
            onEntriesChange(ids(next));
            setEntries(next);
          }}
          onTrigger={(api) => api.addEntries([entry("b")])}
        />
      );
    }
    render(<Parent />);

    fireEvent.tap(element(".trigger"));
    expect(renderedIds()).toEqual(["a", "b"]);

    act(() => setParent([entry("x")]));
    expect(renderedIds()).toEqual(["x"]);

    fireEvent.tap(element(".remove-x"));
    expect(onEntriesChange.mock.calls).toEqual([[["a", "b"]], [[]]]);
    expect(renderedIds()).toEqual([]);
  });

  it("keeps the parent value when the parent ignores a change", () => {
    const onEntriesChange = rs.fn();
    render(
      <Display
        entries={[entry("a")]}
        maxEntries={5}
        onEntriesChange={onEntriesChange}
        onTrigger={(api) => api.addEntries([entry("b")])}
      />,
    );

    fireEvent.tap(element(".trigger"));

    expect(onEntriesChange).toHaveBeenCalledOnce();
    expect(renderedIds()).toEqual(["a"]);
  });
});

describe("AttachmentDisplay item parts", () => {
  it("removes after the consumer tap handler and blocks removal in readOnly", () => {
    const calls: string[] = [];
    function RemoveItem({ value }: { value: DisplayItemEntry }) {
      const item = useAttachmentDisplayItem(value);
      const { entries } = useAttachmentDisplayContext();
      return (
        <AttachmentDisplayItemProvider value={item}>
          <AttachmentDisplay.ItemRemoveButton
            className={`remove-${value.id}`}
            bindtap={() => calls.push(`tap:${ids(entries).join(",")}`)}
          />
        </AttachmentDisplayItemProvider>
      );
    }
    function Root({ readOnly }: { readOnly?: boolean }) {
      return (
        <AttachmentDisplay.Root
          defaultEntries={[entry("a"), entry("b")]}
          maxEntries={5}
          readOnly={readOnly}
          onEntriesChange={(next) => calls.push(`change:${ids(next).join(",")}`)}
        >
          <AttachmentDisplay.Context>
            {({ entries }) =>
              entries.map((current) => <RemoveItem key={current.id} value={current} />)
            }
          </AttachmentDisplay.Context>
        </AttachmentDisplay.Root>
      );
    }
    const { unmount } = render(<Root readOnly />);
    fireEvent.tap(element(".remove-a"));
    expect(calls).toEqual([]);
    expect(element(".remove-a")).toHaveAttribute("accessibility-traits", "disabled");
    unmount();

    render(<Root />);
    fireEvent.tap(element(".remove-a"));
    expect(calls).toEqual(["tap:a,b", "change:b"]);
  });

  it("renders the thumbnail with the entry name and status-matched backdrop only", () => {
    render(
      <Display
        defaultEntries={[
          entry("a", { name: "photo.png", status: "uploading", progress: 40 }),
          { id: "b", status: "pending" },
        ]}
        maxEntries={5}
      />,
    );

    expect(element(".image-a")).toHaveAttribute("src", "https://fixture/a.png");
    expect(element(".image-a")).toHaveAttribute("accessibility-label", "photo.png");
    expect(element(".progress-a")).toHaveTextContent("40");
    expect(elementTree.root?.querySelector(".image-b")).toBeNull();
    expect(elementTree.root?.querySelector(".progress-b")).toBeNull();
  });
});

describe("AttachmentDisplay context", () => {
  it("returns null outside the Root only when strict is false", () => {
    const loose = renderHook(() => useAttachmentDisplayContext({ strict: false }));
    expect(loose.result.current).toBeNull();
    expect(() => renderHook(() => useAttachmentDisplayContext())).toThrow();
  });
});

// 렌더·commit 수를 스냅숏으로 남긴다. 기기처럼 두 thread로 렌더하고 mount는 hydration까지 잰다.
describe("AttachmentDisplay render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  function entries(count: number) {
    return Array.from({ length: count }, (_, index) => entry(`e${index}`));
  }

  async function mount(ui: ReactElement) {
    let view!: ReturnType<typeof render>;
    await expectRenderSnapshot(() => {
      view = render(ui, threads);
    }, "mount");
    return view;
  }

  it.each([3, 6])("uncontrolled with %i entries", async (count) => {
    let api!: UseAttachmentDisplayContext;
    const onApi = (current: UseAttachmentDisplayContext) => (api = current);
    const onTrigger = (current: UseAttachmentDisplayContext) => current.addEntries([entry("new")]);
    const ui = () => (
      <Display
        defaultEntries={entries(count)}
        maxEntries={10}
        onApi={onApi}
        onTrigger={onTrigger}
      />
    );
    const view = await mount(ui());
    await expectRenderSnapshot(() => view.rerender(ui()), "rerender");
    await expectRenderSnapshot(() => fireEvent.tap(element(".trigger"), {}), "add");
    expect(renderedIds()).toHaveLength(count + 1);
    await expectRenderSnapshot(
      () => act(() => api.updateEntryStatus("e0", { status: "uploading", progress: 40 })),
      "update status",
    );
    expect(element(".progress-e0")).toHaveTextContent("40");
    await expectRenderSnapshot(() => act(() => api.reorderEntry(0, 1)), "reorder");
    expect(renderedIds().slice(0, 2)).toEqual(["e1", "e0"]);
    await expectRenderSnapshot(() => fireEvent.tap(element(".remove-e1"), {}), "remove");
    expect(renderedIds()).toHaveLength(count);
    await expectRenderSnapshot(() => act(() => api.clearEntries()), "clear");
    expect(renderedIds()).toEqual([]);
  });

  it("controlled by a parent state", async () => {
    function Parent() {
      const [current, setCurrent] = useState(entries(3));
      return (
        <Display
          entries={current}
          maxEntries={10}
          onEntriesChange={setCurrent}
          onTrigger={(api) => api.addEntries([entry("new")])}
        />
      );
    }
    await mount(<Parent />);
    await expectRenderSnapshot(() => fireEvent.tap(element(".trigger"), {}), "add");
    expect(renderedIds()).toEqual(["e0", "e1", "e2", "new"]);
    await expectRenderSnapshot(() => fireEvent.tap(element(".remove-e1"), {}), "remove");
    expect(renderedIds()).toEqual(["e0", "e2", "new"]);
  });

  it("controlled entries prop change", async () => {
    const view = await mount(<Display entries={entries(3)} maxEntries={10} />);
    await expectRenderSnapshot(
      () => view.rerender(<Display entries={[...entries(3), entry("new")]} maxEntries={10} />),
      "add",
    );
    expect(renderedIds()).toEqual(["e0", "e1", "e2", "new"]);
  });

  it("full", async () => {
    const onTrigger = rs.fn();
    await mount(<Display defaultEntries={entries(3)} maxEntries={3} onTrigger={onTrigger} />);
    await expectRenderSnapshot(() => fireEvent.tap(element(".trigger"), {}), "tap full trigger");
    expect(onTrigger).not.toHaveBeenCalled();
  });

  // disabled는 제거를 허용하고 readOnly는 막는다.
  it.each([
    ["disabled", { disabled: true }, 2],
    ["readOnly", { readOnly: true }, 3],
  ])("%s", async (_, state, remaining) => {
    const onTrigger = rs.fn();
    await mount(
      <Display defaultEntries={entries(3)} maxEntries={10} onTrigger={onTrigger} {...state} />,
    );
    await expectRenderSnapshot(() => fireEvent.tap(element(".trigger"), {}), "tap trigger");
    expect(onTrigger).not.toHaveBeenCalled();
    await expectRenderSnapshot(() => fireEvent.tap(element(".remove-e1"), {}), "tap remove");
    expect(renderedIds()).toHaveLength(remaining);
  });
});
