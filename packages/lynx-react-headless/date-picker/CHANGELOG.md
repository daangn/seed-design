# @seed-design/lynx-react-date-picker

## 1.0.0

### Major Changes

- cc301e0: Lynx에서 달력으로 날짜를 선택하는 Date Picker를 추가합니다. `npx @seed-design/cli@latest add ui:date-picker`로 설치하는 Registry snippet이 한 달(`DatePicker`), 한 주(`WeekDatePicker`), 두 주(`TwoWeekDatePicker`) 레이아웃과 월·연도 Wheel Picker를 조립합니다.
  
  - `@seed-design/lynx-react`는 `DatePicker.Root`, `DatePicker.Header`, `DatePicker.Calendar`, `DatePicker.Wheel`과 `useDatePicker`, `DatePickerDate` 등 관련 타입, `dateOnOrAfter`·`excludeDates`·`rangeDayCountAtMost` 같은 제약 조건 helper를 공개합니다. `single`·`range`·`multiple` 선택, `rangeStartReadOnly`, `constraints`, 날짜 셀 렌더 함수를 React와 같게 지원합니다.
  - Lynx에는 `Intl`이 없어 `locale`은 언어 하위 태그 `ko`, `ja`, `en`만 구분합니다. 주 시작일의 기본값은 일요일이고 `weekStartsOn`으로 바꿉니다.
  - 날짜 셀마다 전체 날짜를 읽는 접근성 이름을 두고, iOS는 trait로, Android는 접근성 이름에 덧붙인 문구로 선택·선택 불가 상태를 알립니다. 표시 구간이 바뀌면 새 제목을 스크린 리더로 알립니다.
  - `@seed-design/lynx-css`에 `date-picker`, `date-picker-cell` Recipe를 추가합니다.
  - 키보드 조작, `focusDate`, RTL, 두 달·연속 레이아웃은 지원하지 않습니다.

### Patch Changes

- Updated dependencies [7264615]
  - @seed-design/lynx-react-use-controllable-state@1.1.0
