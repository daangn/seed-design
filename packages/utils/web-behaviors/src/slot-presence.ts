import { mergeAriaIds } from "./attrs";

/** @internal */
export function createSlotId(baseId: string, slot: string): string {
  return `${baseId}:${slot}`;
}

/** @internal */
export interface SlotAriaIdsInput {
  readonly labelId?: string;
  readonly isLabelRendered?: boolean;
  readonly descriptionId?: string;
  readonly isDescriptionRendered?: boolean;
  readonly errorMessageId?: string;
  readonly isErrorMessageRendered?: boolean;
  readonly externalLabelledBy?: string;
  readonly externalDescribedBy?: string;
}

/** @internal */
export interface ResolvedSlotAriaIds {
  readonly labelledBy: string | undefined;
  readonly describedBy: string | undefined;
}

/** @internal */
export function resolveSlotAriaIds(input: SlotAriaIdsInput): ResolvedSlotAriaIds {
  const labelledBy = mergeAriaIds(
    input.isLabelRendered ? input.labelId : undefined,
    input.externalLabelledBy,
  );

  const describedBy = mergeAriaIds(
    input.isDescriptionRendered ? input.descriptionId : undefined,
    input.isErrorMessageRendered ? input.errorMessageId : undefined,
    input.externalDescribedBy,
  );

  return { labelledBy, describedBy };
}

/** @internal */
export function isSlotElementConnected(element: Element | null | undefined): boolean {
  return Boolean(element && element.isConnected);
}
