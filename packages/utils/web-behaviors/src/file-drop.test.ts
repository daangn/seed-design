import { describe, expect, it, mock } from "bun:test";
import { createDropzoneDragTracker, openFileInputPicker } from "./file-drop";

describe("file-drop", () => {
  it("tracks nested dragenter/dragleave without flickering and resets on drop", () => {
    const tracker = createDropzoneDragTracker();
    const preventDefault = mock();

    expect(tracker.onDragEnter({ preventDefault })).toBe(true);
    expect(tracker.onDragEnter({ preventDefault })).toBe(true);
    expect(tracker.onDragLeave({ preventDefault })).toBe(true);
    expect(tracker.isDragging()).toBe(true);
    expect(tracker.onDragLeave({ preventDefault })).toBe(false);
    expect(tracker.isDragging()).toBe(false);

    tracker.onDragEnter({ preventDefault });
    const drop = tracker.onDrop({ preventDefault, dataTransfer: null });
    expect(drop).toEqual({ dragging: false, files: [] });
    expect(tracker.isDragging()).toBe(false);
  });

  it("clears input value and clicks input when opening file picker", () => {
    const input = document.createElement("input");
    input.type = "file";
    const click = mock();
    input.click = click;

    expect(openFileInputPicker(input)).toBe(true);
    expect(click).toHaveBeenCalledTimes(1);

    input.disabled = true;
    expect(openFileInputPicker(input)).toBe(false);
    expect(openFileInputPicker(null)).toBe(false);
  });
});
