import { checkboxScenarios, runScenarios, type SuiteProps } from "@seed-design/headless-parity";
import { act, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "bun:test";

import { CheckboxControl, CheckboxHiddenInput, CheckboxRoot } from "./Checkbox";

type Props = SuiteProps<typeof checkboxScenarios>;

function Checkbox({ field: _field, ...props }: Props) {
  return (
    <CheckboxRoot data-testid="root" {...props}>
      <CheckboxControl />
      <CheckboxHiddenInput />
    </CheckboxRoot>
  );
}

runScenarios(
  checkboxScenarios,
  {
    platform: "react",
    render(props) {
      const user = userEvent.setup();
      const { getByTestId, getByRole, rerender } = render(<Checkbox {...props} />);

      return {
        async setProps(next) {
          await act(async () => rerender(<Checkbox {...next} />));
        },
        async press() {
          await user.click(getByRole("checkbox"));
        },
        readSlot() {
          const root = getByTestId("root");

          return {
            checked: root.hasAttribute("data-checked"),
            indeterminate: root.hasAttribute("data-indeterminate"),
            disabled: root.hasAttribute("data-disabled"),
            invalid: root.hasAttribute("data-invalid"),
            required: root.hasAttribute("data-required"),
          };
        },
      };
    },
  },
  { describe, it, expect },
);
