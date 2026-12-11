import { popoverScenarios, runScenarios, type SuiteProps } from "@seed-design/headless-parity";
import { act, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "bun:test";

import {
  PopoverCloseButton,
  PopoverContent,
  PopoverPositioner,
  PopoverRoot,
  PopoverTrigger,
} from "./index";

type Props = SuiteProps<typeof popoverScenarios>;

const wait = (ms: number) =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });

function Popover(props: Props) {
  // Lynx mounts the content only while open or exiting, so React opts into the same.
  return (
    <>
      <PopoverRoot {...props} lazyMount unmountOnExit>
        <PopoverTrigger>Trigger</PopoverTrigger>
        <PopoverPositioner>
          <PopoverContent data-testid="content">
            <PopoverCloseButton>Close</PopoverCloseButton>
          </PopoverContent>
        </PopoverPositioner>
      </PopoverRoot>
      <button type="button">Outside</button>
    </>
  );
}

runScenarios(
  popoverScenarios,
  {
    platform: "react",
    async render(props) {
      const user = userEvent.setup();
      const { getByText, queryByTestId, rerender } = render(<Popover {...props} />);
      // Floating UI settles its position in a microtask, and the layer stack registers its
      // outside-press listener a tick after the layer mounts.
      await wait(10);

      return {
        async setProps(next) {
          await act(async () => rerender(<Popover {...next} />));
          await wait(10);
        },
        async press() {
          await user.click(getByText("Trigger"));
          await wait(10);
        },
        async dismiss(reason) {
          if (reason === "closeButton") await user.click(getByText("Close"));
          else if (reason === "escapeKeyDown") await user.keyboard("{Escape}");
          else await user.click(getByText("Outside"));

          await wait(10);
        },
        advance: wait,
        readSlot(part) {
          const content = queryByTestId("content");

          if (part === "trigger") {
            return { open: getByText("Trigger").getAttribute("aria-expanded") === "true" };
          }

          return { open: content?.hasAttribute("data-open") ?? false, mounted: content !== null };
        },
      };
    },
  },
  { describe, it, expect },
);
