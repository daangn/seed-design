import { useAccordionRoot } from "./accordionParts.js";

export interface UseAccordionProps {
  values?: string[];
  defaultValues?: string[];
  onValuesChange?: (values: string[]) => void;
  disabled?: boolean;
  multiple?: boolean;
}

export interface UseAccordionReturn {
  values: string[];
  disabled: boolean;
  multiple: boolean;
  isOpen: (value: string) => boolean;
  toggle: (value: string) => void;
}

export function useAccordion({
  values: valuesProp,
  defaultValues,
  onValuesChange,
  disabled,
  multiple,
}: UseAccordionProps): UseAccordionReturn {
  return useAccordionRoot(
    { values: valuesProp, defaultValues, onValuesChange, disabled, multiple },
    true,
  );
}
