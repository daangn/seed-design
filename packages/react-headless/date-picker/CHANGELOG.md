# @seed-design/react-date-picker

## 1.4.1

### Patch Changes

- 1752bf0: `DatePicker`의 오늘 날짜와 `readOnly` 동작을 고칩니다.
  
  - `today`가 `yearRange` 밖이어도 오류 없이 렌더링합니다. 처음 보여 주는 달은 `yearRange` 안으로 맞춥니다.
  - `readOnly`에서도 연·월 Wheel을 돌려 달력을 이동할 수 있습니다. `DatePicker.Wheel`이 넘기는 `rootProps.readOnly`는 항상 `false`입니다.
- Updated dependencies [d825769]
  - @seed-design/dom-utils@2.2.0

## 1.4.0

### Minor Changes

- 72b5e2b: Date Picker에 두 주를 두 줄로 표시하는 `visibleRange: "twoWeeks"` 레이아웃을 추가합니다.
  
  - 이전·다음 버튼과 `PageUp`·`PageDown`은 두 주씩 이동합니다. 제목은 첫 줄에서 더 많은 날짜를 차지하는 월을 표시합니다.
  - Continuous를 제외한 모든 레이아웃에서 표시 구간이 바뀌면 새 날짜 줄이 이동한 방향에서 20px 밀려 들어오며 나타납니다. `prefers-reduced-motion: reduce` 환경에서는 페이드만 적용합니다.
  - `npx @seed-design/cli@latest add ui:date-picker`로 `TwoWeekDatePicker`가 포함된 Registry 컴포넌트를 설치할 수 있습니다.

## 1.3.0

### Minor Changes

- dcefde3: Week의 연·월 Wheel Picker 동작을 보강합니다.
  
  - `useDatePicker`에 `closeWheel` action을 추가합니다. 바깥 누르기나 `Escape`처럼 제목 버튼이 아닌 경로로 Wheel Picker를 닫을 때 사용하며, 제목 버튼으로 닫을 때와 같이 고른 연·월을 표시 날짜에 반영합니다. Wheel Picker가 닫혀 있으면 아무것도 하지 않습니다.
  - Week가 두 달에 걸치면 제목과 Wheel Picker가 다음 달을 기준으로 표시합니다. 다음 달이 이동 가능한 월 범위 밖이면 이전 달을 표시합니다.

## 1.2.0

### Minor Changes

- e5e557b: `ContinuousDatePicker`의 노출 범위를 월 단위로 제한할 수 있습니다.

  - `monthRange`로 처음과 마지막 노출 월을 지정할 수 있습니다.
  - `monthRange`를 생략하면 기존처럼 `yearRange`의 시작 연도 1월부터 종료 연도 12월까지 노출합니다.
  - 날짜별 선택 가능 여부는 기존 `constraints`와 함께 설정할 수 있습니다.

## 1.1.0

### Minor Changes

- ebb4eae: Date Picker에서 시작일을 유지하고 종료일만 변경할 수 있는 기능을 추가합니다.

  - `selectionMode="range"`에서 `rangeStartReadOnly` prop을 사용할 수 있습니다.
  - 시작일보다 늦은 날짜만 새 종료일로 선택할 수 있습니다.
  - 읽기 전용 시작일의 시각적 상태와 접근성 이름을 제공합니다.

  ```tsx
  <DatePicker
    selectionMode="range"
    rangeStartReadOnly
    value={{
      start: { year: 2026, month: 8, day: 7 },
      end: { year: 2026, month: 8, day: 9 },
    }}
  />
  ```

## 1.0.0

### Major Changes

- c9acaa6: `DatePicker` 컴포넌트를 추가합니다.

  - Single, Range, Multiple 선택 모드를 지원합니다.
  - Month, Two Months, Week, Continuous 레이아웃을 각각 `DatePicker`, `TwoMonthDatePicker`, `WeekDatePicker`, `ContinuousDatePicker`로 제공합니다.
  - 날짜 constraints와 예약·가격 표시를 위한 `renderDateCellSupplement`, 내부 콘텐츠 전체를 교체하는 `renderDateCellContent`를 제공합니다.
  - `actionsRef`를 통해 특정 날짜로 이동하거나 날짜 셀에 포커스할 수 있습니다.
  - locale 기반 달력, 키보드·스크린 리더 접근성, Wheel Picker를 이용한 월·연도 이동을 지원합니다.
