import { act, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, mock } from "bun:test";
import {
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogRoot,
  type DialogRootProps,
  DialogTitle,
  DialogTrigger,
  type UseDialogContext,
  useDialogContext,
} from "./index";

type OnOpenChange = NonNullable<DialogRootProps["onOpenChange"]>;

function renderDialog(props: Omit<DialogRootProps, "children">) {
  let context!: UseDialogContext;

  function ReadContext() {
    context = useDialogContext();
    return null;
  }

  const view = render(
    <DialogRoot {...props}>
      <ReadContext />
      <DialogTrigger>Open</DialogTrigger>
      <DialogContent>
        <DialogCloseButton>Close</DialogCloseButton>
      </DialogContent>
    </DialogRoot>,
  );

  return { ...view, context: () => context };
}

// DismissibleLayer registers its document listeners after mount.
const waitForLayer = () => act(() => new Promise((resolve) => setTimeout(resolve, 10)));

describe("useDialog (open state)", () => {
  it("reports public reasons with the event", async () => {
    const user = userEvent.setup();
    const onOpenChange = mock<OnOpenChange>(() => {});
    const { getByText } = renderDialog({ onOpenChange });

    await user.click(getByText("Open"));
    await waitForLayer();
    await user.keyboard("{Escape}");

    expect(onOpenChange.mock.calls).toEqual([
      [true, { reason: "trigger", event: expect.any(MouseEvent) }],
      [false, { reason: "escapeKeyDown", event: expect.any(KeyboardEvent) }],
    ]);
  });

  it("keeps the dialog open on Escape while closeOnEscape is false", async () => {
    const user = userEvent.setup();
    const onOpenChange = mock<OnOpenChange>(() => {});
    const { getByText, context } = renderDialog({
      defaultOpen: true,
      closeOnEscape: false,
      onOpenChange,
    });

    await waitForLayer();
    await user.keyboard("{Escape}");

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(context().open).toBe(true);

    await user.click(getByText("Close"));

    expect(onOpenChange.mock.calls).toEqual([
      [false, { reason: "closeButton", event: expect.any(MouseEvent) }],
    ]);
  });

  it("rejects an outside close from the context while closeOnInteractOutside is false", () => {
    const onOpenChange = mock<OnOpenChange>(() => {});
    const { context } = renderDialog({
      defaultOpen: true,
      closeOnInteractOutside: false,
      onOpenChange,
    });

    act(() =>
      context().setOpen(false, {
        reason: "interactOutside",
        event: new PointerEvent("pointerdown"),
      }),
    );

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(context().open).toBe(true);

    act(() => context().setOpen(false));

    expect(onOpenChange.mock.calls).toEqual([[false]]);
    expect(context().open).toBe(false);
  });
});

describe("useDialog (title/description aria wiring)", () => {
  it("references title and description ids only when they are rendered", () => {
    render(
      <DialogRoot defaultOpen>
        <DialogContent>
          <DialogTitle>Dialog Title</DialogTitle>
          <DialogDescription>Dialog Description</DialogDescription>
        </DialogContent>
      </DialogRoot>,
    );

    const content = document.querySelector('[role="dialog"]');
    expect(content).not.toBeNull();

    const labelledBy = content?.getAttribute("aria-labelledby");
    const describedBy = content?.getAttribute("aria-describedby");
    expect(document.getElementById(labelledBy ?? "")?.textContent).toBe("Dialog Title");
    expect(document.getElementById(describedBy ?? "")?.textContent).toBe("Dialog Description");
  });

  it("does not set dangling aria-labelledby/describedby when title/description are absent", () => {
    render(
      <DialogRoot defaultOpen>
        <DialogContent>
          <div>No title, no description</div>
        </DialogContent>
      </DialogRoot>,
    );

    const content = document.querySelector('[role="dialog"]');
    expect(content).not.toBeNull();
    expect(content).not.toHaveAttribute("aria-labelledby");
    expect(content).not.toHaveAttribute("aria-describedby");
  });
});
