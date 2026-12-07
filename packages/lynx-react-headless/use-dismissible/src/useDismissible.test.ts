import { act, renderHook } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";
import { useDismissible } from "./useDismissible";

describe("useDismissible", () => {
  it("closes once when uncontrolled and ignores later dismiss calls", () => {
    const onDismiss = rs.fn();
    const { result } = renderHook(() => useDismissible({ onDismiss }));

    expect(result.current.open).toBe(true);
    act(() => result.current.dismiss());
    act(() => result.current.dismiss());

    expect(result.current.open).toBe(false);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("does not notify when it starts closed", () => {
    const onDismiss = rs.fn();
    const { result } = renderHook(() => useDismissible({ defaultOpen: false, onDismiss }));

    act(() => result.current.dismiss());

    expect(result.current.open).toBe(false);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("notifies on every dismiss without changing a controlled open value", () => {
    const onDismiss = rs.fn();
    const { result, rerender } = renderHook(
      (props: { open: boolean }) => useDismissible({ open: props.open, onDismiss }),
      { initialProps: { open: true } },
    );

    act(() => result.current.dismiss());
    act(() => result.current.dismiss());
    expect(result.current.open).toBe(true);
    expect(onDismiss).toHaveBeenCalledTimes(2);

    rerender({ open: false });
    act(() => result.current.dismiss());
    expect(result.current.open).toBe(false);
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });
});

describe("useDismissible render scenarios", () => {
  it("uncontrolled", async () => {
    const onDismiss = rs.fn();
    let hook!: ReturnType<typeof renderHook<ReturnType<typeof useDismissible>, void>>;
    await expectRenderSnapshot(() => {
      hook = renderHook(() => useDismissible({ onDismiss }));
    }, "mount");
    await expectRenderSnapshot(() => hook.rerender(), "rerender");
    await expectRenderSnapshot(() => act(() => hook.result.current.dismiss()), "dismiss");
    expect(hook.result.current.open).toBe(false);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    await expectRenderSnapshot(() => act(() => hook.result.current.dismiss()), "dismiss again");
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("controlled", async () => {
    const onDismiss = rs.fn();
    let hook!: ReturnType<typeof renderHook<ReturnType<typeof useDismissible>, { open: boolean }>>;
    await expectRenderSnapshot(() => {
      hook = renderHook(
        (props: { open: boolean }) => useDismissible({ open: props.open, onDismiss }),
        { initialProps: { open: true } },
      );
    }, "mount");
    await expectRenderSnapshot(() => hook.rerender({ open: true }), "rerender");
    await expectRenderSnapshot(() => act(() => hook.result.current.dismiss()), "request dismiss");
    expect(hook.result.current.open).toBe(true);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    await expectRenderSnapshot(() => hook.rerender({ open: false }), "close prop");
    expect(hook.result.current.open).toBe(false);
  });
});
