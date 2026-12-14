import * as React from "@lynx-js/react";
import type { MainThread, NodesRef } from "@lynx-js/types";
import { tabsContentValues, tabsPrimitive } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import { useValueStore, type ValueStore } from "@seed-design/lynx-react-use-controllable-state";
import {
  areTabsTransitionsEnabled,
  getTabsOrderedItems,
  getTabsTriggerRects,
  type TabsLayoutRect,
} from "./Tabs.utils.js";

const tabsParts = /*#__PURE__*/ (() => createLynxParts(tabsPrimitive, {}))();

function invokeSelectTab(pager: NodesRef | null, index: number, smooth: boolean) {
  "background only";
  if (!pager || index < 0) return;
  try {
    pager.invoke({ method: "selectTab", params: { index, smooth } }).exec();
  } catch {
    // ReactLynx Testing Library의 NodesRef는 UI method를 구현하지 않는다.
  }
}

export interface UseTabsProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** trigger 사이 간격입니다. 측정한 너비로 indicator 위치를 계산할 때 사용합니다. */
  triggerGap?: number;
}
export interface UseTabsReturn {
  value: string | undefined;
  /**
   * 선택 값을 구독하는 store입니다. Trigger·Content처럼 선택 여부만 필요한 요소는
   * `useSyncExternalStore`로 구독해 선택이 바뀐 요소만 렌더링되게 합니다.
   */
  valueStore: ValueStore<string | undefined>;
  visualValue: string | undefined;
  /** `visualValue`를 구독하는 store입니다. */
  visualValueStore: ValueStore<string | undefined>;
  items: { value: string; disabled: boolean }[];
  pagerValues: string[];
  indicatorIndex: number;
  selectedPagerIndex: number;
  indicatorRef: React.RefObject<MainThread.Element>;
  triggerRects: Record<string, TabsLayoutRect>;
  /**
   * 모든 trigger 측정이 끝난 다음 업데이트부터 `true`입니다.
   * 측정값이 처음 반영되는 업데이트에서는 `false`라 Indicator가 첫 진입에 미끄러지지 않습니다.
   */
  transitionsEnabled: boolean;
  registerTrigger: (value: string, disabled: boolean) => () => void;
  registerContent: (value: string) => () => void;
  updateTriggerDisabled: (value: string, disabled: boolean) => void;
  syncTriggerOrder: (values: string[]) => void;
  updateTriggerWidth: (value: string, width: number) => void;
  /** 목록이 폭 0을 보고해 숨겨졌는지 알립니다. 숨겨진 동안에는 trigger의 폭 0을 반영하지 않습니다. */
  setListHidden: (hidden: boolean) => void;
  setPagerRef: (ref: NodesRef | null) => void;
  selectValue: (value: string) => void;
  handlePagerWillChange: (index: number) => void;
  handlePagerChange: (index: number) => void;
}

/**
 * 선택 상태, trigger 순서·측정값과 native pager를 연결합니다.
 * 기본 선택은 `defaultValue`, controlled 선택은 `value`로 지정합니다.
 */
export function useTabs({
  value: valueProp,
  defaultValue,
  onValueChange,
  triggerGap = 0,
}: UseTabsProps): UseTabsReturn {
  const { instance, api, state } = tabsParts.useRoot({
    value: valueProp,
    defaultValue,
    onValueChange,
  });
  const { value } = state;
  const [valueStore] = React.useState<ValueStore<string | undefined>>(() => ({
    getSnapshot: () => instance.get().value,
    subscribe: instance.subscribe,
  }));
  const [items, setItems] = React.useState<{ value: string; disabled: boolean }[]>([]);
  const [contentValues, setContentValues] = React.useState<string[]>([]);
  const [indicatorValue, setIndicatorValue] = React.useState<string | undefined>();
  const [triggerWidths, setTriggerWidths] = React.useState<Record<string, number>>({});
  // 최신 측정값. 화면에 쓰이는 폭만 triggerWidths state로 옮긴다(publishTriggerWidths).
  const measuredWidthsRef = React.useRef<Record<string, number>>({});
  const listHiddenRef = React.useRef(false);
  const pagerRef = React.useRef<NodesRef | null>(null);
  const syncedPagerRef = React.useRef<{ index: number; pagerValues: string[] } | null>(null);
  const indicatorRef = React.useMainThreadRef<MainThread.Element>(null);

  const pagerValuesRef = React.useRef<string[]>([]);
  const pagerValues = React.useMemo(() => {
    const next = tabsContentValues(contentValues, items);
    const prev = pagerValuesRef.current;
    if (
      prev.length === next.length &&
      prev.every((itemValue, index) => itemValue === next[index])
    ) {
      return prev;
    }
    pagerValuesRef.current = next;
    return next;
  }, [contentValues, items]);
  const triggerRects = React.useMemo(
    () =>
      getTabsTriggerRects(
        items.map((item) => item.value),
        triggerWidths,
        triggerGap,
      ),
    [items, triggerGap, triggerWidths],
  );
  const measured = areTabsTransitionsEnabled(
    items.map((item) => item.value),
    triggerRects,
  );
  // 측정값과 같은 업데이트에서 transition을 켜면 Lynx 기기에서 첫 위치 반영이 애니메이션된다.
  const [measuredBefore, setMeasuredBefore] = React.useState(false);
  React.useEffect(() => {
    "background only";
    setMeasuredBefore(measured);
  }, [measured]);
  const transitionsEnabled = measured && measuredBefore;
  const visualValue = indicatorValue ?? value;
  const visualValueStore = useValueStore(visualValue);
  const indicatorIndex = items.findIndex((item) => item.value === value);
  const selectedPagerIndex = value === undefined ? -1 : pagerValues.indexOf(value);
  const publishStateRef = React.useRef({
    items,
    value,
    indicatorIndex,
    selectedPagerIndex,
    pagerValues,
  });
  publishStateRef.current = {
    items,
    value,
    indicatorIndex,
    selectedPagerIndex,
    pagerValues,
  };

  // 기기는 trigger마다 layoutchange를 따로 보낸다. 모든 trigger가 측정되기 전에는 선택·표시 중인 trigger까지의
  // 폭이 바뀔 때만 state에 옮겨 trigger 수만큼 commit하지 않는다. 측정이 끝난 뒤에는 바로 옮긴다.
  const publishTriggerWidths = React.useCallback(() => {
    const widths = measuredWidthsRef.current;
    const { items, indicatorIndex } = publishStateRef.current;
    const lastUsedIndex = indicatorIndex;
    const complete = items.every(
      // oxlint-disable-next-line eslint/no-prototype-builtins, eslint/prefer-object-has-own -- Object.hasOwn is unavailable in supported Lynx runtimes.
      (item) => Object.prototype.hasOwnProperty.call(widths, item.value),
    );
    setTriggerWidths((current) => {
      const changed = (key: string) => current[key] !== widths[key];
      if (!complete && !items.slice(0, lastUsedIndex + 1).some((item) => changed(item.value)))
        return current;
      const keys = Object.keys(widths);
      return keys.length === Object.keys(current).length && !keys.some(changed) ? current : widths;
    });
  }, []);

  React.useEffect(() => {
    "background only";
    publishTriggerWidths();
  }, [items, value, indicatorIndex, publishTriggerWidths]);
  const setPagerNode = React.useCallback((node: NodesRef | null) => {
    pagerRef.current = node;
    if (!node) {
      syncedPagerRef.current = null;
      return;
    }
    const { selectedPagerIndex: index, pagerValues: currentPagerValues } = publishStateRef.current;
    if (
      index >= 0 &&
      (syncedPagerRef.current?.index !== index ||
        syncedPagerRef.current.pagerValues !== currentPagerValues)
    ) {
      invokeSelectTab(node, index, false);
      syncedPagerRef.current = { index, pagerValues: currentPagerValues };
    }
  }, []);

  const registerTrigger = React.useCallback((triggerValue: string, disabled: boolean) => {
    setItems((current) => {
      if (current.some((item) => item.value === triggerValue)) return current;
      return [...current, { value: triggerValue, disabled }];
    });

    return () => {
      "background only";
      setItems((current) => current.filter((item) => item.value !== triggerValue));
      const { [triggerValue]: _removed, ...measuredWidths } = measuredWidthsRef.current;
      measuredWidthsRef.current = measuredWidths;
      setTriggerWidths((current) => {
        const next = { ...current };
        delete next[triggerValue];
        return next;
      });
    };
  }, []);

  const registerContent = React.useCallback((contentValue: string) => {
    setContentValues((current) =>
      current.includes(contentValue) ? current : [...current, contentValue],
    );

    return () => {
      "background only";
      setContentValues((current) => current.filter((value) => value !== contentValue));
    };
  }, []);

  const updateTriggerDisabled = React.useCallback((triggerValue: string, disabled: boolean) => {
    setItems((current) => {
      const index = current.findIndex((item) => item.value === triggerValue);
      const item = current[index];
      if (!item || item.disabled === disabled) return current;
      const next = [...current];
      next[index] = { ...item, disabled };
      return next;
    });
  }, []);

  const syncTriggerOrder = React.useCallback((triggerValues: string[]) => {
    setItems((current) => {
      const ordered = getTabsOrderedItems(current, triggerValues);
      return ordered.every((item, index) => item === current[index]) ? current : ordered;
    });
  }, []);

  const updateTriggerWidth = React.useCallback(
    (triggerValue: string, width: number) => {
      // 조상이 `display: none`이면 기기는 목록의 폭 0을 trigger보다 먼저, 다시 보일 때 목록의 양수 폭을 trigger보다
      // 먼저 보낸다. 그 사이 trigger의 0을 버려 마지막 폭과 Indicator를 유지한다. 순서가 반대면 0이 저장됐다가
      // 다시 측정될 때 복구된다.
      if (width === 0 && listHiddenRef.current) return;
      if (measuredWidthsRef.current[triggerValue] === width) return;
      measuredWidthsRef.current = { ...measuredWidthsRef.current, [triggerValue]: width };
      publishTriggerWidths();
    },
    [publishTriggerWidths],
  );

  const setListHidden = React.useCallback((hidden: boolean) => {
    listHiddenRef.current = hidden;
  }, []);

  const selectValue = React.useCallback(
    (nextValue: string) => {
      setIndicatorValue(undefined);
      const {
        value: currentValue,
        selectedPagerIndex: currentSelectedIndex,
        pagerValues: currentPagerValues,
      } = publishStateRef.current;
      if (
        nextValue === currentValue &&
        currentSelectedIndex >= 0 &&
        pagerRef.current &&
        syncedPagerRef.current?.index !== currentSelectedIndex
      ) {
        invokeSelectTab(pagerRef.current, currentSelectedIndex, false);
        syncedPagerRef.current = { index: currentSelectedIndex, pagerValues: currentPagerValues };
      }
      api.setValue(nextValue);
    },
    [api],
  );

  const handlePagerWillChange = React.useCallback(
    (targetIndex: number) => {
      "background only";
      if (pagerValues !== publishStateRef.current.pagerValues) return;
      const nextValue = pagerValues[targetIndex];
      setIndicatorValue(nextValue === publishStateRef.current.value ? undefined : nextValue);
    },
    [pagerValues],
  );

  const handlePagerChange = React.useCallback(
    (targetIndex: number) => {
      const nextValue = pagerValues[targetIndex];
      if (nextValue === undefined) return;
      syncedPagerRef.current = { index: targetIndex, pagerValues };
      setIndicatorValue(undefined);
      api.setValue(nextValue);
    },
    [pagerValues, api],
  );

  // 페이지 목록이 바뀌면 이전 드래그 미리보기 값이 다른 페이지를 가리킬 수 있으므로 비운다.
  React.useEffect(() => {
    "background only";
    setIndicatorValue(undefined);
  }, [pagerValues]);

  // 페이지가 추가·제거되면 선택 index가 같아도 native pager가 다른 페이지로 이동할 수 있다.
  // 사용자가 스와이프해 이미 이동한 index에 selectTab을 다시 보내면 연속 스와이프가 되돌려진다.
  React.useEffect(() => {
    "background only";
    if (selectedPagerIndex < 0) return;
    if (
      syncedPagerRef.current?.index === selectedPagerIndex &&
      syncedPagerRef.current.pagerValues === pagerValues
    ) {
      return;
    }
    invokeSelectTab(pagerRef.current, selectedPagerIndex, false);
    if (pagerRef.current) {
      syncedPagerRef.current = { index: selectedPagerIndex, pagerValues };
    }
  }, [selectedPagerIndex, pagerValues]);

  const contextValue = React.useMemo<UseTabsReturn>(
    () => ({
      value,
      valueStore,
      visualValue,
      visualValueStore,
      items,
      pagerValues,
      indicatorIndex,
      selectedPagerIndex,
      indicatorRef,
      transitionsEnabled,
      triggerRects,
      registerTrigger,
      registerContent,
      updateTriggerDisabled,
      syncTriggerOrder,
      updateTriggerWidth,
      setListHidden,
      setPagerRef: setPagerNode,
      selectValue,
      handlePagerWillChange,
      handlePagerChange,
    }),
    [
      value,
      valueStore,
      visualValue,
      visualValueStore,
      items,
      pagerValues,
      indicatorIndex,
      selectedPagerIndex,
      indicatorRef,
      triggerRects,
      transitionsEnabled,
      registerTrigger,
      registerContent,
      updateTriggerDisabled,
      syncTriggerOrder,
      updateTriggerWidth,
      setListHidden,
      setPagerNode,
      selectValue,
      handlePagerWillChange,
      handlePagerChange,
    ],
  );
  return contextValue;
}
