import "@testing-library/jest-dom";
import { memo, type ReactElement } from "@lynx-js/react";
import { act, fireEvent, render } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";
import {
  FileUpload,
  FileUploadItemProvider,
  useFileUploadContext,
  useFileUploadItem,
  type FileEntry,
  type FileUploadDependencies,
  type NativeFile,
  type UseFileUploadContext,
  type UseFileUploadProps,
} from "./index.js";

function element(selector: string) {
  const node = elementTree.root?.querySelector<HTMLElement>(selector);
  if (!node) throw new Error(`Missing ${selector}`);
  return node;
}

function file(name: string, type = "text/plain", size = 10, previewUrl?: string): NativeFile {
  return { uri: `fixture://${name}`, name, type, size, ...(previewUrl ? { previewUrl } : {}) };
}

function entry(id: string, nativeFile: NativeFile): FileEntry {
  return { id, file: nativeFile, status: "success" };
}

async function flush() {
  await act(async () => {
    const { promise, resolve } = Promise.withResolvers<void>();
    setTimeout(resolve, 0);
    await promise;
  });
}

// `dependencies` is unused but taken as a prop so Root state changes re-render items in the list's commit.
const Item = memo(function Item({
  fileEntry,
}: {
  fileEntry: FileEntry;
  dependencies: FileUploadDependencies;
}) {
  const item = useFileUploadItem(fileEntry);

  return (
    <FileUploadItemProvider value={item}>
      <view className={`item item-${fileEntry.id}`}>
        <FileUpload.ItemImage className="image" />
        <FileUpload.ItemName className="name" />
        <FileUpload.ItemSize className="size" />
        <FileUpload.ItemBackdrop className="backdrop" status="error">
          {(current) => <text>{current.status}</text>}
        </FileUpload.ItemBackdrop>
        <FileUpload.ItemRemoveButton className={`remove-${fileEntry.id}`} />
      </view>
    </FileUploadItemProvider>
  );
});

function Upload(props: UseFileUploadProps & { onApi?: (api: UseFileUploadContext) => void }) {
  const { onApi, ...rootProps } = props;

  return (
    <FileUpload.Root className="root" {...rootProps}>
      <FileUpload.Trigger className="trigger" accessibility-label="파일 선택" />
      <FileUpload.Context>
        {(api) => {
          onApi?.(api);

          return api.acceptedFileEntries.map((current) => (
            <Item key={current.id} fileEntry={current} dependencies={api.dependencies} />
          ));
        }}
      </FileUpload.Context>
    </FileUpload.Root>
  );
}

function names() {
  return Array.from(elementTree.root?.querySelectorAll(".name") ?? []).map((n) => n.textContent);
}

describe("FileUpload picker", () => {
  it("adds validated files from an async picker and reports rejections", async () => {
    const onFileAccept = rs.fn();
    const onFileReject = rs.fn();

    render(
      <Upload
        maxFiles={3}
        accept={[".txt", "image/*"]}
        maxFileSize={100}
        minFileSize={2}
        validate={(f) => (f.name.startsWith("bad") ? ["CUSTOM"] : null)}
        defaultAcceptedFileEntries={[entry("kept", file("kept.txt"))]}
        onSelectFiles={() =>
          Promise.resolve([
            file("a.txt"),
            file("photo.png", "image/png"),
            file("doc.pdf", "application/pdf"),
            file("large.txt", "text/plain", 101),
            file("tiny.txt", "text/plain", 1),
            file("bad.txt"),
            file("overflow.txt"),
          ])
        }
        onFileAccept={onFileAccept}
        onFileReject={onFileReject}
      />,
    );

    fireEvent.tap(element(".trigger"));
    expect(names()).toEqual(["kept.txt"]);
    await flush();

    expect(names()).toEqual(["kept.txt", "a.txt", "photo.png"]);

    expect(onFileAccept.mock.calls[0][0].map((e: FileEntry) => [e.file.name, e.status])).toEqual([
      ["a.txt", "pending"],
      ["photo.png", "pending"],
    ]);

    expect(
      onFileReject.mock.calls[0][0].map((r: { file: NativeFile; errors: string[] }) => [
        r.file.name,
        r.errors,
      ]),
    ).toEqual([
      ["doc.pdf", ["TOO_MANY_FILES", "INVALID_TYPE"]],
      ["large.txt", ["TOO_MANY_FILES", "FILE_TOO_LARGE"]],
      ["tiny.txt", ["TOO_MANY_FILES", "FILE_TOO_SMALL"]],
      ["bad.txt", ["TOO_MANY_FILES", "CUSTOM"]],
      ["overflow.txt", ["TOO_MANY_FILES"]],
    ]);

    expect(element(".trigger")).toHaveAttribute("accessibility-traits", "disabled");
    expect(element(".root")).toHaveAttribute("data-disabled", "true");
  });

  it("keeps entries when the picker throws, rejects, or is cancelled", async () => {
    const onSelectError = rs.fn();

    const results: Array<() => NativeFile[] | Promise<NativeFile[]>> = [
      () => {
        throw new Error("sync");
      },
      () => Promise.reject(new Error("async")),
      () => [],
    ];

    render(
      <Upload
        maxFiles={3}
        defaultAcceptedFileEntries={[entry("kept", file("kept.txt"))]}
        onSelectFiles={() => results.shift()?.() ?? []}
        onSelectError={onSelectError}
      />,
    );

    for (let i = 0; i < 3; i += 1) {
      fireEvent.tap(element(".trigger"));
      await flush();
    }

    expect(onSelectError.mock.calls.map(([error]) => (error as Error).message)).toEqual([
      "sync",
      "async",
    ]);

    expect(names()).toEqual(["kept.txt"]);
  });

  it("ignores a stale request and results that arrive after unmount", async () => {
    const pending: Array<PromiseWithResolvers<NativeFile[]>> = [];
    const onSelectError = rs.fn();

    const { unmount } = render(
      <Upload
        maxFiles={3}
        onSelectFiles={() => {
          const request = Promise.withResolvers<NativeFile[]>();
          pending.push(request);
          return request.promise;
        }}
        onSelectError={onSelectError}
      />,
    );

    fireEvent.tap(element(".trigger"));
    fireEvent.tap(element(".trigger"));
    pending[0].resolve([file("stale.txt")]);
    pending[1].resolve([file("latest.txt")]);
    await flush();
    expect(names()).toEqual(["latest.txt"]);

    fireEvent.tap(element(".trigger"));
    unmount();
    pending[2].reject(new Error("late"));
    await flush();
    expect(onSelectError).not.toHaveBeenCalled();
  });

  it("clamps maxFiles to 1 and replaces the entry in single mode", () => {
    let api: UseFileUploadContext | undefined;
    const onFileReject = rs.fn();

    render(
      <Upload
        maxFiles={0}
        onFileReject={onFileReject}
        onApi={(value) => {
          api = value;
        }}
      />,
    );

    expect(api?.maxFiles).toBe(1);
    expect(api?.multiple).toBe(false);
    act(() => api?.setFileEntries([file("a.txt"), file("b.txt")]));
    expect(names()).toEqual(["a.txt"]);
    expect(onFileReject.mock.calls[0][0][0].errors).toEqual(["TOO_MANY_FILES"]);

    act(() => api?.setFileEntries([file("c.txt")]));
    expect(names()).toEqual(["c.txt"]);
    expect(onFileReject).toHaveBeenCalledTimes(1);
  });
});

describe("FileUpload tap order", () => {
  it("runs the consumer bindtap before opening the picker and before removing", () => {
    const calls: string[] = [];

    function RemoveButton({ fileEntry }: { fileEntry: FileEntry }) {
      const item = useFileUploadItem(fileEntry);

      return (
        <FileUploadItemProvider value={item}>
          <FileUpload.ItemRemoveButton
            className={`remove-${fileEntry.id}`}
            bindtap={() => calls.push(`remove-tap:${fileEntry.id}`)}
          />
        </FileUploadItemProvider>
      );
    }

    render(
      <FileUpload.Root
        maxFiles={3}
        defaultAcceptedFileEntries={[entry("a", file("a.txt"))]}
        onSelectFiles={() => {
          calls.push("pick");
          return [];
        }}
        onAcceptedFileEntriesChange={(entries) =>
          calls.push(`entries:${entries.map((current) => current.id).join(",")}`)
        }
      >
        <FileUpload.Trigger className="trigger" bindtap={() => calls.push("trigger-tap")} />
        <FileUpload.Context>
          {(api) =>
            api.acceptedFileEntries.map((current) => (
              <RemoveButton key={current.id} fileEntry={current} />
            ))
          }
        </FileUpload.Context>
      </FileUpload.Root>,
    );

    fireEvent.tap(element(".trigger"));
    fireEvent.tap(element(".remove-a"));

    expect(calls).toEqual(["trigger-tap", "pick", "remove-tap:a", "entries:"]);
  });
});

describe("FileUpload guards", () => {
  const entries = () => [
    entry("a", file("a.txt")),
    entry("b", file("b.txt")),
    entry("c", file("c.txt")),
  ];

  it("updates status regardless of disabled and readOnly", () => {
    let api: UseFileUploadContext | undefined;

    render(
      <Upload
        disabled
        readOnly
        maxFiles={3}
        defaultAcceptedFileEntries={entries()}
        onApi={(value) => {
          api = value;
        }}
      />,
    );

    act(() => api?.updateFileEntryStatus("b", { status: "error" }));
    expect(element(".item-b .backdrop")).toHaveTextContent("error");
  });

  it("blocks remove and clear only when readOnly", () => {
    let api: UseFileUploadContext | undefined;

    const { rerender } = render(
      <Upload
        readOnly
        maxFiles={3}
        defaultAcceptedFileEntries={entries()}
        onApi={(value) => {
          api = value;
        }}
      />,
    );

    expect(element(".remove-a")).toHaveAttribute("accessibility-traits", "disabled");
    fireEvent.tap(element(".remove-a"));
    act(() => api?.clearFileEntries());
    expect(names()).toEqual(["a.txt", "b.txt", "c.txt"]);

    rerender(
      <Upload
        disabled
        maxFiles={3}
        defaultAcceptedFileEntries={entries()}
        onApi={(value) => {
          api = value;
        }}
      />,
    );

    fireEvent.tap(element(".remove-a"));
    expect(names()).toEqual(["b.txt", "c.txt"]);
    act(() => api?.clearFileEntries());
    expect(names()).toEqual([]);
  });

  it("reorders only valid, distinct indices while editable", () => {
    let api: UseFileUploadContext | undefined;
    const onChange = rs.fn();

    const props = {
      maxFiles: 3,
      defaultAcceptedFileEntries: entries(),
      onAcceptedFileEntriesChange: onChange,
      onApi: (value: UseFileUploadContext) => {
        api = value;
      },
    };

    const { rerender } = render(<Upload {...props} disabled />);
    act(() => api?.reorderFileEntry(0, 2));
    rerender(<Upload {...props} readOnly />);
    act(() => api?.reorderFileEntry(0, 2));
    rerender(<Upload {...props} />);

    act(() => {
      api?.reorderFileEntry(1, 1);
      api?.reorderFileEntry(-1, 0);
      api?.reorderFileEntry(0, 3);
    });

    expect(onChange).not.toHaveBeenCalled();

    act(() => api?.reorderFileEntry(0, 2));
    expect(names()).toEqual(["b.txt", "c.txt", "a.txt"]);
  });
});

describe("FileUpload items", () => {
  it("previews images from previewUrl, falling back to uri, only for image accept", () => {
    render(
      <Upload
        accept="image/*"
        maxFiles={3}
        defaultAcceptedFileEntries={[
          entry("p", file("p.png", "image/png", 2048, "preview://p")),
          entry("u", file("u.png", "image/png", 0)),
        ]}
      />,
    );

    expect(element(".item-p .image")).toHaveAttribute("src", "preview://p");
    expect(element(".item-p .image")).toHaveAttribute("accessibility-label", "p.png");
    expect(element(".item-u .image")).toHaveAttribute("src", "fixture://u.png");
    expect(element(".item-p .size")).toHaveTextContent("2 KB");
    expect(element(".item-u .size")).toHaveTextContent("0 B");
  });

  it("does not render previews outside image accept", () => {
    render(
      <Upload maxFiles={3} defaultAcceptedFileEntries={[entry("p", file("p.png", "image/png"))]} />,
    );

    expect(elementTree.root?.querySelector(".image")).toBeNull();
  });
});

describe("useFileUploadContext", () => {
  it("throws outside FileUploadRoot unless strict is false", () => {
    function Strict() {
      useFileUploadContext();
      return null;
    }

    function Optional() {
      return (
        <text className="optional">{useFileUploadContext({ strict: false }) ? "y" : "n"}</text>
      );
    }

    expect(() => render(<Strict />)).toThrow();
    render(<Optional />);
    expect(element(".optional")).toHaveTextContent("n");
  });
});

// Snapshot render and commit counts. Renders on both threads like a device; mount includes hydration.
// Repeating the interactions with a different item count exposes per-item renders and commits as a
// snapshot difference.
describe("FileUpload render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  function initialEntries(count: number) {
    return Array.from({ length: count }, (_, index) =>
      entry(`item-${index}`, file(`file-${index}.txt`)),
    );
  }

  async function mount(ui: ReactElement) {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = render(ui, threads);
    }, "mount");

    return view;
  }

  it.each([3, 6])("list interactions with %i files", async (count) => {
    let api: UseFileUploadContext | undefined;
    const defaults = initialEntries(count);

    const props: UseFileUploadProps & { onApi: (value: UseFileUploadContext) => void } = {
      maxFiles: count + 2,
      defaultAcceptedFileEntries: defaults,
      onSelectFiles: () => [file("added.txt")],
      onApi: (value) => {
        api = value;
      },
    };

    const view = await mount(<Upload {...props} />);
    await expectRenderSnapshot(() => view.rerender(<Upload {...props} />), "rerender");

    await expectRenderSnapshot(() => fireEvent.tap(element(".trigger")), "add file");
    expect(names()).toHaveLength(count + 1);
    expect(names().at(-1)).toBe("added.txt");

    await expectRenderSnapshot(
      () => api?.updateFileEntryStatus("item-0", { status: "error" }),
      "update status",
    );

    expect(element(".item-item-0 .backdrop")).toHaveTextContent("error");

    await expectRenderSnapshot(() => api?.reorderFileEntry(0, 1), "reorder");
    expect(names()[0]).toBe("file-1.txt");

    await expectRenderSnapshot(() => fireEvent.tap(element(".remove-item-0")), "remove file");
    expect(names()).toHaveLength(count);

    await expectRenderSnapshot(() => view.rerender(<Upload {...props} readOnly />), "readOnly");
    expect(element(".remove-item-1")).toHaveAttribute("accessibility-traits", "disabled");
  });

  it("disabled and readOnly", async () => {
    const onSelectFiles = rs.fn(() => [file("added.txt")]);

    await mount(
      <Upload
        disabled
        readOnly
        maxFiles={5}
        defaultAcceptedFileEntries={initialEntries(3)}
        onSelectFiles={onSelectFiles}
      />,
    );

    await expectRenderSnapshot(() => fireEvent.tap(element(".trigger")), "tap trigger disabled");

    await expectRenderSnapshot(
      () => fireEvent.tap(element(".remove-item-0")),
      "tap remove readOnly",
    );

    expect(onSelectFiles).not.toHaveBeenCalled();
    expect(names()).toHaveLength(3);
  });
});
