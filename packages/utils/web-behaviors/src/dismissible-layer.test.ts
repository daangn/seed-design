import { describe, expect, it, mock } from "bun:test";
import {
  createLayerStack,
  listenEscapeKeydown,
  listenFocusOutside,
  listenPointerDownOutside,
} from "./dismissible-layer";

describe("dismissible-layer", () => {
  it("manages layer stack ordering and cascade-dismisses only child layers", () => {
    const stack = createLayerStack(document);
    const parent = document.createElement("div");
    const child = document.createElement("div");
    const sibling = document.createElement("div");

    const dismissParent = mock();
    const dismissChild = mock();
    const dismissSibling = mock();

    stack.addLayer({ node: parent, dismiss: dismissParent });
    stack.addLayer({ node: child, dismiss: dismissChild, parentNode: parent });
    stack.addLayer({ node: sibling, dismiss: dismissSibling });

    expect(stack.isTopMost(sibling)).toBe(true);
    expect(stack.isTopMost(parent)).toBe(false);

    stack.removeLayer(parent);
    expect(dismissChild).toHaveBeenCalledWith({ dismissedParent: parent });
    expect(dismissSibling).not.toHaveBeenCalled();
  });

  it("listens for Escape keydown and focus outside while respecting branches", () => {
    const stack = createLayerStack(document);
    const layer = document.createElement("div");
    const branch = document.createElement("div");
    const outside = document.createElement("button");
    document.body.append(layer, branch, outside);

    stack.addLayer({ node: layer, dismiss: () => {} });
    stack.addBranch(branch);

    const onEscape = mock();
    const cleanupEscape = listenEscapeKeydown(document, onEscape);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(onEscape).toHaveBeenCalledTimes(1);
    cleanupEscape();

    const onFocusOutside = mock();
    const focusCtrl = listenFocusOutside(layer, { stack, onFocusOutside });

    branch.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(onFocusOutside).not.toHaveBeenCalled();

    outside.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(onFocusOutside).toHaveBeenCalledTimes(1);

    focusCtrl.cleanup();
    layer.remove();
    branch.remove();
    outside.remove();
  });

  it("detects eager pointerdown outside after deferred mount tick", async () => {
    const stack = createLayerStack(document);
    const layer = document.createElement("div");
    const outside = document.createElement("div");
    document.body.append(layer, outside);
    stack.addLayer({ node: layer, dismiss: () => {} });

    const onPressOutside = mock();

    const ctrl = listenPointerDownOutside(layer, {
      stack,
      pressBehavior: "eager",
      onPressOutside,
    });

    await new Promise((resolve) => setTimeout(resolve, 10));
    outside.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
    expect(onPressOutside).toHaveBeenCalledTimes(1);

    ctrl.cleanup();
    layer.remove();
    outside.remove();
  });
});
