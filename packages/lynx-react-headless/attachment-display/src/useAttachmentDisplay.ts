import { useMemo } from "@lynx-js/react";
import { createAttachmentDisplayPrimitive } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { DisplayItemEntry, DisplayItemStatusDetails } from "./types.js";

const attachmentDisplayPrimitive =
  /*#__PURE__*/ createAttachmentDisplayPrimitive<DisplayItemEntry>();

const attachmentDisplayParts = /*#__PURE__*/ (() =>
  createLynxParts(attachmentDisplayPrimitive, {}))();

export interface UseAttachmentDisplayProps {
  /** controlled 항목 목록입니다. 변경은 `onEntriesChange`로 알리고 부모 값을 그대로 표시합니다. */
  entries?: DisplayItemEntry[];
  /** uncontrolled 초기 항목 목록입니다. */
  defaultEntries?: DisplayItemEntry[];
  /** 항목 목록이 실제로 바뀔 때만 호출합니다. 아무것도 바뀌지 않는 동작에서는 호출하지 않습니다. */
  onEntriesChange?: (entries: DisplayItemEntry[]) => void;
  /**
   * 추가·순서 변경을 막습니다. 상태 갱신과 삭제·정리는 막지 않습니다.
   * @default false
   */
  disabled?: boolean;
  /** @default false */
  invalid?: boolean;
  /**
   * 추가·삭제·정리·순서 변경을 막습니다. 상태 갱신은 막지 않습니다.
   * @default false
   */
  readOnly?: boolean;
  /** @default false */
  required?: boolean;
  /**
   * 최대 항목 수입니다. 1보다 작은 값은 1로 봅니다. 1이면 `addEntries`가 목록을 첫 항목 하나로 바꿉니다.
   * @default 1
   */
  maxEntries?: number;
}

export interface UseAttachmentDisplayReturn {
  entries: DisplayItemEntry[];
  currentEntryCount: number;
  disabled: boolean;
  invalid: boolean;
  readOnly: boolean;
  required: boolean;
  /** 1 이상으로 보정한 최대 항목 수입니다. */
  maxEntries: number;
  /** `disabled`·`readOnly`이거나 항목 수가 `maxEntries`에 도달하면 `true`입니다. */
  triggerDisabled: boolean;
  /** Root와 Root 하위 파트에 붙이는 상태 속성입니다. `data-disabled`는 Root `disabled`만 반영합니다. */
  stateProps: {
    "data-disabled": boolean;
    "data-readonly": boolean;
    "data-invalid": boolean;
    "data-required": boolean;
  };
  /**
   * 외부 picker가 반환한 항목을 추가합니다. `disabled`·`readOnly`이거나 빈 배열이면 무시합니다.
   * `maxEntries`가 1이면 첫 항목으로 목록을 바꾸고, 그 밖에는 남은 자리만큼만 뒤에 붙입니다.
   */
  addEntries: (entries: DisplayItemEntry[]) => void;
  /** `readOnly`이면 무시합니다. `disabled`에서는 삭제합니다. */
  removeEntry: (id: string) => void;
  /** `disabled`·`readOnly`이거나 범위 밖·같은 index이면 무시합니다. */
  reorderEntry: (fromIndex: number, toIndex: number) => void;
  /** `readOnly`이면 무시합니다. `disabled`에서는 정리합니다. */
  clearEntries: () => void;
  /**
   * 업로드 구독·재시도처럼 외부 이벤트로 상태를 바꿉니다. `disabled`·`readOnly`와 관계없이 반영합니다.
   * 이전 상태의 `progress`가 남지 않도록 상태 정보를 통째로 바꾸고 metadata는 유지합니다.
   */
  updateEntryStatus: (id: string, details: DisplayItemStatusDetails) => void;
}

/**
 * @platform Lynx
 *
 * 원격 첨부 목록의 controlled·uncontrolled 상태와 추가·삭제·순서·상태 갱신 동작을 관리합니다.
 * 동작은 최신 목록을 기준으로 하므로 비동기 picker·업로드 callback에서 호출해도 이전 목록으로 덮어쓰지 않습니다.
 */
export function useAttachmentDisplay(
  props: UseAttachmentDisplayProps = {},
): UseAttachmentDisplayReturn {
  const {
    entries: value,
    defaultEntries,
    onEntriesChange,
    disabled = false,
    invalid = false,
    readOnly = false,
    required = false,
    maxEntries = 1,
  } = props;
  const { api, state, options } = attachmentDisplayParts.useRoot({
    entries: value,
    defaultEntries,
    onEntriesChange,
    disabled,
    invalid,
    readOnly,
    required,
    maxEntries,
  });
  const { entries } = state;
  const { max, count, triggerDisabled } = attachmentDisplayPrimitive.definition.slots.root(
    state,
    options,
  );

  return useMemo<UseAttachmentDisplayReturn>(
    () => ({
      entries,
      currentEntryCount: count,
      disabled,
      invalid,
      readOnly,
      required,
      maxEntries: max,
      triggerDisabled,
      stateProps: {
        "data-disabled": disabled,
        "data-readonly": readOnly,
        "data-invalid": invalid,
        "data-required": required,
      },
      addEntries: api.addEntries,
      removeEntry: api.removeEntry,
      reorderEntry: api.reorderEntry,
      clearEntries: api.clearEntries,
      updateEntryStatus: api.updateEntryStatus,
    }),
    [entries, count, disabled, invalid, readOnly, required, max, triggerDisabled, api],
  );
}
