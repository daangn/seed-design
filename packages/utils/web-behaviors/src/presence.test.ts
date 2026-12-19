import { describe, expect, it, mock } from "bun:test";
import { getElementAnimationName, observePresenceAnimation, stepPresenceState } from "./presence";

describe("presence", () => {
  it("transitions mounted -> unmountSuspended -> unmounted cleanly", () => {
    expect(stepPresenceState("mounted", "ANIMATION_OUT")).toBe("unmountSuspended");
    expect(stepPresenceState("unmountSuspended", "ANIMATION_END")).toBe("unmounted");
    expect(stepPresenceState("unmountSuspended", "MOUNT")).toBe("mounted");
    expect(stepPresenceState("mounted", "UNMOUNT")).toBe("unmounted");
    expect(stepPresenceState("unmounted", "MOUNT")).toBe("mounted");
    expect(getElementAnimationName(null)).toBe("none");
  });

  it("observes animationstart/end/cancel only when event.target === node", () => {
    const node = document.createElement("div");
    const child = document.createElement("span");
    node.appendChild(child);
    document.body.appendChild(node);

    const onStart = mock();
    const onEnd = mock();

    const cleanup = observePresenceAnimation(node, {
      onAnimationStart: onStart,
      onAnimationEnd: onEnd,
    });

    const childEvent = new Event("animationend", { bubbles: true });
    Object.defineProperty(childEvent, "animationName", { value: "child-out" });
    child.dispatchEvent(childEvent);
    expect(onEnd).not.toHaveBeenCalled();

    const startEvent = new Event("animationstart");
    Object.defineProperty(startEvent, "animationName", { value: "fade-in" });
    node.dispatchEvent(startEvent);
    expect(onStart).toHaveBeenCalledWith("fade-in");

    const endEvent = new Event("animationend");
    Object.defineProperty(endEvent, "animationName", { value: "fade-out" });
    node.dispatchEvent(endEvent);
    expect(onEnd).toHaveBeenCalledWith("fade-out");

    cleanup();
    node.remove();
  });
});
