# @seed-design/react

## 3.6.2

### Patch Changes

- e19a685: `Tabs`와 `ChipTabs`에서 `swipeable`이 `false`인 캐러셀이 탭 추가나 콘텐츠 높이 변화로 다시 초기화된 뒤에도 스와이프로 탭이 넘어가지 않습니다. `swipeable`이 `true`일 때 `onSwipeStart`와 `onSwipeEnd`가 한 번의 스와이프에 두 번씩 호출되던 문제도 함께 고칩니다.

## 3.6.1

### Patch Changes

- 1752bf0: `DatePicker`의 오늘 날짜와 `readOnly` 동작을 고칩니다.
  
  - `today`가 `yearRange` 밖이어도 오류 없이 렌더링합니다. 처음 보여 주는 달은 `yearRange` 안으로 맞춥니다.
  - `readOnly`에서도 연·월 Wheel을 돌려 달력을 이동할 수 있습니다. `DatePicker.Wheel`이 넘기는 `rootProps.readOnly`는 항상 `false`입니다.
- d825769: Popover, Help Bubble, Help Bubble Tooltip, Menu, Navigation Menu, Select가 mount된 뒤 바뀐 `overflowPadding`을 위치에 반영하지 않고, Popover, Help Bubble, Help Bubble Tooltip이 바뀐 `flip` 배열을 반영하지 않던 문제를 수정합니다.
- d825769: 웹뷰 위 네이티브 바나 툴바처럼 `resize` 없이 safe area inset이 바뀌면 Popover, Help Bubble, Menu, Navigation Menu, Select가 이전 inset으로 위치를 잡아 네이티브 바와 겹치고, Snackbar가 피해야 할 영역과 겹치던 문제를 수정합니다.
- 53e7665: Help Bubble, Help Bubble Tooltip, Popover, Date Picker의 위치 추적을 수정합니다.
  
  - 닫히는 애니메이션이 끝날 때까지 기준 요소를 따라갑니다. 이전에는 닫히기 시작하는 순간 위치 추적이 멈춰, 사라지는 도중에 페이지를 스크롤하면 기준 요소에서 떨어져 보였습니다.
  - 스크롤로 위치가 바뀔 때마다 스크롤 리스너와 옵저버를 해제하고 다시 등록하던 문제를 수정합니다.
- 53e7665: Menu와 Navigation Menu가 스크롤로 위치가 바뀔 때마다 스크롤 리스너와 옵저버를 해제하고 다시 등록하던 문제를 수정합니다.
- Updated dependencies [99ea160]
- Updated dependencies [1752bf0]
- Updated dependencies [d825769]
- Updated dependencies [d825769]
- Updated dependencies [62a9c3b]
- Updated dependencies [582be23]
- Updated dependencies [d825769]
- Updated dependencies [53e7665]
  - @seed-design/css@3.6.1
  - @seed-design/react-date-picker@1.4.1
  - @seed-design/react-popover@3.0.1
  - @seed-design/react-tooltip@1.0.2
  - @seed-design/react-menu@2.0.5
  - @seed-design/react-navigation-menu@2.0.4
  - @seed-design/react-select@1.0.4
  - @seed-design/react-snackbar@2.0.3
  - @seed-design/dom-utils@2.2.0

## 3.6.0

### Minor Changes

- 8df652b: `BottomSheetContent`에 `maxHeight` prop을 추가합니다. 기본 최대 높이(화면 높이의 90%) 대신 `maxHeight="75%"`처럼 다른 값을 지정할 수 있고, 지정한 값도 상단 안전 영역을 넘지 않습니다.

### Patch Changes

- Updated dependencies [8df652b]
- Updated dependencies [e848d2d]
- Updated dependencies [33d5e4a]
- Updated dependencies [fb006e1]
  - @seed-design/css@3.6.0

## 3.5.1

### Patch Changes

- fe9603b: `MannerTempEmote`의 접근성 속성과 `level` prop 전환 동작을 수정합니다.
  
  - 장식용 이모트 이미지에 기본 `alt=""` 속성을 추가합니다.
  - `level` prop을 전달한 상태와 생략한 상태 사이를 전환할 때 렌더링 오류가 발생하던 문제를 수정합니다.
- Updated dependencies [4809c52]
- Updated dependencies [635b5cf]
  - @seed-design/css@3.5.1

## 3.5.0

### Minor Changes

- ce54df1: Attachment Field·Attachment Display Field의 항목에 동영상 재생시간을 표시할 수 있습니다.
  
  - `npx @seed-design/cli@latest add ui:attachment-field`(또는 `ui:attachment-display-field`)로 Registry 컴포넌트를 다시 설치하면 `AttachmentInputItemDurationBadge`·`AttachmentDisplayItemDurationBadge`를 사용할 수 있습니다.
  - `seconds`에 재생시간(초)을 넘기면 항목의 왼쪽 위에 `2:05`, `1:02:05` 형식으로 표시하고, 스크린리더에는 "재생시간 1시간 2분 5초"처럼 읽힙니다.
  - 표시 문구를 직접 정하려면 `AttachmentInput.ItemDurationBadge`·`AttachmentDisplay.ItemDurationBadge`에 children으로 넘깁니다.
- ce54df1: Attachment Field의 이미지 미리보기를 Root의 `accept`가 아니라 항목의 레이아웃 기준으로 만듭니다. Registry 컴포넌트는 다시 설치하지 않아도 됩니다.
  
  - `AttachmentInputItem`에 `type="image"`를 넘기면 `accept="image/*,video/*"`처럼 이미지가 아닌 형식이 섞여 있어도 이미지 미리보기를 렌더링합니다.
  - 이미지 전용 `accept`에서 `AttachmentInputItem`에 `type="general"`을 넘기면 파일 레이아웃 안에 미리보기 이미지가 함께 그려지던 문제를 고칩니다.
  - `useFileUploadItem(fileEntry, { imagePreview })`로 미리보기(`imageProps`)를 만들지 직접 정할 수 있습니다. 기본값은 지금처럼 Root의 `accept`가 이미지 전용일 때 `true`입니다.

### Patch Changes

- Updated dependencies [5edcc2e]
- Updated dependencies [ce54df1]
- Updated dependencies [ce54df1]
  - @seed-design/css@3.5.0
  - @seed-design/react-file-upload@1.1.0

## 3.4.0

### Minor Changes

- 56748e7: Pagination Button·Pagination Page Item을 `@seed-design/react` 컴포넌트(`PaginationButton`·`PaginationPageItem`)로 제공하고, 눌림 축소를 요소의 렌더된 크기로 계산하는 Scale Feedback으로 바꿉니다.
  
  - `ui:pagination`·`ui:table-pagination` snippet은 새 컴포넌트를 사용합니다. 기존 `lib:pagination-button`·`lib:pagination-page-item` snippet은 제거됩니다.
  - 이전 snippet을 그대로 쓰면 눌러도 축소되지 않습니다. `ui:pagination`·`ui:table-pagination`을 다시 설치하세요.
  - 다시 설치한 뒤에는 프로젝트에 남아 있는 `pagination-button.tsx`·`pagination-page-item.tsx` lib snippet을 쓰지 않으므로 삭제해도 됩니다. 다른 코드에서 import하고 있다면 `@seed-design/react`의 `PaginationButton`·`PaginationPageItem`으로 바꾸세요.

### Patch Changes

- Updated dependencies [f75fda6]
- Updated dependencies [4096cc9]
- Updated dependencies [4096cc9]
- Updated dependencies [56748e7]
  - @seed-design/css@3.4.0

## 3.3.0

### Minor Changes

- 4c11a3c: `AttachmentInput`과 `AttachmentDisplay`에 순서 변경 버튼인 `ItemReorderHandle`과 항목의 `dragging` prop을 추가합니다. 순서 변경 중에도 항목이 목록 항목으로 유지되어, 스크린 리더와 키보드에서 순서 변경 버튼과 제거 버튼을 따로 탐색할 수 있습니다.
  
  - 기존에 복사한 reorderable snippet은 그대로 동작합니다. 개선을 적용하려면 `npx @seed-design/cli@latest add ui:attachment-field-reorderable` 또는 `ui:attachment-display-field-reorderable`로 다시 설치하세요.
- 72b5e2b: Date Picker에 두 주를 두 줄로 표시하는 `visibleRange: "twoWeeks"` 레이아웃을 추가합니다.
  
  - 이전·다음 버튼과 `PageUp`·`PageDown`은 두 주씩 이동합니다. 제목은 첫 줄에서 더 많은 날짜를 차지하는 월을 표시합니다.
  - Continuous를 제외한 모든 레이아웃에서 표시 구간이 바뀌면 새 날짜 줄이 이동한 방향에서 20px 밀려 들어오며 나타납니다. `prefers-reduced-motion: reduce` 환경에서는 페이드만 적용합니다.
  - `npx @seed-design/cli@latest add ui:date-picker`로 `TwoWeekDatePicker`가 포함된 Registry 컴포넌트를 설치할 수 있습니다.

### Patch Changes

- Updated dependencies [4c11a3c]
- Updated dependencies [f84d6b3]
- Updated dependencies [3a777ad]
- Updated dependencies [72b5e2b]
- Updated dependencies [3a777ad]
  - @seed-design/css@3.3.0
  - @seed-design/react-date-picker@1.4.0

## 3.2.2

### Patch Changes

- f2b7ec5: TypeScript 5.0 이하나 `@types/react` 18.2.7 이하에서 `Snackbar.Renderer`, `AttachmentDisplay.Context`, `AttachmentInput.Context`를 JSX 컴포넌트로 쓸 수 없다는 TS2786 오류가 나던 문제를 수정합니다.
- 7905f2a: `pressed`, `defaultPressed` 없이 쓰는 Toggle의 초기 상태를 `false`로 맞춥니다. `useToggle`의 `pressed`가 `undefined` 대신 `false`를 반환합니다.
- 7905f2a: `checked`, `defaultChecked` 없이 쓰는 Checkbox, Switch의 초기 상태를 `false`로 맞춥니다.
  
  - Checkbox: 값이 바뀌기 전에 `setChecked(false)`를 호출하거나 상위 form이 reset되면 `onCheckedChange(false)`가 불필요하게 호출되던 문제를 수정합니다. `@seed-design/react`의 Checkbox, Chip, List, CheckSelectBox에도 적용됩니다.
  - Switch: `useSwitch`의 `checked`가 `undefined` 대신 `false`를 반환합니다. 값이 바뀌기 전에 `setChecked(false)`를 호출해도 `onCheckedChange(false)`가 호출되지 않습니다.
- Updated dependencies [f2b7ec5]
- Updated dependencies [7905f2a]
- Updated dependencies [7905f2a]
  - @seed-design/react-snackbar@2.0.2
  - @seed-design/react-attachment-display@1.0.3
  - @seed-design/react-file-upload@1.0.3
  - @seed-design/react-toggle@2.0.3
  - @seed-design/react-checkbox@2.0.3
  - @seed-design/react-switch@2.0.3

## 3.2.1

### Patch Changes

- cf30ec4: 조상 요소를 `display: none`으로 숨겼다가 다시 표시하면 `useCollapsible`로 열어 둔 내용이 높이 0에서 다시 펼쳐지던 문제를 수정합니다. `Accordion`, `SideNavigation`, `CheckSelectBox`, `RadioSelectBox`에 적용됩니다.
- 76baa4b: (사용자 변경사항 없음) 내부 의존성을 호환되는 버전으로 갱신합니다.
- cf30ec4: `Slider`를 `display: none`으로 숨겼다가 다시 표시하면 thumb이 값에 맞는 위치를 벗어나 나타났다가 제자리로 이동하던 문제를 수정합니다.
- cf30ec4: `Tabs`를 `display: none`으로 숨겼다가 다시 표시하면 indicator가 폭 0인 채로 왼쪽 끝에서 선택된 탭 위치까지 애니메이션되던 문제를 수정합니다.
- Updated dependencies [1ecf9e6]
- Updated dependencies [cf30ec4]
- Updated dependencies [76baa4b]
- Updated dependencies [9ffa870]
- Updated dependencies [cf30ec4]
- Updated dependencies [cf30ec4]
  - @seed-design/css@3.2.1
  - @seed-design/react-collapsible@1.0.2
  - @seed-design/react-accordion@1.0.2
  - @seed-design/react-side-navigation@1.0.2
  - @seed-design/react-attachment-display@1.0.2
  - @seed-design/react-checkbox@2.0.2
  - @seed-design/react-file-upload@1.0.2
  - @seed-design/react-quantity-picker@1.0.1
  - @seed-design/react-radio-group@2.0.2
  - @seed-design/react-switch@2.0.2
  - @seed-design/react-tabs@3.0.2
  - @seed-design/react-text-field@2.1.1
  - @seed-design/react-toggle@2.0.2
  - @seed-design/react-segmented-control@2.0.3
  - @seed-design/react-slider@2.0.2

## 3.2.0

### Minor Changes

- ee81d57: 주민등록번호·카드번호처럼 여러 구간으로 나눠 입력받는 `SegmentedTextInput`을 추가합니다.
  
  - `SegmentedTextInput.Root`는 입력 Segment 순서대로 값을 `string[]`(`value`·`defaultValue`·`onValueChange`)로 다루고, `Field` 안에서는 Field label을 group 이름으로 씁니다.
  - `SegmentedTextInput.Segment`는 `length`만큼 입력받고 끝에서 채우면 다음 Segment로 이동합니다. 빈 Segment의 Backspace, 가장자리의 ←·→ 키, 붙여넣기 분배(`masked` Segment 앞에서 정지), `autoComplete="bday"` 날짜 정규화를 처리합니다. `masked`, `staticPrefix`·`staticSuffix`·`staticText`, `sizing`, `align`을 지원합니다.
  - `masked` Segment는 입력한 글자 대신 자리 수만큼 7×7 점을 그리고, caret을 끝에 둡니다.
  - `SegmentedTextInput.Dots`로 가린 자리를 점으로 표시합니다. `staticText`·`staticSuffix`·`placeholder`에 넣습니다.
  - `SegmentedTextInput.Separator`와 `SegmentedTextInput.Suffix`를 함께 제공합니다.

### Patch Changes

- Updated dependencies [ee81d57]
- Updated dependencies [ee81d57]
  - @seed-design/react-segmented-text-input@1.0.0
  - @seed-design/css@3.2.0

## 3.1.1

### Patch Changes

- 94b4634: `TabsList`를 portal로 `TabsRoot` 밖에 렌더링해도 인디케이터가 선택한 탭을 따라가도록 수정합니다. 인디케이터 위치를 담는 `--indicator-left`와 `--indicator-width`를 `TabsRoot` 대신 `TabsIndicator` 요소에 지정합니다.
- Updated dependencies [94b4634]
  - @seed-design/react-tabs@3.0.1

## 3.1.0

### Minor Changes

- d4ec62d: 검색어를 입력하고 제출하는 `SearchInput`을 추가합니다. `npx @seed-design/cli@latest add ui:search-input`으로 Registry 컴포넌트를 설치해 사용하고, Stackflow 화면에서는 `ui:search-bar`로 설치하는 `SearchBar`를 사용합니다. `ui:search-bar`를 설치하면 `ui:search-input`도 함께 설치됩니다.
  
  - `SearchInput.Root`의 `onSubmit`은 Enter를 누르면 현재 값과 함께 호출됩니다. IME 조합을 확정하는 Enter는 무시하고, 제출 뒤에는 입력의 focus를 해제합니다. `blurOnSubmit={false}`로 focus를 유지할 수 있습니다.
  - `SearchInput.Root`는 `role="search"`를, `SearchInput.Input`은 `type="search"`와 `enterKeyHint="search"`를 가집니다. `SearchInput.Input`과 `SearchInput.ClearButton`에 `aria-label`이나 `aria-labelledby`가 없으면 경고합니다.
  - `SearchInput.ClearButton`은 값이 있을 때만 렌더링되며, uncontrolled 상태에서도 값을 비웁니다. 누르는 동안 scale feedback으로 살짝 줄어듭니다.
- d4ec62d: Tabs, Chip Tabs, Page Banner, Attachment Input, Attachment Display에 `extendSafeAreaX` 속성을 추가합니다. 지정하면 배경과 스크롤 영역이 좌우 safe area inset까지 화면 끝으로 넓어지고, 탭, chip, 항목, 글자 같은 내용은 safe area 안에 남습니다.
  
  - 선택하거나 포커스한 탭, chip, 항목을 화면 안으로 스크롤할 때 safe area 안에 멈추도록 수정합니다.
  - Image Frame에 `bleedX="safeArea"`를 지정하면 `ImageFrameFloater`도 safe area 안에 놓입니다.
  - `npx @seed-design/cli@latest add ui:attachment-display-field`로 Registry 컴포넌트를 최신화하면 `AttachmentDisplayField`의 `controlProps`로 `extendSafeAreaX`를 지정할 수 있습니다.

### Patch Changes

- Updated dependencies [d4ec62d]
- Updated dependencies [d4ec62d]
- Updated dependencies [d4ec62d]
- Updated dependencies [d4ec62d]
- Updated dependencies [d4ec62d]
- Updated dependencies [d4ec62d]
  - @seed-design/css@3.1.0
  - @seed-design/react-text-field@2.1.0
  - @seed-design/react-tabs@3.0.0

## 3.0.1

### Patch Changes

- d513729: `TextFieldTextarea`의 `autoresize`가 높이를 다시 계산할 때 페이지나 스크롤 컨테이너의 스크롤 위치가 위로 튀던 문제를 수정합니다.

## 3.0.0

### Major Changes

- 44dd4ed: (BREAKING CHANGE: `Chip.Root`, `Chip.RootProps`, `ChipRoot`, `ChipRootProps`를 각각 `Chip.Button`, `Chip.ButtonProps`, `ChipButton`, `ChipButtonProps`로 바꿔야 합니다. `ui:chip` snippet도 다시 설치해야 합니다.) 버튼 Chip과 선택할 수 있는 Chip을 구분하도록 Chip API를 정리합니다.
  
  - `Chip.Root`의 이름을 `Chip.Button`으로 바꿉니다. 동작과 스타일은 그대로입니다.
  - 선택 상태를 토글하는 `Chip.Toggle`과, 여러 Chip 중 하나를 선택하는 `Chip.RadioRoot`·`Chip.RadioItem`과 각 Props 타입을 추가합니다. 2.x에서 `Chip.Root`에 `asChild`로 headless Checkbox나 Radio Group을 중첩하던 코드를 이 컴포넌트로 바꿀 수 있습니다.
  - `ui:chip` snippet에서 `ChipBaseProps` 타입을 제거합니다. 이 타입을 가져왔다면 `ButtonChipProps`, `ToggleChipProps`, `RadioChipItemProps` 중 사용하는 컴포넌트에 맞는 타입으로 바꾸세요.
- 8b61071: (BREAKING CHANGE: `@seed-design/react`에서 가져온 `<Badge>`와 `BadgeProps`를 `ui:badge` snippet의 `Badge`와 `BadgeProps`로 교체해야 합니다. `npx @seed-design/cli@latest add ui:badge`로 snippet을 설치한 뒤 import를 바꾸세요.) Badge에 아이콘을 표시하는 Prefix와 정보 아이콘 버튼을 표시하는 Action을 추가하고, 완성된 Badge를 snippet으로 제공합니다.
  
  - `Badge`는 JSX 컴포넌트가 아니라 `Badge.Root`, `Badge.Prefix`, `Badge.Label`, `Badge.Action`으로 구성된 namespace로 바뀌며, `BadgeProps` export를 제거합니다. `ImageFrameBadge`는 바뀌지 않습니다.
  - snippet의 `Badge`에는 라벨을 `children`으로 전달하며, 기존 `tone`, `variant`, `size`를 그대로 사용할 수 있습니다. snippet의 `Badge`는 `asChild`를 지원하지 않으므로, `asChild`가 필요하다면 `Badge.Root`와 `Badge.Label`을 직접 조합하세요.
  - `prefix`에 `<IconHeartFill />` 같은 아이콘 요소를 바로 전달할 수 있습니다.
  - `actionProps`를 전달하면 고정된 정보 아이콘 버튼을 표시합니다. `aria-label`은 필수이며, `actionProps.render`로 이 버튼을 Help Bubble trigger 등에 연결할 수 있습니다. `prefix`와 함께 사용할 수 있습니다.
  - Badge에 기본으로 적용되던 최대 너비를 제거합니다. 한 줄 말줄임이 필요하다면 최대 너비를 직접 지정하세요.
- dcefde3: (BREAKING CHANGE: Date Picker와 Time Picker를 snippet으로 설치하고 import 경로를 바꿔야 합니다.) Date Picker와 Time Picker를 애플리케이션에서 수정할 수 있는 snippet으로 전환합니다.
  
  ```sh
  npx @seed-design/cli@latest add ui:date-picker ui:time-picker
  ```
  
  ```diff
  -import { DatePicker, TimePicker } from "@seed-design/react";
  +import { DatePicker } from "seed-design/ui/date-picker";
  +import { TimePicker } from "seed-design/ui/time-picker";
  ```
  
  - snippet은 `@seed-design/react`의 Date Picker 구성 요소를 조합해 완성된 UI를 제공하며, 컴포넌트와 컴포넌트 전용 props만 노출합니다.
  - `@seed-design/react`의 `DatePicker`는 완성된 컴포넌트가 아니라 `DatePicker.Root`, `DatePicker.Header`, `DatePicker.Calendar`, `DatePicker.Wheel`로 구성된 namespace로 바뀝니다. 일반적인 사용에서는 이 구성 요소 대신 snippet을 사용하세요.
  - Time Picker snippet이 사용하는 `useTimePicker`와 관련 타입을 `@seed-design/react`에서 제공합니다.
  - 날짜·시간 값 타입(`DatePickerDate`, `TimePickerValue`, `MinuteStep` 등)과 제약 조건 helper(`dateOnOrAfter` 등)는 계속 `@seed-design/react`에서 가져오세요.
  - Date Picker와 Time Picker snippet을 설치하면 의존 snippet인 `ui:wheel-picker`도 함께 설치됩니다.
  - Week Date Picker에서 제목을 누르면, 달력 자리 대신 제목에 붙은 popover 안에 작은(`small`) Wheel Picker를 표시합니다.
  - `WheelPicker.Root`에 포커스는 유지하면서 값 변경을 막는 `readOnly`와, Scroll Fog 크기를 지정하는 `scrollFogSize`를 추가합니다.
- fa3eb46: (BREAKING CHANGE: 프로젝트에 있는 `ui:alert-dialog`와 `ui:dialog` snippet을 다시 설치해야 합니다. `@seed-design/react`의 `Dialog`·`ContentDialog`나 `@seed-design/css`의 `recipes/dialog`·`recipes/content-dialog` 모듈, 클래스 이름, CSS 변수를 직접 사용한다면 새 이름으로 옮겨야 하며, 대부분 에러로 발견되지 않습니다.) `@seed-design/react`와 `@seed-design/css`에서 Alert Dialog와 Dialog의 이름을 snippet 이름에 맞춥니다.
  
  2.x에서는 `Dialog`라는 이름이 `@seed-design/react`와 snippet에서 서로 다른 컴포넌트를 가리켰습니다. `@seed-design/react`에서는 `Dialog`가 Alert Dialog를, `ContentDialog`가 Dialog를 가리켰고, snippet은 Alert Dialog를 `ui:alert-dialog`(`AlertDialogRoot` 등)로, Dialog를 `ui:dialog`(`DialogRoot` 등)로 제공했습니다.
  
  - `@seed-design/react`의 `Dialog`를 `AlertDialog`로, `ContentDialog`를 `Dialog`로 변경합니다. `DialogRoot`, `DialogRootProps` 같은 개별 export도 같은 규칙으로 바뀝니다.
  - `@seed-design/css/recipes/dialog`를 `@seed-design/css/recipes/alert-dialog`로, `@seed-design/css/recipes/content-dialog`를 `@seed-design/css/recipes/dialog`로 변경합니다. `dialog`, `dialogVariantMap` 같은 모듈 export와 CSS 파일(`recipes/dialog.css` 등)도 같은 규칙으로 바뀝니다.
  - 클래스 이름 `.seed-dialog__*`를 `.seed-alert-dialog__*`로, `.seed-content-dialog__*`를 `.seed-dialog__*`로 변경합니다.
  - CSS 변수 `--content-dialog-default-width`, `--content-dialog-default-max-width`, `--content-dialog-size-width`를 각각 `--dialog-default-width`, `--dialog-default-max-width`, `--dialog-size-width`로 변경합니다. 두 컴포넌트가 함께 사용하는 `--dialog-z-index`는 바뀌지 않습니다.
  - `AlertDialog.Root`의 기본값을 `role="alertdialog"`, `closeOnInteractOutside={false}`로 변경합니다. 2.x의 `Dialog.Root`는 두 값을 넘기지 않으면 `role="dialog"`로 렌더링되고 바깥을 누르면 닫혔습니다. `ui:alert-dialog` snippet의 `AlertDialogRoot`는 2.x에서도 두 값을 직접 넘기고 있었으므로, snippet으로 사용하는 Alert Dialog의 동작은 바뀌지 않습니다.
  - snippet이 export하는 이름(`AlertDialogRoot`, `DialogRoot` 등)은 바뀌지 않습니다.
  
  `@seed-design/react`의 `Dialog`, `@seed-design/css/recipes/dialog`, `.seed-dialog__*`는 3.0.0에도 같은 이름으로 남아 Alert Dialog가 아닌 Dialog를 가리킵니다. 타입 검사와 빌드가 통과해도 마이그레이션이 끝난 것이 아닙니다. 새 `Dialog`는 2.x `Dialog`의 하위 컴포넌트를 모두 제공하므로, 옮기지 않은 Alert Dialog 코드는 대부분 에러 없이 Dialog로 렌더링됩니다. `role`, `skipAnimation`처럼 Dialog에 없는 API를 쓰는 곳에서 나는 타입 에러는 해당 코드를 `AlertDialog`로 옮기라는 뜻이므로, prop을 지워서 해결하지 마세요. 옮길 때 다음을 지키세요. 사용처를 찾는 방법과 작업 후 확인 목록은 [SEED React 3 업그레이드 가이드](https://seed-design.io/react/updates/upgrade/v3)에 있습니다.
  
  - snippet을 import하는 코드는 수정하지 마세요. `@seed-design/react`의 이름 변경을 `DialogRoot` 같은 snippet의 이름에 적용하면 Dialog가 Alert Dialog로 바뀝니다.
  - `ui:alert-dialog` snippet이 있다면 반드시 다시 설치하세요. 2.x snippet은 `@seed-design/react`의 `Dialog`를 import하므로, 다시 설치하지 않으면 `role` 타입 에러가 나고 타입 검사 없이 빌드하면 snippet의 Alert Dialog가 Dialog로 렌더링됩니다. 이 에러를 `role`을 지워서 해결하지 마세요. `npx @seed-design/cli@latest add --on-diff backup ui:alert-dialog ui:dialog`로 다시 설치할 수 있습니다.
  - `@seed-design/react`, `@seed-design/css/recipes/*` 모듈, 클래스 이름을 직접 사용한다면, 바꾸기 전에 사용처마다 2.x 이름으로 Alert Dialog인지 Dialog인지 분류하세요. 일괄 치환한다면 Alert Dialog(`Dialog` → `AlertDialog`)를 모두 옮긴 뒤 Dialog(`ContentDialog` → `Dialog`)를 옮기세요. 순서를 바꾸면 `ContentDialog`에서 옮긴 `Dialog`까지 다시 `AlertDialog`로 바뀝니다.
  - 이름 변경은 2.x 코드에 한 번만 적용하세요. 일부를 이미 옮긴 코드에서는 남아 있는 `Dialog`가 어느 쪽인지 이름만으로 구분할 수 없습니다.
  - `@seed-design/react`의 `Dialog.Root`에 `role`이나 `closeOnInteractOutside`를 넘기지 않았다면, `AlertDialog.Root`로 옮긴 뒤 `role`이 `"alertdialog"`가 되고 바깥을 눌러도 닫히지 않습니다. 2.x의 동작을 유지해야 한다면 두 값을 명시하세요.
- 7985f08: (BREAKING CHANGE: `SidePanelBody`(`SidePanel.Body`)와 `ResponsiveSidePanelBody`(`ResponsiveSidePanel.Body`)에 전달하던 `height`, `minHeight`, `maxHeight`를 제거해야 합니다.) Side Panel 본문에서 높이 관련 prop을 제거합니다.
  
  - Side Panel 본문은 항상 헤더와 푸터를 제외한 남은 높이를 채우므로, 세 prop은 효과가 없거나 푸터를 패널 밖으로 밀어내거나 패널 중간에 띄웠습니다.
  - `ResponsiveSidePanelBody`에 전달한 높이는 Bottom Sheet로 렌더링될 때만 효과가 있었습니다. 같은 동작이 필요하면 `useResponsiveSidePanelContext()`의 `shouldUseBottomSheet`가 `true`일 때만 본문 안의 `Box`에 높이를 지정하세요.
- 44dd4ed: (BREAKING CHANGE: `@seed-design/react/primitive` import를 `@seed-design/react` 또는 독립 headless 패키지로 옮겨야 합니다. 이 경로를 import하는 `ui:attachment-display-field`, `ui:attachment-display-field-reorderable`, `ui:attachment-field`, `ui:attachment-field-reorderable`, `ui:chip`, `ui:list`, `ui:side-navigation` snippet과 `block:side-navigation-02`도 다시 설치해야 합니다.) `@seed-design/react/primitive` 경로를 제거하고, 사용자에게 필요한 API를 `@seed-design/react`에서 제공합니다.
  
  `@seed-design/react/primitive`는 SEED 컴포넌트가 내부에서 사용하는 headless 패키지를 그대로 다시 export하던 경로입니다.
  
  - `@seed-design/react`에 다음 API를 추가합니다.
    - `Switch.Root.Primitive`, `RadioGroupField.Root.Primitive`: SEED 레이아웃 스타일 없이 선택·키보드·폼 동작을 제공합니다. 기존 `Checkbox.Root.Primitive`, `RadioGroup.Item.Primitive`와 함께 쓸 수 있도록 `Checkbox.RootPrimitiveProps`, `RadioGroup.ItemPrimitiveProps`, `Switch.RootPrimitiveProps`, `RadioGroupField.RootPrimitiveProps` 타입도 추가합니다.
    - `List.CheckItem`, `List.RadioItem`, `List.SwitchItem`, `List.RadioRoot`와 각 Props 타입
    - `useAttachmentDisplayContext`, `useAttachmentInputContext`, `useSideNavigationContext`와 `AttachmentDisplayContextValue`, `AttachmentInputContextValue`, `SideNavigationContextValue` 타입
    - `AttachmentDisplayItemEntry`, `AttachmentDisplayItemStatusDetails`, `AttachmentInputFileEntry`, `AttachmentInputFileStatusDetails` 타입
    - `usePagination`, `useTablePagination`과 `PaginationChangeDetails`, `PaginationChangeReason`, `PaginationVisibleItemCount`, `TablePaginationChangeDetails`, `TablePaginationChangeReason`, `TablePaginationValue`, `UsePaginationProps`, `UseTablePaginationProps` 타입
  
  **마이그레이션**
  
  | 기존 `@seed-design/react/primitive` export | 변경할 `@seed-design/react` export |
  | --- | --- |
  | `Checkbox.Root` / `Checkbox.RootProps` | `Checkbox.Root.Primitive` / `Checkbox.RootPrimitiveProps` |
  | `RadioGroup.Item` / `RadioGroup.ItemProps` | `RadioGroup.Item.Primitive` / `RadioGroup.ItemPrimitiveProps` |
  | `RadioGroup.Root` / `RadioGroup.RootProps` | `RadioGroupField.Root.Primitive` / `RadioGroupField.RootPrimitiveProps`. `ListRadioItem`을 감싸는 용도였다면 `List.RadioRoot` / `List.RadioRootProps` |
  | `Switch.Root` / `Switch.RootProps` | `Switch.Root.Primitive` / `Switch.RootPrimitiveProps` |
  | `Checkbox.HiddenInput`, `RadioGroup.ItemHiddenInput`, `Switch.HiddenInput` | 같은 이름 |
  | `DisplayItemEntry`, `DisplayItemStatusDetails` | `AttachmentDisplayItemEntry`, `AttachmentDisplayItemStatusDetails` |
  | `FileEntry`, `FileStatusDetails` | `AttachmentInputFileEntry`, `AttachmentInputFileStatusDetails` |
  | `useFileUploadContext` / `UseFileUploadContext`, `UseFileUploadReturn` | `useAttachmentInputContext` / `AttachmentInputContextValue` |
  | `useAttachmentDisplayContext` / `UseAttachmentDisplayContext`, `UseAttachmentDisplayReturn` | `useAttachmentDisplayContext` / `AttachmentDisplayContextValue` |
  | `useSideNavigationContext` / `UseSideNavigationContext` | `useSideNavigationContext` / `SideNavigationContextValue` |
  | `useSnackbarContext`, `UseSnackbarContext`, `CreateSnackbarOptions`, `pullToRefreshPreventPull`, `tabsCarouselPreventDrag` | 같은 이름 |
  
  표에 없는 export는 이름을 유지한 채 원래 headless 패키지(`@seed-design/react-dialog`, `@seed-design/react-popover`, `@seed-design/react-tabs` 등)를 의존성에 추가하고 import 경로를 바꾸세요. `@seed-design/react`의 `Dialog`, `Tabs`, `Slider`처럼 이름이 같은 export는 SEED 스타일이 적용된 다른 컴포넌트이므로, import 경로만 `@seed-design/react`로 바꾸지 마세요. Avatar는 `@seed-design/react-image`로 옮기세요. 자세한 내용은 [SEED React 3 업그레이드 가이드](https://seed-design.io/react/updates/upgrade/v3)를 참고하세요.
- 9fead6a: (BREAKING CHANGE: 아래 prop을 사용 중이라면 삭제해야 합니다.) 동작에 영향을 주지 않던 다음 prop을 제거합니다.
  
  - `BottomSheet.Root`의 `nested`
  - `ResponsiveDialog.Root`의 `bottomSheetRootProps.nested`
  - `ResponsiveSidePanel.Root`의 `bottomSheetRootProps.nested`
  
  대체 prop은 필요하지 않습니다.
- 474fa4a: (BREAKING CHANGE: 아래 컴포넌트의 root 요소에서 직계 자식을 가리키는 선택자나 자식 노드를 직접 참조하는 코드가 있다면 `.seed-content-scale` 박스를 거치도록 수정해야 합니다.) 누르는 동안 배경은 그대로 두고 콘텐츠만 줄어드는 Content Scale을 적용합니다.
  
  - `Accordion.Trigger`, `Menu.Item`, `NavigationMenu.Item`, `SwipeableMenuSheet.Item`, `MenuSheet.Item`, `PageBanner.Root`, `SegmentedControl.Item`, `CheckSelectBox.Root`, `RadioSelectBox.Item`, `Select.Trigger`, `Select.Item`의 root 요소 안에 콘텐츠를 감싸는 `<span class="seed-content-scale">`이 추가됩니다.
  - `asChild`로 넘긴 자식 컴포넌트는 박스로 감싸진 children을 받습니다. children을 렌더하지 않는 자식 컴포넌트에서는 콘텐츠가 줄어들지 않습니다.
  - `PageBanner.Root`는 root가 `button`일 때만 콘텐츠가 줄어듭니다.
  - 커스텀 컴포넌트에 Content Scale을 적용할 수 있도록 `ContentScale` 컴포넌트를 `@seed-design/react`에서 제공합니다.
- 3e9e05d: (BREAKING CHANGE: `@seed-design/react/primitive`에서 가져오던 `Avatar`·`useAvatarContext` 등 headless Avatar API를 `@seed-design/react-image`의 `Image`·`useImageContext`로 교체해야 합니다.) `@seed-design/react`가 더 이상 deprecated된 `@seed-design/react-avatar`에 의존하지 않으며, `@seed-design/react-avatar`의 배포를 중단합니다.
  
  `@seed-design/react/primitive`에서 `Avatar` namespace, `AvatarRoot`, `AvatarImage`, `AvatarFallback`, `useAvatarContext`와 관련 Props·Context 타입을 제거합니다. `@seed-design/react`의 스타일이 적용된 `Avatar`는 이미 `@seed-design/react-image`를 사용하므로 그대로 동작합니다.
  
  **마이그레이션**
  
  ```diff
  - import { Avatar, useAvatarContext } from "@seed-design/react/primitive";
  + import { Image, useImageContext } from "@seed-design/react-image";
  ```
  
  | 기존 | 대체 |
  | --- | --- |
  | `AvatarRoot` / `AvatarImage` / `AvatarFallback` | `Image.Root` / `Image.Content` / `Image.Fallback` |
  | `Avatar.Root` / `Avatar.Image` / `Avatar.Fallback` | `Image.Root` / `Image.Content` / `Image.Fallback` |
  | `AvatarRootProps` / `AvatarImageProps` / `AvatarFallbackProps` | `Image.RootProps` / `Image.ContentProps` / `Image.FallbackProps` |
  | `useAvatarContext` / `UseAvatarContext` | `useImageContext` / `UseImageContext` |
  | Context의 `getImageProps({ src, onLoad, onError })` | `getContentProps({ src, srcSet })`와 `setSrc(src, srcSet)`, `handleLoad()`, `handleError()` |
  
  `getImageProps`는 이미지 주소 등록과 load·error 처리를 함께 맡았지만, `getContentProps`는 `img` 요소의 props만 반환합니다. Context로 `img`를 직접 렌더한다면 `src`·`srcSet`이 바뀔 때 `setSrc(src, srcSet)`를 호출하고, `img`의 `onLoad`·`onError`에서 `handleLoad()`·`handleError()`를 호출하세요. `Image.Content`를 사용하면 이 처리가 자동으로 적용됩니다.
  
  직접 import하는 프로젝트에는 `@seed-design/react-image`를 의존성으로 추가하세요. `@seed-design/react-avatar`를 직접 사용하던 프로젝트도 같은 대체 API로 옮기세요.
- 15b9ec5: (BREAKING CHANGE: 제거된 컴포넌트와 snippet을 대체 컴포넌트로 교체해야 합니다.) deprecated 컴포넌트를 제거합니다. 대체 컴포넌트는 [Deprecations](https://seed-design.io/docs/migration/deprecations) 문서의 제거 완료 히스토리를 참고하세요.
  
  - `ActionChip`, `ControlChip`, `ActionSheet`, `ExtendedActionSheet`, `Fab`, `ExtendedFab`, `InlineBanner`, `LinkContent`, `Inline`, `Columns`, `Column`, `Stack`과 각 컴포넌트의 하위 컴포넌트·Props 타입을 제거합니다.
  - 제거된 컴포넌트를 사용하던 `ui:action-sheet`, `ui:extended-action-sheet`, `ui:control-chip`, `ui:inline-banner` snippet도 제거되었습니다. 각각 `ui:swipeable-menu-sheet`, `ui:swipeable-menu-sheet`, `ui:chip`, `ui:page-banner`로 교체하세요.

### Minor Changes

- 78f0bc1: Help Bubble의 포커스 관리와 닫힘 동작을 개선합니다.
  
  - 열릴 때 포커스를 Help Bubble 안으로 옮기지 않는 기본 동작은 그대로입니다. `autoFocus`를 지정하면 열릴 때 Help Bubble 안으로 포커스를 옮기며, `role="dialog"` 요소의 접근성 권장 사항에 맞는 방식입니다.
  - Help Bubble 안에 포커스가 있는 상태에서 닫히면 포커스를 trigger로 되돌립니다.
  - `closeOnInteractOutside={false}`인 경우를 제외하고, Help Bubble 안의 요소에서 Help Bubble 밖의 요소로 포커스를 옮기면 Help Bubble이 닫힙니다.
  - Bottom Sheet, Dialog 등 다른 레이어 안에서 연 Help Bubble을 Escape 키나 바깥 영역을 눌러 닫을 때, 바깥 레이어까지 함께 닫히던 문제를 수정합니다.
  - `HelpBubble.Title`과 `HelpBubble.Description`을 Help Bubble의 접근성 이름과 설명으로 연결합니다. `role="dialog"`와 접근성 속성은 Positioner가 아닌 Content 요소(`.seed-help-bubble__content`)에 붙습니다.
  - `@seed-design/react/primitive`에서 `Popover`를 가져와 직접 사용했다면, `@seed-design/react-popover`에서 가져오도록 import를 바꾸고 `@seed-design/react-popover` 변경사항에 따라 `Popover.Positioner` 안의 내용을 `Popover.Content`로 감싸세요.
- 78f0bc1: Popover 컴포넌트를 추가합니다. `npx @seed-design/cli@latest add ui:popover`로 설치할 수 있습니다.

### Patch Changes

- 474fa4a: `CheckSelectBox.Root`와 `RadioSelectBox.Item`에 `asChild`로 요소를 전달해도 그 요소가 컴포넌트의 root로 렌더링되지 않고, 컴포넌트의 스타일과 `ref`가 전달되지 않던 문제를 수정합니다. `footerVisibility="always"`를 지정한 경우에만 정상 동작했습니다.
- Updated dependencies [19ecbd6]
- Updated dependencies [19ecbd6]
- Updated dependencies [d3edadf]
- Updated dependencies [19ecbd6]
- Updated dependencies [5e34f78]
- Updated dependencies [78f0bc1]
- Updated dependencies [fa3eb46]
- Updated dependencies [19ecbd6]
- Updated dependencies [8c70df1]
- Updated dependencies [66c3bd9]
- Updated dependencies [4af22a0]
- Updated dependencies [78f0bc1]
- Updated dependencies [ebdc295]
- Updated dependencies [dcefde3]
- Updated dependencies [19ecbd6]
- Updated dependencies [19ecbd6]
- Updated dependencies [474fa4a]
- Updated dependencies [66c3bd9]
- Updated dependencies [19ecbd6]
  - @seed-design/css@3.0.0
  - @seed-design/react-popover@3.0.0
  - @seed-design/react-drawer@3.0.0
  - @seed-design/react-date-picker@1.3.0
  - @seed-design/react-scale-feedback@2.0.0
  - @seed-design/react-primitive@2.0.2

## 2.6.0

### Minor Changes

- f43cedd: `Box`의 `pl`, `pr`과 `bleed` 계열 속성(`bleed`, `bleedX`, `bleedY`, `bleedTop`, `bleedRight`, `bleedBottom`, `bleedLeft`)에 `"safeArea"` 값을 지정할 수 있습니다.

### Patch Changes

- Updated dependencies [f43cedd]
- Updated dependencies [ba7cfa8]
- Updated dependencies [cb4c4a1]
  - @seed-design/css@2.9.0

## 2.5.1

### Patch Changes

- 2c79160: `AppScreen`, Dialog처럼 포커스를 가두는 레이어 안에서 Menu, Select, Navigation Menu를 연 채 Tab 키로 트리거 밖으로 이동하면, 포커스가 이동할 요소 대신 레이어 컨테이너로 가던 문제를 수정합니다.
- fa78a55: `AppScreen`, Dialog처럼 포커스를 가두는 레이어 안에서 Navigation Menu를 키보드로 열면, 포커스가 flyout 항목으로 들어가지 못하고 트리거로 되돌아가던 문제를 수정합니다.
- 74ca93d: 다음 prop을 deprecated로 표시합니다.
  
  - `BottomSheet.Root`의 `nested`
  - `ResponsiveDialog.Root`의 `bottomSheetRootProps.nested`
  - `ResponsiveSidePanel.Root`의 `bottomSheetRootProps.nested`
  
  모두 동작에 영향을 주지 않으므로 대체 prop 없이 삭제할 수 있으며, 다음 메이저 버전에서 제거할 예정입니다.
- f1c5545: Menu, NavigationMenu, Select 사용 시, placement가 `left`/`right` 계열일 때 transform origin이 trigger와 맞닿은 모서리를 가리키도록 변경합니다. 이전에는 가로축이 `center`로 남고, `start`/`end` 정렬이 세로축 대신 가로축에 반영됐습니다.
- Updated dependencies [2c79160]
- Updated dependencies [fa78a55]
- Updated dependencies [6eacd9b]
- Updated dependencies [f1c5545]
  - @seed-design/react-menu@2.0.3
  - @seed-design/react-navigation-menu@2.0.2
  - @seed-design/react-select@1.0.2
  - @seed-design/react-drawer@2.0.7

## 2.5.0

### Minor Changes

- fa699aa: Skeleton의 height에 line-height 토큰을 지원합니다.
  height="lineHeight.t4"처럼 지정해 글자 크기 설정에 맞춰 높이를 조절할 수 있습니다.

## 2.4.2

### Patch Changes

- b956124: `SidePanelBody`와 `ResponsiveSidePanelBody`의 `height`, `minHeight`, `maxHeight` prop을 deprecated 처리합니다. 세 prop은 SEED React 3.0.0에서 제거됩니다.

  - Side Panel 본문은 항상 헤더와 푸터를 제외한 남은 높이를 채우므로, 세 prop은 효과가 없거나 푸터 위치를 깨뜨립니다.
  - Bottom Sheet로 렌더링되는 `ResponsiveSidePanelBody`에서 본문 높이를 지정해야 한다면, 본문 안에 `Box`를 두고 높이를 지정하세요.

## 2.4.1

### Patch Changes

- 7027b5f: Scale Feedback에 필요한 React 유틸리티를 `@seed-design/react-scale-feedback` 패키지로 분리합니다.

  - `@seed-design/react`에 의존하지 않는 패키지에서도 Scale Feedback을 적용할 수 있습니다.
  - 새 패키지에서 `useScaleFeedback`과 `ScaleFeedback`을 가져올 수 있습니다.
  - `@seed-design/react`의 기존 export는 그대로 유지되므로 코드를 고칠 필요가 없습니다.

- 1d422ea: `@seed-design/css`의 peer 버전 하한을 `^2.6.0`으로 올립니다.
- Updated dependencies [7027b5f]
  - @seed-design/react-scale-feedback@1.0.0

## 2.4.0

### Minor Changes

- e5e557b: `ContinuousDatePicker`의 노출 범위를 월 단위로 제한할 수 있습니다.

  - `monthRange`로 처음과 마지막 노출 월을 지정할 수 있습니다.
  - `monthRange`를 생략하면 기존처럼 `yearRange`의 시작 연도 1월부터 종료 연도 12월까지 노출합니다.
  - 날짜별 선택 가능 여부는 기존 `constraints`와 함께 설정할 수 있습니다.

- f441552: Wheel Picker 컴포넌트를 추가합니다.

  - `@seed-design/react`에서 `WheelPicker.Root`와 `WheelPicker.Column`을 가져와 여러 선택 열을 직접 구성할 수 있습니다.
  - 항목 높이는 44px, 표시 항목 수는 5개를 기본값으로 사용합니다.
  - 여러 열을 각 항목의 내용 너비에 맞추고, Time Picker와 같은 기준으로 가운데에 모아 배치합니다.
  - `onIndexChange`로 사용자가 지나간 각 항목을 감지해 햅틱 등을 제공할 수 있습니다.
  - 사용자 조작 중에는 외부 `value` 변경이 스크롤 위치를 덮어쓰지 않습니다.

  ```tsx
  import { WheelPicker } from "@seed-design/react";

  <WheelPicker.Root>
    <WheelPicker.Column
      aria-label="연도"
      value={year}
      onValueChange={setYear}
      onIndexChange={(index, value) => {
        // 항목별 햅틱 처리
      }}
      options={yearOptions}
    />
  </WheelPicker.Root>;
  ```

  `npx @seed-design/cli@latest add ui:wheel-picker`로 배열 기반 Registry API를 설치할 수 있습니다.

  ```tsx
  import { WheelPicker } from "seed-design/ui/wheel-picker";

  <WheelPicker aria-label="날짜 선택" columns={columns} />;
  ```

- 568f04c: 눌렀을 때 요소가 줄어드는 Scale Feedback을 일부 컴포넌트에 적용합니다.

  - Action Button에만 있던 축소 피드백이 Callout, Page Banner, Chip, Tab, Checkmark, Radiomark, Switchmark, Toggle Button, Reaction Button, Quantity Picker, Attachment Input 등 눌리는 요소 전반으로 확대됩니다.
  - Callout Close Button과 Page Banner Close Button에 축소 피드백과 함께 색상 피드백을 추가합니다.
  - 축소 배율을 요소의 렌더된 크기로부터 계산하여 작은 아이콘 버튼과 화면 양끝을 채우는 버튼이 시각적으로 동일한 정도로 눌린 느낌이 들도록 합니다.
  - CSS `transform` 및 `scale` 속성이나 motion 등 외부 라이브러리로 비슷한 스타일을 적용하고 있던 경우 제거를 권장합니다.

  직접 만든 React 컴포넌트에 동일한 효과를 적용할 수 있도록 `ScaleFeedback` 유틸리티 컴포넌트를 제공합니다. 자세한 내용은 [Scale Feedback](https://seed-design.io/react/components/concepts/scale-feedback) 문서를 참고합니다.

### Patch Changes

- Updated dependencies [e5e557b]
- Updated dependencies [f441552]
- Updated dependencies [8f3555b]
  - @seed-design/react-date-picker@1.2.0
  - @seed-design/react-wheel-picker@1.1.0
  - @seed-design/react-pull-to-refresh@2.1.0

## 2.3.0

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

### Patch Changes

- 80e0e33: `unicode-segmenter` 의존성 버전을 업데이트하여 자모 개수 계산 속도를 개선합니다.
- Updated dependencies [ebb4eae]
- Updated dependencies [ebb4eae]
  - @seed-design/react-date-picker@1.1.0
  - @seed-design/react-drawer@2.0.6

## 2.2.2

### Patch Changes

- 225496c: `@seed-design/react-drawer@2.0.3`, `@seed-design/css@2.3.1`에서 추가된 키보드 리포지션 애니메이션과 높이 보정 동작을 제거합니다.
- Updated dependencies [225496c]
  - @seed-design/react-drawer@2.0.5

## 2.2.1

### Patch Changes

- 4e5fe66: `@seed-design/react-dismissible-layer`의 최소 요구 버전을 올려 Chrome 92 / iOS Safari 15.4 이전 버전에서 시트나 다이얼로그를 열 때 발생하던 `TypeError: layers.at is not a function` 크래시 수정이 반드시 설치되도록 합니다.
- Updated dependencies [4e5fe66]
  - @seed-design/react-dialog@2.0.3
  - @seed-design/react-drawer@2.0.4
  - @seed-design/react-menu@2.0.2
  - @seed-design/react-select@1.0.1

## 2.2.0

### Minor Changes

- c9acaa6: Time Picker와 Date Picker에서 재사용할 수 있는 Wheel Picker 기반을 추가합니다.

  - 스크롤과 키보드로 값을 선택할 수 있는 headless Wheel Picker를 제공합니다.
  - React 컴포넌트 내부에서 Scroll Fog와 Selection Indicator를 조합할 수 있는 기반을 추가합니다.

- c9acaa6: Quantity Picker에 부모 Flex 레이아웃의 여유 공간을 채우는 `layout="fill"` 옵션을 추가합니다.

  - 기본값 `layout="hug"`는 기존 크기를 유지합니다.
  - `layout="fill"`에서는 양쪽 버튼 크기를 유지하고 Value Display 영역만 늘어납니다.

- c9acaa6: `DatePicker` 컴포넌트를 추가합니다.

  - Single, Range, Multiple 선택 모드를 지원합니다.
  - Month, Two Months, Week, Continuous 레이아웃을 각각 `DatePicker`, `TwoMonthDatePicker`, `WeekDatePicker`, `ContinuousDatePicker`로 제공합니다.
  - 날짜 constraints와 예약·가격 표시를 위한 `renderDateCellSupplement`, 내부 콘텐츠 전체를 교체하는 `renderDateCellContent`를 제공합니다.
  - `actionsRef`를 통해 특정 날짜로 이동하거나 날짜 셀에 포커스할 수 있습니다.
  - locale 기반 달력, 키보드·스크린 리더 접근성, Wheel Picker를 이용한 월·연도 이동을 지원합니다.

- c9acaa6: `TimePicker` 컴포넌트를 추가합니다.

  - 12시간제 시간 선택 UI와 locale에 따른 컬럼 순서를 지원합니다.
  - `minuteStep`으로 선택 가능한 분 간격을 설정할 수 있습니다.

### Patch Changes

- Updated dependencies [c9acaa6]
- Updated dependencies [c9acaa6]
- Updated dependencies [c9acaa6]
  - @seed-design/react-wheel-picker@1.0.0
  - @seed-design/react-date-picker@1.0.0
  - @seed-design/react-time-picker@1.0.0

## 2.1.1

### Patch Changes

- f9456d6: ImageFrame과 Avatar가 로딩 중에 이미지를 숨기지 않습니다.

  - `loading="lazy"` 이미지가 화면에 들어와도 끝내 로드되지 않던 문제를 수정합니다.
  - 이미지가 LCP 요소일 때 측정값이 실제 도착 시각으로 잡힙니다. `loading="eager"`에도 해당됩니다.
  - `src` 없이 `srcSet`만 지정한 반응형 이미지를 지원합니다.

  로딩 중 플레이스홀더가 보이고 완료 시 이미지가 보이는 동작은 그대로입니다. 다만 로딩 중에는 이미지가 화면에 남아 있으므로, 스크린리더가 플레이스홀더와 함께 이미지의 `alt`도 읽습니다.

- Updated dependencies [bd5eda2]
- Updated dependencies [3d5ecf4]
- Updated dependencies [f9456d6]
  - @seed-design/react-pull-to-refresh@2.0.2
  - @seed-design/react-drawer@2.0.3
  - @seed-design/react-image@1.1.0

## 2.1.0

### Minor Changes

- 4dad2e9: 트리거를 눌러 열리는 목록에서 값을 선택하는 Select 컴포넌트를 추가합니다.

  - `multiple`로 다중 선택을, `SelectGroup`으로 옵션 그룹과 그룹 라벨을 지원합니다.
  - 키보드 탐색을 지원하며, `size`·`disabled`·`readOnly`·`invalid` 상태를 제공합니다.
  - `label`, `description`, `errorMessage`로 Field와 연동되고, `name`으로 폼 제출 값의 키를 지정합니다.

  ```tsx
  <SelectRoot label="과일" defaultValue={["apple"]} name="fruit">
    <SelectTrigger placeholder="과일을 선택하세요" />
    <SelectContent>
      <SelectGroup>
        <SelectItem value="apple" label="사과" />
        <SelectItem value="banana" label="바나나" />
      </SelectGroup>
    </SelectContent>
  </SelectRoot>
  ```

- dbad313: Select, QuantityPicker, Dialog의 스타일을 사용할 수 있도록 `@seed-design/react`의 `@seed-design/css` peerDependency의 floor를 `^2.0.0`에서 `^2.3.0`으로 올립니다.
- 6ba7292: 기존 Alert Dialog와 별개로, 범용 Dialog와 ResponsiveDialog를 추가합니다.

  - `Dialog`: `medium`, `large` size를 지원하며, 본문이 길면 Body가 스크롤되고 상단에 divider와 하단 fade가 나타납니다.
  - `ResponsiveDialog`: `md` 이상에서는 Dialog로, 그 아래에서는 Bottom Sheet로 렌더링합니다.
  - `ui:dialog`, `ui:responsive-dialog` snippet으로 설치할 수 있습니다.

  ```tsx
  <DialogRoot size="medium">
    <DialogTrigger asChild>
      <ActionButton>열기</ActionButton>
    </DialogTrigger>
    <DialogContent title="제목" description="설명">
      <DialogBody>{/* ... */}</DialogBody>
      <DialogFooter>
        <HStack gap="x2" justify="flex-end">
          <DialogAction variant="neutralWeak">취소</DialogAction>
          <DialogAction variant="neutralSolid">확인</DialogAction>
        </HStack>
      </DialogFooter>
    </DialogContent>
  </DialogRoot>
  ```

- 19f07f5: QuantityPicker 컴포넌트를 추가합니다.

  - 지정한 최소·최대 수량 범위에서 값을 증감할 수 있으며, 최소 수량에서 제거 동작을 지원합니다.
  - `size`, `disabled`, `readOnly`, `invalid`, 증감 중 loading 상태를 지원합니다.
  - 폼 제출에 사용할 수 있는 `QuantityPicker.HiddenInput`을 제공합니다.
  - `ui:quantity-picker` snippet으로 설치할 수 있으며, `@seed-design/css@^2.3.0`을 사용합니다.

  ```tsx
  <QuantityPicker.Root min={0} max={99} defaultValue={1}>
    <QuantityPicker.DecrementButton icon={<IconMinusLine />} />
    <QuantityPicker.ValueDisplay />
    <QuantityPicker.IncrementButton icon={<IconPlusLine />} />
    <QuantityPicker.HiddenInput name="quantity" />
  </QuantityPicker.Root>
  ```

### Patch Changes

- Updated dependencies [4dad2e9]
- Updated dependencies [19f07f5]
  - @seed-design/dom-utils@2.1.0
  - @seed-design/react-select@1.0.0
  - @seed-design/react-quantity-picker@1.0.0

## 2.0.5

### Patch Changes

- 26c8fac: `DialogActionProps`가 `DialogAction`이 실제로 받는 props를 나타내도록 수정합니다. `type`, `disabled`, `form`, `value` 등 button 전용 속성이 포함됩니다.
- 270c93d: 라이선스를 Apache-2.0으로 명시했습니다. 기존에는 `license` 필드가 비어 있어 저장소 루트의 Apache License 2.0과 일치하지 않았고, 배포물에 `LICENSE`와 `NOTICE`가 포함되지 않아 이용 조건을 확인할 수 없었습니다.

  당근 로고를 비롯한 브랜드 리소스는 별도 가이드라인을 따르며, 당근을 사칭하거나 당근 서비스와 관련이 있는 것처럼 오인하게 하는 사용은 허용되지 않습니다. 자세한 내용은 `NOTICE` 파일을 참고해주세요.

- Updated dependencies [270c93d]
- Updated dependencies [fb6f9c4]
  - @seed-design/dom-utils@2.0.1
  - @seed-design/react-accordion@1.0.1
  - @seed-design/react-attachment-display@1.0.1
  - @seed-design/react-avatar@2.0.1
  - @seed-design/react-checkbox@2.0.1
  - @seed-design/react-collapsible@1.0.1
  - @seed-design/react-dialog@2.0.2
  - @seed-design/react-drawer@2.0.2
  - @seed-design/react-field@2.0.1
  - @seed-design/react-field-button@2.0.1
  - @seed-design/react-fieldset@1.0.1
  - @seed-design/react-file-upload@1.0.1
  - @seed-design/react-image@1.0.1
  - @seed-design/react-menu@2.0.1
  - @seed-design/react-middle-truncate@1.0.1
  - @seed-design/react-navigation-menu@2.0.1
  - @seed-design/react-popover@2.0.1
  - @seed-design/react-portal@2.0.1
  - @seed-design/react-primitive@2.0.1
  - @seed-design/react-progress@2.0.1
  - @seed-design/react-pull-to-refresh@2.0.1
  - @seed-design/react-radio-group@2.0.1
  - @seed-design/react-segmented-control@2.0.2
  - @seed-design/react-side-navigation@1.0.1
  - @seed-design/react-slider@2.0.1
  - @seed-design/react-snackbar@2.0.1
  - @seed-design/react-switch@2.0.1
  - @seed-design/react-tabs@2.0.1
  - @seed-design/react-text-field@2.0.1
  - @seed-design/react-toggle@2.0.1
  - @seed-design/react-tooltip@1.0.1

## 2.0.4

### Patch Changes

- 001f539: `DialogRoot` 등 컴포넌트에 `undefined` prop을 전달했을 때 각 컴포넌트의 기본값이 적용되지 않는 문제를 수정합니다.

## 2.0.3

### Patch Changes

- fb4459e: `DialogTitle`/`DialogDescription`을 시맨틱 요소(`h2`/`p`)로 렌더하고, 렌더된 경우 `DialogContent`에 `aria-labelledby`/`aria-describedby`로 연결되도록 수정합니다.
- Updated dependencies [34586b6]
- Updated dependencies [34586b6]
- Updated dependencies [73cd380]
- Updated dependencies [1d3e8c6]
- Updated dependencies [176ff81]
  - @seed-design/react-navigation-menu@2.0.0
  - @seed-design/react-dialog@2.0.1
  - @seed-design/react-menu@2.0.0
  - @seed-design/react-drawer@2.0.1
  - @seed-design/react-segmented-control@2.0.1

## 2.0.2

### Patch Changes

- d71f402: 구형 iOS Safari(16.4 미만)에서 중첩된 `Box` 및 일부 컴포넌트가 상위 요소의 레이아웃 값을 잘못 상속하던 문제를 수정합니다.

  - 값을 지정하지 않은 자식 `Box`가 상위의 `width`, `height`, `gap`, `margin` 등을 물려받아 의도와 다르게 렌더링되던 문제를 해결합니다. 모던 브라우저의 동작에는 변화가 없습니다.
  - `SidePanel`, `BottomSheet`, `Skeleton`, `HelpBubble`에서도 동일한 상속 문제를 바로잡습니다.
  - `bleed`를 지정한 요소가 구형 Safari에서도 정상 동작하도록 개선합니다.

## 2.0.1

### Patch Changes

- e97a89c: `@seed-design/react`에서 `@seed-design/css/vars/component` 의존을 제거하여 ImageFrame `offsetX` `offsetY` 및 ScrollFog `size`의 기본값을 기존과 동일한 값으로 하드코딩합니다.
- 7224b94: ImageFrameReactionButton root에 반투명 배경색과 그림자를 추가하여 밝은 이미지 위에서의 가시성을 개선합니다.

## 2.0.0

### Major Changes

- 4ad24cc: Box, Flex, Grid, VStack, HStack 등 레이아웃 컴포넌트에 margin 관련 프로퍼티를 추가합니다.

  - `margin`/`m`, `marginX`/`mx`, `marginY`/`my`, `marginTop`/`mt`, `marginRight`/`mr`, `marginBottom`/`mb`, `marginLeft`/`ml`
  - `"auto"` 리터럴 및 breakpoint 기반 반응형 스타일링을 지원합니다.
  - `margin*`과 `bleed*`를 동시에 사용할 수 없도록 타입 레벨 제약(discriminated union)을 추가합니다.
    - @seed-design/react를 통해 제공되는 다음 인터페이스가 `interface`에서 `type`으로 전환됩니다.
      - `BoxProps`, `FlexProps`, `GridProps`, `StackProps`, `VStackProps`, `HStackProps`, `ArticleProps`, `AspectRatioProps`, `ColumnsProps`, `ColumnProps`, `GridItemProps`, `ImageFrameProps`, `InlineProps`, `ResponsivePairProps`.
    - 위 인터페이스를 `extend`하는 타입은 `type X = BoxProps & {...}`처럼 전환할 수 있습니다.

  Box, Flex, Grid, VStack, HStack 등 레이아웃 컴포넌트에 4개 방향 모두에 negative margin을 적용하는 `bleed` 프로퍼티를 추가합니다.

- 555525a: Attachment Field 관련 컴포넌트를 추가합니다.

  - Attachment Field: 파일을 선택하거나 드래그 앤 드롭으로 직접 업로드할 때 사용합니다.
  - Attachment Display Field: 외부 소스에서 URL로 제공된 미디어를 표시·관리할 때 사용합니다.

- 029d052: Help Bubble Tooltip 컴포넌트를 추가합니다.
- 54a2ff8: Layout 컴포넌트를 추가합니다.
- 69e3b97: Menu 컴포넌트를 추가합니다.

  Drawer를 연 뒤 Drawer 뒤 요소에 포커스가 남아 있는 문제를 수정합니다. Drawer가 열리는 경우 `Drawer.Content`에 자동으로 포커스가 이동합니다.

  - `Drawer.RootProps`의 `autoFocus` 기본값을 `false`에서 `true`로 변경합니다.
  - 스크린 리더가 `modal=true` (기본값)인 Dialog 및 Drawer 뒤 요소를 읽을 수 있는 문제를 수정합니다.

  Dialog(AlertDialog, MenuSheet)와 Drawer(BottomSheet)를 `@radix-ui/react-dismissable-layer`에서 자체 `useDismissibleLayer` 훅 기반으로 리팩터링하고 불필요하게 외부로 노출되던 내부 옵션들을 제거합니다.

  - `DialogRoot` 및 `DrawerRoot`의 `onOpenChange` 두 번째 인자 `details.reason`이 `interactOutside`인 경우 `details.event`의 타입을 `PointerEvent | FocusEvent`에서 `PointerEvent | TouchEvent | FocusEvent`로 변경합니다.
  - `DialogRoot` 및 `DrawerRoot` 두 번째 인자 `details`의 `reason`으로 `cascadeDismiss`를 추가합니다. 두 개 이상의 오버레이 컴포넌트를 표시한 상황에서 하위 컴포넌트가 dismiss되는 경우 상위 컴포넌트는 `cascadeDismiss`와 함께 `onOpenChange`가 호출됩니다.
  - `@seed-design/react` 패키지에서 `@radix-ui/react-dialog` 의존성을 제거합니다.

- 2abd3ed: Side Navigation에서 내부적으로 사용되는 `NavigationMenu` 컴포넌트를 추가합니다.
- 9369ff9: Breakpoint 기반 반응형 스타일링을 지원합니다.

  - Box, Flex, Grid, VStack 등 유틸리티 컴포넌트의 레이아웃 관련 프로퍼티에 breakpoint 기반 반응형 객체를 사용할 수 있습니다.

  ```tsx
  <Box padding={{ base: "x3", md: "x6" }} />
  <Grid columns={{ base: 1, md: 2, lg: 4 }} gap="x4" />
  ```

  - `@seed-design/react`에서 `useBreakpoint` 훅과 `useBreakpointValue` 훅을 제공합니다.
    - `useBreakpoint()` — 현재 활성 breakpoint 이름을 반환합니다. (`"base"` | `"sm"` | `"md"` | `"lg"` | `"xl"`)
    - `useBreakpointValue(values)` — 반응형 객체에서 현재 breakpoint에 해당하는 값을 반환합니다.

  ```tsx
  const actionButtonProps = useBreakpointValue<ActionButtonProps>({
    base: { variant: "neutralWeak" },
    lg: { variant: "brandSolid" },
  });
  ```

  `<Grid display="none">`으로 Grid를 숨길 수 없던 문제를 수정합니다.

- 4839a64: `selectBoxCheckmark` recipe의 생성 클래스명과 import 경로를 다른 recipe와 동일하게 kebab-case로 정정합니다.

  - 클래스명: `seed-selectBoxCheckmark__*` → `seed-select-box-checkmark__*`
  - import 경로: `@seed-design/css/recipes/selectBoxCheckmark` → `@seed-design/css/recipes/select-box-checkmark`

- 60d1a82: 1.2에서 deprecate된 옵션을 제거합니다.

  - 색상 토큰
    - `$color.bg.layer-fill`: 라이트 및 다크 모드에서 모두 테스트 후 `$color.bg.neutral-weak`으로 대체할 수 있습니다.
  - 그라디언트 토큰
    - `$gradient.fade-layer-floating`
    - `$gradient.fade-layer-default`
  - Chip Tabs의 `brandSolid` variant
  - AppBar의 `divider` 옵션
  - Image Frame의 `rounded` variant: `borderRadius` 옵션을 사용해주세요.
  - Switch의 `small` 및 `medium` size: 각각 `16`과 `32`를 사용해주세요.
  - Checkbox의 `default` 및 `stronger` weight: 각각 `regular`와 `bold`를 사용해주세요.
  - `<Box display="inlineFlex" />` 등 유틸리티 컴포넌트 레이아웃 프로퍼티의 camelCase 옵션: kebab-case 옵션을 사용해주세요.
    - `display`, `justifyContent`, `justify`, `alignItems`, `align`, `alignContent`, `alignSelf`, `flexDirection`, `direction`
  - `AppBar`의 `divider` 옵션
    - 하단 구분선이 더 이상 표시되지 않습니다.
  - `BottomSheetRoot` (`DrawerRoot`)의 `noBodyStyles` 옵션
    - 제거되어 기본값(true)처럼 동작합니다.
  - `BottomSheetRoot` (`DrawerRoot`)의 `preventScrollRestoration` 옵션
    - 제거되어 기본값(false)처럼 동작합니다.
  - `BottomSheetRoot`의 `direction` 옵션
    - BottomSheet는 항상 아래에서 올라오므로 `direction`을 받지 않습니다.
  - `BottomSheetBackdrop` (`DrawerBackdrop`)의 `forceMount` 옵션
    - 제거되어 `BottomSheetRoot` (`DrawerRoot`)의 `lazyMount`/`unmountOnExit` 옵션으로 대체할 수 있습니다.
  - `BottomSheetContent` (`DrawerContent`)의 `onPointerDownOutside`, `onOpenAutoFocus`, `onCloseAutoFocus`, `onEscapeKeyDown`, `onInteractOutside`, `forceMount`, `onFocusOutside` 옵션
    - 제거되어 `BottomSheetRoot` (`DrawerRoot`)의 `onOpenChange` 두 번째 인자 `details`를 통해 대체할 수 있습니다.

- ec33023: Side Navigation 컴포넌트를 추가합니다.
- 98b52a7: Side Panel 컴포넌트를 추가합니다.

  - 화면 좌/우 가장자리에서 슬라이드해 보조 콘텐츠, 상세 정보, 설정 흐름을 표시할 수 있습니다.

- afb77c5: Snackbar 내부 액션 버튼 클릭 시 `onAction` 핸들러 호출 이후 스낵바가 닫히는 동작을 기본값으로 제공합니다.

  - snippet에 존재하던 deprecate된 `shouldCloseOnAction` 옵션(default: `true`)을 제거합니다.
  - 해당 동작을 React 컴포넌트로 이전하여 항상 `true`처럼 동작하도록 변경합니다.

- f982d61: `SwipeableMenuSheet` 컴포넌트를 추가하고, 기존 `MenuSheet` 관련 API를 deprecate합니다.

  **`SwipeableMenuSheet` 추가**

  - Drawer 기반의 `SwipeableMenuSheet` 관련 컴포넌트를 추가합니다.
  - 전체 영역을 스와이프하여 시트를 닫을 수 있으며, 해당 동작의 힌트로 상단에 드래그 핸들이 표시됩니다.
  - `MenuSheet`에서는 항상 표시되었던 닫기 버튼을 기본적으로 UI에 표시하지 않습니다. `showCloseButton` prop을 통해 닫기 버튼의 노출 여부를 제어할 수 있습니다.

  **`MenuSheet` 관련 컴포넌트 및 API Deprecate**

  - Dialog 기반의 `MenuSheet` 관련 컴포넌트 및 API를 deprecate합니다. 신규로 Menu Sheet 사용이 필요한 경우 `SwipeableMenuSheet`를 사용합니다.
  - `open`/`defaultOpen`/`onOpenChange`등 기본적인 `MenuSheet`의 API는 `SwipeableMenuSheet`에서 동일하게 유지됩니다.

- 7f1dbe3: `Footer.LinkText` 컴포넌트 및 `Footer` Block 예시를 추가합니다.
- c0fd999: Text Input(Text Field)과 Input Button(Field Button)에 `size="medium"` variant를 추가합니다.
- 31bf164: Accordion 컴포넌트를 추가합니다.

  - 여러 개의 관련된 콘텐츠 섹션을 수직으로 나열하고, 각 섹션을 펼치거나 접어 정보를 탐색할 수 있는 컴포넌트입니다.

### Patch Changes

- Updated dependencies [555525a]
- Updated dependencies [029d052]
- Updated dependencies [69e3b97]
- Updated dependencies [2abd3ed]
- Updated dependencies [60d1a82]
- Updated dependencies [ec33023]
- Updated dependencies [afb77c5]
- Updated dependencies [31bf164]
  - @seed-design/react-attachment-display@1.0.0
  - @seed-design/react-middle-truncate@1.0.0
  - @seed-design/react-file-upload@1.0.0
  - @seed-design/react-tooltip@1.0.0
  - @seed-design/react-popover@2.0.0
  - @seed-design/react-dialog@2.0.0
  - @seed-design/react-drawer@2.0.0
  - @seed-design/react-menu@1.0.0
  - @seed-design/react-navigation-menu@1.0.0
  - @seed-design/react-side-navigation@1.0.0
  - @seed-design/react-primitive@2.0.0
  - @seed-design/react-snackbar@2.0.0
  - @seed-design/react-accordion@1.0.0
  - @seed-design/react-avatar@1.0.1
  - @seed-design/react-checkbox@1.0.2
  - @seed-design/react-collapsible@0.1.1
  - @seed-design/react-field@1.0.2
  - @seed-design/react-field-button@1.0.3
  - @seed-design/react-fieldset@0.1.1
  - @seed-design/react-image@0.1.2
  - @seed-design/react-progress@1.0.1
  - @seed-design/react-pull-to-refresh@1.0.2
  - @seed-design/react-radio-group@1.1.1
  - @seed-design/react-segmented-control@1.0.2
  - @seed-design/react-slider@1.0.3
  - @seed-design/react-switch@1.0.2
  - @seed-design/react-tabs@1.0.6
  - @seed-design/react-text-field@1.1.2
  - @seed-design/react-toggle@1.0.2

## 1.2.15

### Patch Changes

- 47690e2: SEED React 2.0.0에서 제거될 예정인 BottomSheet의 `direction` 옵션을 deprecated 처리합니다. 2.0.0부터 BottomSheet는 항상 아래에서 올라오며 `direction`을 받지 않습니다.
- Updated dependencies [306673a]
  - @seed-design/react-drawer@1.0.11

## 1.2.14

### Patch Changes

- 234e8c7: deprecated 항목의 제거 예정 버전 안내를 1.3.0에서 2.0.0으로 변경합니다.

  - `ImageFrame`의 `rounded` 옵션, `Switch`/`Checkbox`/`ChipTabs`의 deprecated 옵션, 유틸리티 스타일 prop(`display`, `flexDirection`, `justifyContent`, `alignItems`)의 deprecated 값의 제거 예정 버전을 2.0.0으로 안내합니다.
  - `$color.bg.layer-fill`, `$gradient.fade-layer-floating`, `$gradient.fade-layer-default` 토큰의 제거 예정 버전을 2.0.0으로 안내합니다.
  - 2.0.0부터 deprecated 항목 제거를 포함한 breaking change는 메이저 릴리스에서만 수행됩니다.

- Updated dependencies [59887b7]
  - @seed-design/react-drawer@1.0.10

## 1.2.13

### Patch Changes

- Updated dependencies [26b1de5]
  - @seed-design/react-dialog@1.0.3

## 1.2.12

### Patch Changes

- Updated dependencies [e48f021]
  - @seed-design/react-popover@1.0.4

## 1.2.11

### Patch Changes

- 81ec9f5: lazyMount를 사용하는 Tabs · ChipTabs에서 멀리 떨어진 탭을 선택하면 다른 탭이 열리던 문제를 해결합니다. lazyMount 및 TabsCarousel 사용 시 TabsContent 자체를 항상 렌더하고, TabsContent의 children만 lazy mount하도록 변경합니다.
- 136a150: iOS 환경에서 ChipTabs + ScrollFog 사용 시 가로 스크롤이 동작하지 않는 문제를 해결합니다.
- Updated dependencies [81ec9f5]
- Updated dependencies [136a150]
  - @seed-design/react-tabs@1.0.5

## 1.2.10

### Patch Changes

- 840f5d5: Snackbar가 표시된 상태에서 새 Snackbar를 create할 때의 동작을 정의하는 `strategy` 옵션을 추가합니다. 기본값은 `immediate`로, 새 Snackbar가 기존 Snackbar를 즉시 교체합니다.

  - 기존 스낵바에 할당된 시간이 모두 지난 뒤 새 Snackbar가 표시되는 이전 버전의 기존 동작을 선호하는 경우 `SnackbarProvider` 또는 `useSnackbarAdapter` 옵션으로 `queued`를 사용할 수 있습니다.
  - `immediate` 옵션을 모방하기 위해 `dismiss()` 후 `setTimeout(() => create(...), 0)`하던 workaround와 함께 사용해도 정상 동작하지만, 동작이 동일하므로 workaround는 제거하는 것을 권장합니다.

- 934a0ba: Snackbar의 `timeout` 기본값을 5초에서 4초로 변경합니다. `timeout`을 명시적으로 지정한 경우에는 기존 동작이 유지됩니다.
- Updated dependencies [840f5d5]
- Updated dependencies [934a0ba]
  - @seed-design/react-snackbar@1.0.2

## 1.2.9

### Patch Changes

- Updated dependencies [db6ea04]
  - @seed-design/react-tabs@1.0.4

## 1.2.8

### Patch Changes

- 67a7780: Content Placeholder 컴포넌트를 추가합니다.
- 9d9b891: ImageFrame 컴포넌트 개선

  - `fallback` prop이 이미지 로딩 실패 시 대체 콘텐츠를 올바르게 표시하도록 개선합니다.
  - Reaction Button이 iOS에서 렌더링되지 않는 문제를 수정합니다.
  - Reaction Button uncontrolled 상태에서 클릭 시 상태가 변경되지 않는 문제를 수정합니다.

## 1.2.7

### Patch Changes

- e903fac: TagGroupRoot 내부에서 `""`, 0 등 falsy한 값으로 조건부 렌더링 시 불필요한 separator가 표시될 수 있는 문제를 수정합니다.

  ```tsx
  <TagGroupRoot>
    {/* distance === 0인 경우  separator 표시되는 문제 수정*/}
    {distance && <TagGroupItem label={`${distance}m`} />}
    {/* label === ""인 경우 separator  표시되는 문제 수정 */}
    {label && <TagGroupItem label={label} />}
  </TagGroupRoot>
  ```

- c9fb0c5: Box의 배경 색상을 class 기반으로 지정하는 경우 `:active` 스타일 선언이 배경 색상을 덮어쓰는 문제를 수정합니다.
- Updated dependencies [2552b1d]
- Updated dependencies [a465d74]
  - @seed-design/react-tabs@1.0.3

## 1.2.6

### Patch Changes

- 77cdc0e: IdentityPlaceholder의 스타일과 글리프를 업데이트하고, `identity="business"` variant를 추가합니다.
- Updated dependencies [fe1cdb3]
- Updated dependencies [751e952]
- Updated dependencies [7e0728a]
  - @seed-design/react-slider@1.0.2
  - @seed-design/react-field-button@1.0.2
  - @seed-design/react-toggle@1.0.1

## 1.2.5

### Patch Changes

- 434de88: PullToRefresh.Root의 ref 타입을 실제 렌더링 요소인 HTMLDivElement로 수정해 잘못된 SVG ref 타입 요구를 해결했습니다.
- 6fb6dc2: AspectRatio 스타일시트의 `position: relative`와 `overflow: hidden` 선언을 React 레이어로 이동하여 CSS specificity 문제를 수정합니다.
- Updated dependencies [c46d593]
- Updated dependencies [0420c89]
  - @seed-design/react-image@0.1.1
  - @seed-design/react-drawer@1.0.9

## 1.2.4

### Patch Changes

- a3e6859: ImageFrame `rounded` 옵션을 제거하고, borderRadius를 받을 수 있게 변경합니다
- 4287600: BottomSheet title 영역에서 닫기 버튼 간격에 따라 조정된 padding 기준으로 정리하고, word-break 추가 및 description 영역 너비를 정리했습니다.

## 1.2.3

### Patch Changes

- Updated dependencies [acae645]
  - @seed-design/react-snackbar@1.0.1

## 1.2.2

### Patch Changes

- 576c2e6: `AlertDialogRoot`, `MenuSheetRoot` 및 `BottomSheetRoot`의 `onOpenChange` 두 번째 인자로 `details`를 제공합니다. `details.reason`과 `details.event`를 사용할 수 있습니다.

  `DialogAction`을 `DialogPrimitive.CloseButton`으로 교체합니다. `AlertDialogAction` `onClick` 핸들러에서 `event.preventDefault()`를 호출하여 닫기 동작을 방지할 수 있습니다. [(예제)](https://seed-design.io/react/components/alert-dialog#prevent-close)

- Updated dependencies [576c2e6]
  - @seed-design/react-dialog@1.0.2
  - @seed-design/react-drawer@1.0.8

## 1.2.1

### Patch Changes

- 8ad9484: ImageFrameReactionButton의 SVG 사이즈와 Rootage 정의를 수정합니다.
- Updated dependencies [8188130]
- Updated dependencies [9cbeba0]
  - @seed-design/react-drawer@1.0.6

## 1.2.0

### Minor Changes

- 0ecb893: [Help Bubble](/react/components/help-bubble) 관련 컴포넌트를 업데이트합니다.

  - **1.1 → 1.2 업그레이드 시 snippet 업데이트 필요**: `HelpBubbleTrigger` 및 `HelpBubbleAnchor`의 내부 구조가 변경되었습니다. snippet을 다시 내려받아 주세요.
    - `npx @seed-design/cli@latest add ui:help-bubble`
    - **인터페이스 변경사항이 없으므로 `HelpBubbleAnchor`와 `HelpBubbleTrigger`를 사용하는 기존 코드를 변경할 필요가 없습니다.**
    - `HelpBubble.Body`를 사용하여 `HelpBubble.Title`과 `HelpBubble.Description`을 감싸도록 변경되었습니다.
    - `zIndexOffset`을 활용하여 `HelpBubble.Positioner`의 z-index를 조정할 수 있습니다. ([예시](/react/components/help-bubble#z-index-offset))

- 98dbac4: [Checkbox](/react/components/checkbox) 관련 컴포넌트를 추가합니다.

  - `CheckboxGroup` snippet 컴포넌트가 추가되었습니다. 사용하려면 snippet을 다시 내려받아 주세요.
    - `npx @seed-design/cli@latest add ui:checkbox`
    - `CheckboxGroup`은 자체적으로 gap과 100% width를 갖습니다. `VStack`을 사용하여 `Checkbox`를 묶지 않아도 됩니다.
      - 기존 `Checkbox`를 `CheckboxGroup`으로 감쌀 필요는 없습니다. `CheckboxGroup`은 선택적으로 사용할 수 있습니다.
    - `label`, `description`, `errorMessage`, `indicator`, `showRequiredIndicator`, `labelWeight` prop을 사용할 수 있습니다.

  [Radio Group](/react/components/radio-group) 관련 컴포넌트를 업데이트합니다.

  - **1.1 → 1.2 업그레이드 시 snippet 업데이트 필요**: `RadioGroup` snippet의 내부 구조가 변경되었습니다. snippet을 다시 내려받아 주세요.

    - `npx @seed-design/cli@latest add ui:radio-group`
    - `RadioGroup`이 자체적으로 gap과 100% width를 갖습니다. `VStack`을 사용하여 `RadioGroupItem`을 묶는 코드를 제거합니다.
      - **1.1 → 1.2 업그레이드 시 변경 필요**: `RadioGroupItem`을 묶어서 사용하던 `VStack`을 제거하여 `RadioGroupItem`이 `RadioGroup`의 direct child가 되도록 변경하세요.
    - `label`, `description`, `errorMessage`, `indicator`, `showRequiredIndicator`, `labelWeight` prop을 사용할 수 있습니다.
    - `@seed-design/react`의 `RadioGroup.Root`를 레이아웃 컴포넌트로 변경합니다.
      - `@seed-design/react`에서 직접 import해서 사용하는 코드가 있다면 `RadioGroup.Root`를 `@seed-design/react/primitive`의 `RadioGroup.Root`로 변경해주세요.

    ```tsx
    // 전
    import { VStack } from "@seed-design/react";
    import { RadioGroup, RadioGroupItem } from "seed-design/ui/radio-group";

    <RadioGroup defaultValue="apple" aria-label="Fruit selection">
      <VStack>
        <RadioGroupItem value="apple" label="Apple" />
        <RadioGroupItem value="banana" label="Banana" />
      </VStack>
    </RadioGroup>;
    ```

    ```tsx
    // 후
    import { RadioGroup, RadioGroupItem } from "seed-design/ui/radio-group";

    {
      /* aria-label 대신 label을 사용하여 시각적으로 레이블을 표시할 수도 있습니다. */
    }
    <RadioGroup defaultValue="apple" aria-label="Fruit selection">
      <RadioGroupItem value="apple" label="Apple" />
      <RadioGroupItem value="banana" label="Banana" />
    </RadioGroup>;
    ```

    ```tsx
    // 전
    import { RadioGroup } from "@seed-design/react";
    import { ListRadioItem } from "seed-design/ui/list";

    <RadioGroup.Root
      value={value}
      onValueChange={onValueChange}
      aria-label="옵션 선택"
    >
      <ListRadioItem
        value="option1"
        title="옵션 1"
        detail="첫 번째 선택지"
        suffix={<Radiomark tone="neutral" size="large" />}
      />
    </RadioGroup.Root>;
    ```

    ```tsx
    // 후
    import { RadioGroup } from "@seed-design/react/primitive";
    import { ListRadioItem } from "seed-design/ui/list";

    <RadioGroup.Root
      value={value}
      onValueChange={onValueChange}
      aria-label="옵션 선택"
    >
      <ListRadioItem
        value="option1"
        title="옵션 1"
        detail="첫 번째 선택지"
        suffix={<Radiomark tone="neutral" size="large" />}
      />
    </RadioGroup.Root>;
    ```

  RadioGroupItem, RadioChipItem, RadioSelectBoxItem, ListRadioItem에서 `invalid` prop이 제거되었습니다.

  - **1.1 → 1.2 업그레이드 시 확인 필요**: `invalid` 상태는 group/field 레벨에서 설정해주세요. 각 항목을 `data-invalid` 속성으로 스타일링하는 경우 확인이 필요합니다.

- a58022d: `SwitchMark`를 `Switchmark`로, `RadioMark`를 `Radiomark`로 Snippet 컴포넌트 이름을 변경합니다.

  - **1.1 → 1.2 업그레이드 시 변경 권장**: snippet을 다시 내려받고, `SwitchMark`, `RadioMark`를 사용하는 코드를 아래와 같이 변경하세요.

    - `npx @seed-design/cli@latest add ui:switch ui:radio-group`
    - snippet에 `SwitchMark`, `RadioMark` 정의가 존재하지만, 1.3 릴리즈 시 snippet에서 해당 맵핑이 제거될 예정이므로 미리 변경해두시길 권장드립니다.

    ```tsx
    // 전
    import { ListSwitchItem, ListRadioItem } from "seed-design/ui/list";
    import { SwitchMark } from "seed-design/ui/switch";
    import { RadioMark } from "seed-design/ui/radio-group";

    <ListSwitchItem
      title="리스트 아이템 스위치"
      detail="설명 텍스트"
      suffix={<SwitchMark tone="neutral" />}
    />;

    <ListRadioItem
      prefix={<RadioMark tone="neutral" size="large" />}
      value="option"
      title="옵션"
    />;
    ```

    ```tsx
    // 후
    import { ListSwitchItem, ListRadioItem } from "seed-design/ui/list";
    import { Switchmark } from "seed-design/ui/switch";
    import { Radiomark } from "seed-design/ui/radio-group";

    <ListSwitchItem
      title="리스트 아이템 스위치"
      detail="설명 텍스트"
      suffix={<Switchmark tone="neutral" />}
    />;

    <ListRadioItem
      prefix={<Radiomark tone="neutral" size="large" />}
      value="option"
      title="옵션"
    />;
    ```

- 2643d17: [Select Box](/react/components/select-box) 관련 컴포넌트를 업데이트합니다.

  - **1.1 → 1.2 업그레이드 시 snippet을 다시 내려받아 주세요.**
    - `npx @seed-design/cli@latest add ui:select-box`
  - `CheckSelectBoxGroup`, `RadioSelectBoxRoot`의 children이 기본적으로 gap이 포함된 그리드 레이아웃으로 정렬됩니다.
    - **1.1 → 1.2 업그레이드 시 변경 필요**: `CheckSelectBox`, `RadioSelectBoxItem`을 묶어서 사용하던 `VStack`을 제거하여 `CheckSelectBox`와 `RadioSelectBoxItem`이 `CheckSelectBoxGroup` 또는 `RadioSelectBoxRoot`의 direct child가 되도록 변경하세요. `VStack`에 `gap` 이외의 스타일이 적용된 경우 `<VStack paddingX="x4"><CheckSelectBoxGroup>...</CheckSelectBoxGroup></VStack>`와 같이 `VStack`을 외부에 남겨두세요.
    - **기능 추가**: `CheckSelectBoxGroup`와 `RadioSelectBoxRoot`에 `columns`를 지정할 수 있습니다. `columns`가 `2` 이상인 경우 하위 항목에 기본적으로 `layout="vertical"`이 적용됩니다. 기본 `layout`은 하위 항목에서 오버라이드할 수 있습니다.
    - **기능 추가**: `CheckSelectBoxGroup`과 `RadioSelectBoxRoot`에 `label`, `description`, `errorMessage`, `indicator` 등 Fieldset 관련 prop을 사용할 수 있습니다.
  - **1.1 → 1.2 업그레이드 시 변경 필요**: `CheckSelectBox`, `RadioSelectBoxItem`에 기본적으로 표시되던 `Checkmark`와 `RadioMark`가 이제 표시되지 않습니다. `suffix` prop을 통해 선택적으로 추가할 수 있습니다.
    - 단순 마이그레이션 시 `suffix={<CheckSelectBoxCheckmark />}`와 `suffix={<RadioSelectBoxRadiomark />}`를 추가하세요.
  - **기능 추가**: `prefixIcon`, `footer`, `footerVisibility` prop 추가
    - `footer`에 넣는 요소는 기본적으로 해당 `CheckSelectBox` 또는 `RadioSelectBoxItem`가 선택된 상태일 때 표시됩니다. `footerVisibility="always"`를 설정하여 footer 요소를 항상 표시할 수 있습니다.
  - `label`이 기본적으로 가로 나열되며 `$dimension.x2` gap을 갖는 flex container로 변경되었습니다.
    - **1.1 → 1.2 업그레이드 시 확인 권장**: `label={<HStack gap="x2">{/* ... */}</HStack>}`와 같은 코드는 `HStack`을 `Fragment` 등으로 대체할 수 있습니다.
  - **문제 수정**: `CheckSelectBox`와 `RadioSelectBoxItem`에서 사용되지 않는 `children`을 타입 정의에서 제거합니다.
  - `CheckSelectBoxGroup`에 `label`, `aria-label`, `aria-labelledby` 중 아무것도 설정하지 않은 경우 경고를 표시합니다. (`RadioSelectBoxRoot`는 기존에도 표시)

- a0e40ca: [Tag Group](/react/components/tag-group) 관련 컴포넌트를 업데이트합니다.

  - `TagGroupItem` 레이블 내부에서 줄바꿈이 발생할 수 있도록 수정합니다. (기존: `TagGroupItem` 또는 separator 전후에서 줄바꿈 발생)
  - 한 줄 레이아웃 및 우선순위 옵션을 추가합니다.
    - `TagGroupRoot`에 `truncate` prop을 사용하여 한 줄로 유지하고 말줄임 처리를 할 수 있습니다. (기본값: `false`)
    - `TagGroupItem`에 `flexShrink` prop을 사용하여 말줄임 우선순위를 조정할 수 있습니다.
  - **1.1 → 1.2 업그레이드 시 변경 필요**: `TagGroupItem` 내부 레이블을 `TagGroupItemLabel`로 감싸거나, 신규로 제공되는 Snippet에서 제공하는 API로 교체해주세요.

    - `npx @seed-design/cli@latest add ui:tag-group` 명령어로 Snippet을 추가할 수 있습니다.

    ```tsx
    // 전
    import { TagGroupRoot, TagGroupItem } from "@seed-design/react";

    {
      /* TagGroup.Root, TagGroup.Item처럼 namespace import하는 코드가 있을 수 있습니다. */
    }
    <TagGroupRoot>
      <TagGroupItem>
        <PrefixIcon svg={<IconLocationpinFill />} />
        서초4동
      </TagGroupItem>
      <TagGroupItem>
        광고
        <Icon svg={<IconMegaphoneFill />} color="fg.brand" />
      </TagGroupItem>
      {/* ... */}
    </TagGroupRoot>;
    ```

    ```tsx
    // 후 (Compound Component 유지)

    import {
      TagGroupRoot,
      TagGroupItem,
      TagGroupItemLabel,
    } from "@seed-design/react";

    <TagGroupRoot>
      <TagGroupItem>
        <PrefixIcon svg={<IconLocationpinFill />} />
        {/* TagGroupItemLabel 사용 */}
        <TagGroupItemLabel>서초4동</TagGroupItemLabel>
      </TagGroupItem>
      <TagGroupItem>
        {/* TagGroupItemLabel 사용 */}
        <TagGroupItemLabel>광고</TagGroupItemLabel>
        <Icon svg={<IconMegaphoneFill />} color="fg.brand" />
      </TagGroupItem>
      {/* ... */}
    </TagGroupRoot>;
    ```

    ```tsx
    // 후 (snippet API로 교체)
    // snippet 없는 경우, `npx @seed-design/cli@latest add ui:tag-group`

    import { TagGroupRoot, TagGroupItem } from "seed-design/ui/tag-group";
    import {
      TagGroupRoot as SeedTagGroupRoot,
      TagGroupItem as SeedTagGroupItem,
      TagGroupItemLabel as SeedTagGroupItemLabel,
    } from "@seed-design/react";

    <TagGroupRoot>
      <TagGroupItem label="서초4동" prefixIcon={<IconLocationpinFill />} />
      <SeedTagGroupItem>
        <SeedTagGroupItemLabel>광고</SeedTagGroupItemLabel>
        {/* 아이콘 커스터마이징이 필요한 경우 snippet 대신 Compound Component를 사용합니다. */}
        <Icon svg={<IconMegaphoneFill />} color="fg.brand" />
      </SeedTagGroupItem>
      {/* ... */}
    </TagGroupRoot>;
    ```

- 358a1e4: [Menu Sheet](/react/components/menu-sheet) 관련 컴포넌트를 업데이트합니다.

  - `MenuSheetContent`에 설명을 추가할 수 있는 `description` prop이 추가되었습니다.
  - `MenuSheetItem`에 설명을 추가할 수 있는 `description` prop이 추가되었습니다.
  - **1.1 → 1.2 업그레이드 시 변경 필요**: snippet을 다시 내려받고, `MenuSheetItem`을 사용하는 코드를 아래와 같이 변경하세요.

    - `npx @seed-design/cli@latest add ui:menu-sheet`
    - `children` 대신 `label` prop을 사용합니다.
    - `description`, `prefixIcon` prop이 추가되었습니다.

    ```tsx
    // 전
    <MenuSheetItem>
      <PrefixIcon svg={<IconHouseLine />} />
      메뉴 항목
    </MenuSheetItem>

    // 후
    <MenuSheetItem
      prefixIcon={<IconHouseLine />}
      label="메뉴 항목"
      description="이제 설명도 추가할 수 있어요"
    />
    ```

### Patch Changes

- 477ec8a: [`Grid` 및 `GridItem`](/react/components/layout/grid) 레이아웃 유틸리티 컴포넌트를 추가합니다.
- Updated dependencies [98dbac4]
- Updated dependencies [2643d17]
- Updated dependencies [cfd2df4]
- Updated dependencies [cfd2df4]
  - @seed-design/react-radio-group@1.1.0
  - @seed-design/react-collapsible@0.1.0
  - @seed-design/react-fieldset@0.1.0
  - @seed-design/react-image@0.1.0

## 1.1.17

### Patch Changes

- 50ee0a6: `@seed-design/css@1.3` 및 `@seed-design/react@1.3`에서 제거되는 토큰 및 옵션에 관한 경고를 추가합니다.

  - 1.3에서 제거 예정인 색상 토큰
    - [`$color.bg.layer-fill`](/docs/foundation/design-token/%24color.bg.layer-fill)
    - [`$gradient.fade-layer-floating`](/docs/foundation/design-token/%24gradient.fade-layer-floating)
    - [`$gradient.fade-layer-default`](/docs/foundation/design-token/%24gradient.fade-layer-default)
  - 1.3에서 제거 예정인 컴포넌트 variant
    - [ChipTabs](/react/components/chip-tabs)
      - `variant="brandSolid"`
        - 1.2까지 사용 가능, 1.3부터 디자인 변경 필요
    - [Checkbox](/react/components/checkbox)
      - `weight="default"`
        - 0.2.4부터 `weight="regular"` 사용 가능
        - `weight="default"`는 1.2까지 사용 가능, 1.3부터 `weight="regular"`만 허용
      - `weight="stronger"`
        - 0.2.4부터 `weight="bold"` 사용 가능
        - `weight="stronger"`는 1.2까지 사용 가능, 1.3부터 `weight="bold"`만 허용
    - [Switch](/react/components/switch)
      - `size="small"`
        - 0.1.9부터 `size="16"` 사용 가능
        - `size="small"`은 1.2까지 사용 가능, 1.3부터 `size="16"`만 허용
      - `size="medium"`
        - 0.1.9부터 `size="32"` 사용 가능
        - `size="medium"`은 1.2까지 사용 가능, 1.3부터 `size="32"`만 허용
    - `StyleProps`를 상속하는 컴포넌트
      - `display`, `justifyContent/justify`, `alignItems/align`, `alignContent`, `alignSelf`, `flexDirection/direction` 프로퍼티에서의 `camelCase` 값 제거 예정
        - 0.0.15부터 `kebab-case` 값 사용 가능
        - `camelCase` 값은 1.2까지 사용 가능, 1.3부터 `kebab-case` 값만 허용
        - 예: `justifyContent="spaceBetween"` → `justifyContent="space-between"`
      - 영향 범위인 컴포넌트: [Box](/react/components/layout/box), [Flex](/react/components/layout/flex), [HStack](/react/components/layout/h-stack), [VStack](/react/components/layout/v-stack), [Article](/react/components/article), [List (List.Root) 및 ListItem, ListButtonItem, ListLinkItem, ListSwitchItem, ListCheckItem, ListRadioItem (List.Item)](/react/components/list), [BottomSheetBody (BottomSheet.Body)](/react/components/bottom-sheet), ResponsivePair, [Inline (deprecated)](/react/components/inline), [Columns, Column (deprecated)](/react/components/columns), [Stack (deprecated)](/react/components/stack)

- Updated dependencies [db49a84]
- Updated dependencies [6fab0e7]
- Updated dependencies [5faef3a]
- Updated dependencies [50ee0a6]
- Updated dependencies [94bebf8]
- Updated dependencies [8495fae]
  - @seed-design/css@1.1.17

## 1.1.16

### Patch Changes

- 10c0765: 배너 템플릿에 사용되는 `$color.banner.*` 색상 토큰을 추가합니다.
- Updated dependencies [2f29fe8]
- Updated dependencies [9119723]
- Updated dependencies [6d30b72]
- Updated dependencies [10c0765]
- Updated dependencies [5e462db]
  - @seed-design/css@1.1.16

## 1.1.13

### Patch Changes

- cc4a45a: 신규 [Elevation 가이드](https://seed-design.io/docs/foundation/elevation)에 맞는 shadow 토큰을 추가합니다.

  - React: Box, Flex, HStack 등 StyleProps를 사용하는 컴포넌트에서 `boxShadow` prop을 사용하여 shadow 토큰을 쉽게 사용할 수 있습니다.

- 8f54b80: unicode-segmenter 0.14.4 버전을 설치합니다.
- fce8668: Divider 자체적으로 16px의 여백을 가지는 `inset` 옵션을 추가합니다.
- Updated dependencies [9be0581]
- Updated dependencies [cc4a45a]
- Updated dependencies [739937f]
  - @seed-design/css@1.1.13

## 1.1.12

### Patch Changes

- Updated dependencies [8d0ad90]
- Updated dependencies [8f31f93]
- Updated dependencies [69ccc6e]
- Updated dependencies [279001a]
  - @seed-design/css@1.1.12
  - @seed-design/react-dialog@1.0.1
  - @seed-design/react-drawer@1.0.5

## 1.1.10

### Patch Changes

- a2b874b: `TagGroupRoot`의 children이 `null` 또는 `undefined`를 포함하는 경우 불필요한 separator가 표시되는 문제를 수정합니다.
- 12ffece: peerDeps에 `@seed-design/css` 패키지가 추가됩니다.
- db5de74: PageBanner에 tone="magic" 스타일을 추가합니다.
- a12e49b: Field(TextField)의 스타일을 수정합니다.

  - `maxGraphemeCount`를 사용하지만 `description`을 사용하지 않는 경우 `maxGraphemeCount`가 우측이 아닌 좌측에 표시되는 문제를 수정합니다.
  - Tailwind Preflight 사용 시 Character Count 영역이 디자인 의도보다 높이를 더 많이 차지하는 문제를 수정합니다.

- Updated dependencies [db5de74]
- Updated dependencies [70d11b8]
- Updated dependencies [938bf0b]
- Updated dependencies [c03a3dd]
- Updated dependencies [a12e49b]
  - @seed-design/css@1.1.10
  - @seed-design/react-tabs@1.0.2

## 1.1.8

### Patch Changes

- 8752805: List Item에 신규 active(pressed) 스타일을 적용하고, disabled 상태에서 detail 영역의 색상을 수정합니다.
- 8edbf00: @seed-design/react에서 unicode-segmenter가 externalize되지 않는 문제를 수정합니다.
- e3806c1: BottomSheet에 handleOnly 옵션이 정상적으로 동작하지 않는 이슈를 수정합니다
- Updated dependencies [e3806c1]
  - @seed-design/react-drawer@1.0.4

## 1.1.7

### Patch Changes

- f4c62f6: Scroll Fog 컴포넌트가 항상 fog를 표시하게 변경하고 padding 가이드라인을 추가합니다
- 1340675: Slider Value Indicator가 표시되는 조건을 설정하는 `valueIndicatorTrigger` prop을 추가합니다. ("active"|"hover", 기본값: "active")
- 1340675: Slider Value Indicator가 Track 양 끝에 있을 때 Track 바깥 영역을 차지하지 않도록 수정합니다.
- Updated dependencies [1340675]
- Updated dependencies [1340675]
  - @seed-design/react-slider@1.0.1

## 1.1.5

### Patch Changes

- 03ff678: BottomSheetBody에 제공한 style 관련 prop(`paddingX` 등)이 적용되지 않고 DOM으로 bleed되는 문제를 수정합니다.
- ae1b768: :focus-visible selector를 사용하기 전 브라우저에서 selector를 지원하는지 확인합니다.
- Updated dependencies [53290ab]
- Updated dependencies [cc8864d]
- Updated dependencies [ae1b768]
  - @seed-design/react-field-button@1.0.1
  - @seed-design/react-drawer@1.0.3
  - @seed-design/react-segmented-control@1.0.1
  - @seed-design/react-radio-group@1.0.1
  - @seed-design/react-text-field@1.1.1
  - @seed-design/react-checkbox@1.0.1
  - @seed-design/react-switch@1.0.1
  - @seed-design/react-field@1.0.1
  - @seed-design/react-tabs@1.0.1

## 1.1.4

### Patch Changes

- 77d304d: `@radix-ui/react-dialog` 의존성을 추가해 React 패키지를 Portable하게 수정합니다

## 1.1.3

### Patch Changes

- 2c302a5: PopoverPositionerPortal과 HelpBubblePositionerPortal을 추가합니다.
- bc3cd6f: ScrollFog 컴포넌트를 추가합니다
- Updated dependencies [2c302a5]
- Updated dependencies [bc3cd6f]
- Updated dependencies [4102a4b]
- Updated dependencies [e272ef8]
- Updated dependencies [fbc9cb0]
- Updated dependencies [4971dcc]
  - @seed-design/react-popover@1.0.3
  - @seed-design/react-scrollable@1.0.0
  - @seed-design/react-drawer@1.0.2

## 1.1.1

### Patch Changes

- Updated dependencies [68b5eab]
  - @seed-design/react-drawer@1.0.1

## 1.1.0

### Minor Changes

- a55f584: Slider 컴포넌트를 추가합니다.
- 191005f: Action Button 컴포넌트를 `variant=ghost`로 사용하는 경우 `fontWeight`를 사용자화할 수 있도록 업데이트합니다.

  (BREAKING CHANGE: Error State snippet을 다시 설치해야 합니다.) Error State 스니펫에서 Action Button을 활용하도록 업데이트합니다.

- 33def2d: (BREAKING CHANGE: BottomSheet snippet을 다시 설치해야 합니다.) BottomSheet에 드래그를 통해 닫는 기능을 추가합니다.

  - vaul headless 코드 기반으로 seed에 맞게 커스텀하여 구현했습니다.
  - vaul과 동일한 인터페이스를 가지고 있습니다. (snap-points, fade-from-index, etc.)
  - `npx @seed-design/cli@latest add ui:bottom-sheet`로 snippet을 최신화하세요.

### Patch Changes

- d6bb84d: (BREAKING CHANGE: TextField snippet을 다시 설치해야 합니다.) Text Field 관련 컴포넌트를 업데이트합니다.

  - 스타일 업데이트
  - size 통일 및 variant (underline) 추가
  - 내부적으로 Field 컴포넌트를 사용하도록 변경하여 스타일 일관성 향상

  Field Button 컴포넌트를 추가합니다.

- 6af6501: (BREAKING CHANGE: PageBanner snippet을 다시 설치해야 합니다.) Page Banner 스니펫을 업데이트합니다.

  - Box를 사용하여 스타일링하던 부분을 `PageBanner.Body`로 교체합니다.
  - `PageBanner.TextContent`를 `PageBanner.Content`로 이름 변경합니다.

- Updated dependencies [d6bb84d]
- Updated dependencies [a55f584]
- Updated dependencies [33def2d]
- Updated dependencies [0c1ab6a]
  - @seed-design/react-field-button@1.0.0
  - @seed-design/react-text-field@1.1.0
  - @seed-design/react-slider@1.0.0
  - @seed-design/react-field@1.0.0
  - @seed-design/react-drawer@1.0.0
  - @seed-design/react-popover@1.0.2

## 1.0.7

### Patch Changes

- Updated dependencies [e52d6d1]
- Updated dependencies [97669bc]
- Updated dependencies [15ab93a]
- Updated dependencies [50366c0]
  - @seed-design/css@1.0.7

## 1.0.6

### Patch Changes

- 6aafce0: Tag Group 컴포넌트를 추가합니다. Tag Group은 아이콘 및 텍스트로 이루어진 태그를 구분 기호와 함께 수평 레이아웃으로 표시하는 컴포넌트입니다.
- f2ddf29: Article 유틸리티 컴포넌트를 추가하고 Text 컴포넌트를 업데이트합니다.

  - Article 컴포넌트는 일관된 selection 스타일 및 줄바꿈 정책을 사용할 수 있게 돕습니다.
  - Text 컴포넌트에서 textDecorationLine="underline" 및 whiteSpace, userSelect prop을 지원합니다.

- Updated dependencies [6aafce0]
- Updated dependencies [1902dfa]
- Updated dependencies [f2ddf29]
- Updated dependencies [4c33f07]
- Updated dependencies [3df657f]
  - @seed-design/css@1.0.6

## 1.0.5

### Patch Changes

- 687b261: `PullToRefresh.preventPull`을 활용하여 `PullToRefreshContent` 내부에서 당겨서 새로고침(PTR) 동작을 비활성화할 수 있습니다.
- a839fd2: 실제 기본값을 표시하도록 JSDoc을 업데이트합니다.
- Updated dependencies [f1cf4cd]
- Updated dependencies [687b261]
- Updated dependencies [9b91751]
- Updated dependencies [3898183]
  - @seed-design/css@1.0.5
  - @seed-design/react-pull-to-refresh@1.0.1

## 1.0.4

### Patch Changes

- Updated dependencies [b10ff0b]
  - @seed-design/react-popover@1.0.1

## 1.0.3

### Patch Changes

- Updated dependencies [0b8a02e]
- Updated dependencies [6c6099d]
  - @seed-design/css@1.0.3

## 1.0.2

### Patch Changes

- Updated dependencies [6d2e13d]
  - @seed-design/css@1.0.2

## 1.0.1

### Patch Changes

- Updated dependencies [1420b68]
  - @seed-design/css@1.0.1

## 1.0.0

### Major Changes

- 34f92f2: 🌱 SEED Design 패키지의 첫 메이저 버전을 출시합니다.

### Minor Changes

- 39a96f1: (**BREAKING CHANGE**: Snackbar Snippet을 다시 설치해야합니다) Snackbar 컴포넌트 변경
  - Snackbar의 배경색이 다크모드에서 흰색으로 변경됩니다.
  - Prefix 요소유무에 따라 여백이 변경됩니다.
  - `npx @seed-design/cli@latest add ui:snackbar` 명령어로 설치하세요.

### Patch Changes

- e038490: (**BREAKING CHANGE**: Snippet을 다시 설치해야 합니다.) Manner Temp, Manner Temp Badge 컴포넌트를 업데이트합니다.

  - snippet 내 오타 수정
  - 신규 10단계 반영
  - 업데이트 가이드
    1. `@seed-design/css@latest @seed-design/react@latest` 설치
    2. `npx @seed-design/cli@latest add ui:manner-temp ui:manner-temp-badge`로 snippet 최신화
    3. 온도 범위가 변경되었으므로, `<MannerTemp level="l1" />` 혹은 `<MannerTempBadge level="l1" />`과 같이 `level`을 직접 지정하여 사용하고 있는 경우가 있는지 확인

- a7d07f0: (**BREAKING CHANGE**: `SwitchMark` 사용을 위해서는 Snippet을 다시 설치해야 합니다.) Switch의 토글 영역만을 정의한 Switch Mark 컴포넌트를 추가합니다.

  - `npx @seed-design/cli@latest add ui:switch` 명령어로 설치하세요.

  (**BREAKING CHANGE**: `ListHeader` 사용을 위해서는 Snippet을 다시 설치해야 합니다.) List Header 컴포넌트를 추가합니다.

  - `npx @seed-design/cli@latest add ui:list` 명령어로 설치하세요.

- Updated dependencies [39a96f1]
- Updated dependencies [34f92f2]
- Updated dependencies [e038490]
- Updated dependencies [4153ca5]
- Updated dependencies [a7d07f0]
  - @seed-design/css@1.0.0
  - @seed-design/react-avatar@1.0.0
  - @seed-design/react-checkbox@1.0.0
  - @seed-design/react-dialog@1.0.0
  - @seed-design/react-popover@1.0.0
  - @seed-design/react-portal@1.0.0
  - @seed-design/react-primitive@1.0.0
  - @seed-design/react-progress@1.0.0
  - @seed-design/react-pull-to-refresh@1.0.0
  - @seed-design/react-radio-group@1.0.0
  - @seed-design/react-segmented-control@1.0.0
  - @seed-design/react-snackbar@1.0.0
  - @seed-design/react-switch@1.0.0
  - @seed-design/react-tabs@1.0.0
  - @seed-design/react-text-field@1.0.0
  - @seed-design/react-toggle@1.0.0
  - @seed-design/dom-utils@1.0.0

## 0.2.5

### Patch Changes

- Updated dependencies [0ca19c0]
- Updated dependencies [11f5e76]
  - @seed-design/css@0.2.5
  - @seed-design/react-snackbar@0.0.7

## 0.2.4

### Patch Changes

- 8ebe8a5: Switch, Checkmark, Radio Mark의 스타일을 업데이트합니다.

  - tone=neutral variant를 추가합니다.
  - Switch의 thumb 크기를 조정합니다.

  Checkbox와 Radio의 weight variant를 default, stronger에서 regular, bold로 수정합니다.

- Updated dependencies [8ebe8a5]
- Updated dependencies [f61b80d]
- Updated dependencies [ce047f5]
  - @seed-design/css@0.2.4
  - @seed-design/react-tabs@0.0.9

## 0.2.3

### Patch Changes

- 12faf5a: List 컴포넌트를 추가하고, Checkbox 및 Radio 컴포넌트를 개선합니다.

  - List 컴포넌트를 제공하여, 정보를 구조화된 목록 형태로 표시할 수 있도록 합니다.
  - Checkbox와 Radio의 컨트롤 영역만을 표시하는 Checkmark와 RadioMark를 제공합니다.
  - Select Box에서 컨트롤 영역을 Checkmark와 RadioMark로 교체합니다.
  - RadioGroup 컴포넌트를 제공합니다.

- Updated dependencies [a22b8b9]
- Updated dependencies [5836976]
- Updated dependencies [12faf5a]
  - @seed-design/css@0.2.3

## 0.2.2

### Patch Changes

- 9d93518: Text 컴포넌트의 fontSize, lineHeight, color 속성에 string도 사용 가능하도록 변경했습니다.

## 0.2.1

### Patch Changes

- 35984d0: Chip 컴포넌트를 업데이트합니다.

  - 아이콘에 트랜지션 효과가 적용되지 않던 현상을 수정합니다.
  - Button, Toggle 등 사용되는 방식에 따라 적절한 data prop을 받도록 수정합니다.

- c5bed96: Divider 컴포넌트가 `$color.stroke.neutral-muted` 색상을 기본값으로 사용하도록 수정합니다.
- Updated dependencies [35984d0]
  - @seed-design/css@0.2.1

## 0.2.0

### Patch Changes

- Updated dependencies [8448880]
  - @seed-design/css@0.2.0

## 0.1.15

### Patch Changes

- c51a261: font-size, line-height 토큰에 static variant를 추가합니다.

  - `--seed-font-size-t1-static` ~ `--seed-font-size-t10-static`
  - `--seed-line-height-t1-static` ~ `--seed-line-height-t10-static`

- 9a3c76a: Divider 컴포넌트를 업데이트합니다.

  - `orientation`을 지정할 수 있습니다.
  - Divider를 `li`로 렌더링하여 `ol`, `ul` 내부에서 사용할 수 있습니다.
  - Divider를 `div` 또는 `li`로 렌더링하는 경우에도 `role="separator"`를 지정하여 스크린 리더가 Divider를 읽도록 할 수 있습니다.

- Updated dependencies [c51a261]
- Updated dependencies [5f2ee39]
- Updated dependencies [8299ba9]
- Updated dependencies [3de4cec]
  - @seed-design/css@0.1.15
  - @seed-design/react-snackbar@0.0.6

## 0.1.14

### Patch Changes

- f806356: Page Banner 컴포넌트를 추가합니다. Inline Banner 컴포넌트를 deprecate합니다.

  - Inline Banner 컴포넌트 대비 모든 `tone`에서 모든 `variant`를 지원하며, 내부 Button의 충분한 터치 영역을 보장합니다.

  ```tsx
  <PageBanner
    tone="informative"
    variant="weak"
    description="사업자 정보를 등록해주세요."
    suffix={
      <PageBannerButton asChild>
        <a href="https://www.daangn.com" target="_blank" rel="noreferrer">
          새 탭에서 열기
        </a>
      </PageBannerButton>
    }
  />
  ```

  시맨틱 색상 토큰을 추가하고 수정합니다.

  - `$color.bg.positive-solid-pressed`: theme-dark에서 `$color.palette.green-500` → `$color.palette.green-600`
  - `$color.bg.warning-solid-pressed` 추가

- 1982494: Badge 컴포넌트를 업데이트합니다.

  - `tone=warning` variant를 추가합니다.
  - `maxWidth` 스펙을 추가합니다.

  신규 시맨틱 색상 토큰을 추가합니다.

  - `$color.fg.warning`
  - `$color.stroke.warning`
  - `$color.fg.brand-contrast`
  - `$color.bg.brand-weak`
  - `$color.bg.brand-weak-pressed`

- Updated dependencies [f806356]
- Updated dependencies [1982494]
  - @seed-design/css@0.1.14

## 0.1.13

### Patch Changes

- Updated dependencies [0be9b00]
  - @seed-design/css@0.1.13

## 0.1.12

### Patch Changes

- 62094b6: Help Bubble의 스타일 문제를 수정합니다.

  - `placement=left-*` / `placement=right-*`에서 arrow가 content와 떨어져 표시되는 문제를 수정합니다.

- Updated dependencies [62094b6]
  - @seed-design/react-popover@0.0.8
  - @seed-design/css@0.1.12

## 0.1.11

### Patch Changes

- 9993e0e: 레이아웃 컴포넌트를 사용할 때 `flexGrow`, `flexShrink`, `flexWrap`에도 `true`를 사용할 수 있도록 수정합니다.

  Figma 레이어가 이미지 Fill을 가지고 있는 경우 `<img />` 요소를 prepend합니다.

## 0.1.10

### Patch Changes

- Updated dependencies [ef91c21]
  - @seed-design/css@0.1.10

## 0.1.9

### Patch Changes

- 5a025b7: Switch 컴포넌트를 업데이트합니다.

  - size: medium → 32, small → 16으로 rename합니다.
    - (React) `size="medium"`으로 `32`, `size="small"`로 `16`을 사용할 수 있습니다. (deprecated)
  - size: 24를 추가합니다.
  - 모든 size에 대해 레이블 스타일을 추가합니다. (기존: small에만 존재)

- f9041e9: `CheckSelectBox`, `RadioSelectBox`의 `label`, `description` 영역을 수정합니다.

  - `span` 대신 `div`를 렌더링합니다.
  - 기본적으로 grow하도록 만들어 Badge 등 추가 요소를 넣기 쉽게 만듭니다.

- Updated dependencies [5a025b7]
- Updated dependencies [ac35731]
- Updated dependencies [f9041e9]
  - @seed-design/css@0.1.9

## 0.1.8

### Patch Changes

- Updated dependencies [609b8f3]
  - @seed-design/css@0.1.8

## 0.1.7

### Patch Changes

- Updated dependencies [4afe80b]
  - @seed-design/css@0.1.7

## 0.1.6

### Patch Changes

- Updated dependencies [235147d]
- Updated dependencies [3c13ad7]
  - @seed-design/css@0.1.6

## 0.1.5

### Patch Changes

- 861ecb4: Menu Sheet 컴포넌트를 추가하는 동시에 Action Sheet과 Extended Action Sheet 컴포넌트를 deprecate합니다.

  - [Menu Sheet React 문서](https://seed-design.io/react/components/menu-sheet)
  - Menu Sheet는 기존 Extended Action Sheet의 모든 기능을 포함하는 동시에, `labelAlign` prop으로 `MenuSheetItem`를 `left` 또는 `center`로 정렬할 수 있습니다.

- Updated dependencies [861ecb4]
- Updated dependencies [3889eb6]
  - @seed-design/css@0.1.5

## 0.1.4

### Patch Changes

- 0ffcd48: Chip 컴포넌트가 추가되고, ActionChip, ControlChip 컴포넌트가 Deprecated 되었습니다.

  - [Chip 컴포넌트](https://seed-design.io/react/components/chip)
  - Chip 컴포넌트는 버튼과 토글 컴포넌트를 모두 포함하고 있습니다.

- 56e03ca: Layout 컴포넌트 `pb`, `pt`, `paddingBottom`, `paddingTop` 속성에 `safeArea` 값을 지정할 수 있도록 지원

  ```tsx
  <Box pt="safeArea" paddingTop="safeArea" />
  <Box pb="safeArea" paddingBottom="safeArea" />
  ```

- Updated dependencies [0ffcd48]
  - @seed-design/css@0.1.4

## 0.1.3

### Patch Changes

- Updated dependencies [cdc0930]
- Updated dependencies [946faf7]
- Updated dependencies [71c58fd]
  - @seed-design/css@0.1.3

## 0.1.2

### Patch Changes

- 00eafa3: package.json에 `types` 필드를 추가합니다.
- Updated dependencies [7b2c0f3]
  - @seed-design/css@0.1.2

## 0.1.1

### Patch Changes

- Updated dependencies [e3b782d]
  - @seed-design/css@0.1.1

## 0.1.0

### Minor Changes

- b0f7a4e: AI Gradient 관련 토큰을 추가합니다. (0.0.41)

  - direction 관련 속성을 css property에 맞게 변경합니다. (0.1.0)

- 7cc6087: HelpBubble의 arrow가 상위 요소의 font-size에 영향을 받는 것을 수정합니다
- bdca898: BottomSheet의 description font-size를 t5로 변경합니다

### Patch Changes

- Updated dependencies [7cc6087]
- Updated dependencies [bdca898]
  - @seed-design/css@0.1.0

## 0.0.41

### Patch Changes

- 561f74c: Text 컴포넌트에 `textDecorationLine` 옵션을 추가합니다.
- b43de05: Gradient 컬러를 추가합니다
- Updated dependencies [561f74c]
- Updated dependencies [b43de05]
  - @seed-design/css@0.0.41

## 0.0.39

### Patch Changes

- Updated dependencies [f801300]
  - @seed-design/css@0.0.39

## 0.0.38

### Patch Changes

- 145b718: Float 컴포넌트의 기본 display를 inline-flex로 변경합니다.
- 70fbaaf: Action Button에 type="ghost"를 추가합니다.
- Updated dependencies [70fbaaf]
  - @seed-design/css@0.0.38

## 0.0.35

### Patch Changes

- Updated dependencies [0789dc8]
  - @seed-design/css@0.0.35

## 0.0.34

### Patch Changes

- 2fc411d: Icon 컴포넌트의 size, color style prop 타입을 다른 컴포넌트와 동일하게 수정합니다.
- Updated dependencies [92801a2]
  - @seed-design/css@0.0.34

## 0.0.33

### Patch Changes

- fbdb091: Style prop에 `_active`를 추가합니다. background 속성만을 지원합니다.
- Updated dependencies [fbdb091]
  - @seed-design/css@0.0.33

## 0.0.32

### Patch Changes

- e9db89f: 레이아웃 컴포넌트에 `asChild` 속성을 추가합니다.
- abfda51: Text 컴포넌트에 ref forwarding을 추가합니다.

## 0.0.31

### Patch Changes

- 408d7ef: Icon 컴포넌트의 size의 IDE 자동완성을 개선합니다.
- fd7c569: - Tabs.Carousel을 사용하는 경우 Hydration 이후 스크롤 애니매이션이 발생하는 문제를 수정합니다.
  - Tabs.Carousel의 드래그 제스처를 방지하는 영역을 선언할 수 있는 `Tabs.carouselPreventDrag` api를 추가합니다.
  - layout=hug일 때 Indicator에서 발생하는 Layout Shift를 수정합니다.
  - lazyMount 옵션이 의도와 다르게 모든 탭이 한꺼번에 마운트되는 문제를 수정합니다.
- Updated dependencies [fd7c569]
  - @seed-design/react-tabs@0.0.8
  - @seed-design/css@0.0.31

## 0.0.30

### Patch Changes

- 4610b5b: PullToRefresh에 disabled prop을 추가합니다.
- 739b6bf: Tabs.Indicator의 width가 첫 렌더링 시 0으로 설정되는 문제를 수정합니다.

  Tabs의 불필요한 리렌더링을 줄입니다.

- 285cb9b: - `ContextualFloatingButton`과 `FloatingActionButton` 컴포넌트를 제공합니다.
  - 기존의 `Fab` 및 `ExtendedFab`를 deprecate합니다.
  - Floating 요소들의 위치를 편리하게 제어하도록 `Float` 유틸리티 컴포넌트를 제공합니다.
- Updated dependencies [4610b5b]
- Updated dependencies [739b6bf]
- Updated dependencies [285cb9b]
  - @seed-design/react-pull-to-refresh@0.0.6
  - @seed-design/react-tabs@0.0.7
  - @seed-design/css@0.0.30

## 0.0.29

### Patch Changes

- 29ec9f0: `reactSlot.createSlot is not a function` 오류가 발생하지 않도록, radix-ui/react-slot 버전을 1.2.3으로 수정합니다.
- Updated dependencies [116ee2c]
- Updated dependencies [29ec9f0]
  - @seed-design/css@0.0.29
  - @seed-design/react-primitive@0.0.3
  - @seed-design/react-avatar@0.0.4
  - @seed-design/react-checkbox@0.0.4
  - @seed-design/react-dialog@0.0.5
  - @seed-design/react-popover@0.0.7
  - @seed-design/react-progress@0.0.4
  - @seed-design/react-pull-to-refresh@0.0.5
  - @seed-design/react-radio-group@0.0.4
  - @seed-design/react-segmented-control@0.0.5
  - @seed-design/react-snackbar@0.0.5
  - @seed-design/react-switch@0.0.4
  - @seed-design/react-tabs@0.0.6
  - @seed-design/react-text-field@0.0.4
  - @seed-design/react-toggle@0.0.4

## 0.0.28

### Patch Changes

- Updated dependencies [5337e14]
  - @seed-design/css@0.0.28

## 0.0.27

### Patch Changes

- 7851a31: RSC 지원을 위한 "use client" directive를 추가합니다.
- Updated dependencies [9d85c16]
- Updated dependencies [d951317]
- Updated dependencies [7851a31]
- Updated dependencies [b3f964d]
  - @seed-design/css@0.0.27
  - @seed-design/react-segmented-control@0.0.4
  - @seed-design/react-pull-to-refresh@0.0.4
  - @seed-design/react-radio-group@0.0.3
  - @seed-design/react-text-field@0.0.3
  - @seed-design/react-checkbox@0.0.3
  - @seed-design/react-progress@0.0.3
  - @seed-design/react-snackbar@0.0.4
  - @seed-design/react-popover@0.0.6
  - @seed-design/react-avatar@0.0.3
  - @seed-design/react-dialog@0.0.4
  - @seed-design/react-portal@0.0.2
  - @seed-design/react-switch@0.0.3
  - @seed-design/react-toggle@0.0.3
  - @seed-design/react-tabs@0.0.5

## 0.0.25

### Patch Changes

- c87ede9: Avatar Stack의 디자인을 업데이트합니다.
- Updated dependencies [c87ede9]
  - @seed-design/css@0.0.25

## 0.0.24

### Patch Changes

- 4da536f: ActionSheet의 header가 렌더링되지 않을 때 상단 radius가 누락되는 버그를 수정합니다.
- 3efe201: `<Portal>` 컴포넌트를 제공합니다.
- Updated dependencies [4da536f]
- Updated dependencies [3efe201]
  - @seed-design/css@0.0.24
  - @seed-design/react-portal@0.0.1

## 0.0.23

### Patch Changes

- Updated dependencies [63e1541]
  - @seed-design/css@0.0.23

## 0.0.21

### Patch Changes

- 7ae87f8: 2개의 컨텐츠를 동일한 비율로 나누어 배치하되, 너무 긴 경우 세로로 접는 `<ResponsivePair>` 컴포넌트를 추가합니다.
- f144d28: BottomSheet, Dialog의 배경 색상을 layer-floating으로 변경합니다.
- e368c69: 패키지 의존성을 최신화합니다.
- Updated dependencies [5d69d1d]
- Updated dependencies [4d34760]
- Updated dependencies [7ae87f8]
- Updated dependencies [f144d28]
- Updated dependencies [e368c69]
  - @seed-design/css@0.0.21
  - @seed-design/react-segmented-control@0.0.3
  - @seed-design/react-pull-to-refresh@0.0.3
  - @seed-design/react-radio-group@0.0.2
  - @seed-design/react-text-field@0.0.2
  - @seed-design/react-primitive@0.0.2
  - @seed-design/react-checkbox@0.0.2
  - @seed-design/react-progress@0.0.2
  - @seed-design/react-snackbar@0.0.3
  - @seed-design/react-popover@0.0.5
  - @seed-design/react-avatar@0.0.2
  - @seed-design/react-dialog@0.0.3
  - @seed-design/react-switch@0.0.2
  - @seed-design/react-toggle@0.0.2
  - @seed-design/react-tabs@0.0.4
  - @seed-design/dom-utils@0.0.2

## 0.0.19

### Patch Changes

- Updated dependencies [3c9ec66]
- Updated dependencies [b3bb6e7]
  - @seed-design/css@0.0.19

## 0.0.17

### Patch Changes

- c042f90: recipe에서 직접 스타일시트 의존성을 표현하도록 변경합니다.
- Updated dependencies [c042f90]
  - @seed-design/css@0.0.17

## 0.0.15

### Patch Changes

- 1bb9f7b: - vite dev에서 컴포넌트 스타일시트가 로드되지 않는 버그를 수정합니다.
  - 플러그인이 컴포넌트 스타일시트를 로드하는 방식을 변경합니다.
- 4511814: - 레이아웃 및 flex 관련 shorthand prop을 추가합니다. (px, py, wrap, align, justify, direction)
  - ActionButton에 flexGrow prop을 추가합니다.
  - VStack, HStack 컴포넌트를 추가합니다.
    - Stack, Inline, Columns 컴포넌트를 deprecated 처리합니다.
  - 디자인 토큰이 아닌 css prop의 value가 유효한 css value가 되도록 변경합니다.
    - flexStart, spaceBetween 등 camelCase로 제공되는 값을 deprecated 처리합니다.
- d49e697: - Divider의 굵기가 의도보다 굵게 렌더링되는 버그 수정
  - borderColor, borderWidth 대신 color, thickness로 인터페이스 변경
- f4b0723: HelpBubble 디자인 스펙 업데이트 (shadow)
- f4b0723: HelpBubble의 enter, exit 모션을 추가합니다.
- Updated dependencies [1bb9f7b]
- Updated dependencies [4511814]
- Updated dependencies [f4b0723]
- Updated dependencies [f4b0723]
  - @seed-design/css@0.0.15
  - @seed-design/react-popover@0.0.4

## 0.0.14

### Patch Changes

- 87599b0: Divider 컴포넌트를 추가합니다.
- 92c0b80: HelpBubble 디자인 스펙 업데이트 (shadow)
- c1d94d0: HelpBubble의 enter, exit 모션을 추가합니다.
- Updated dependencies [92c0b80]
- Updated dependencies [c1d94d0]
  - @seed-design/css@0.0.14
  - @seed-design/react-popover@0.0.3

## 0.0.13

### Patch Changes

- 7fca755: Avatar의 Badge 스펙을 최신화합니다.
- Updated dependencies [7fca755]
- Updated dependencies [c0c0b7e]
  - @seed-design/css@0.0.13
  - @seed-design/react-pull-to-refresh@0.0.2

## 0.0.12

### Patch Changes

- 6426379: 유틸리티 컴포넌트에 사용되는 ScopedColorFg, ScopedColorBg, ScopedColorPalette, ScopedColorStroke 타입을 제공합니다.
- f5858ad: feat: icon scope를 `@daangn`에서 `@karrotmarket` 으로 변경해요
- Updated dependencies [fee050d]
- Updated dependencies [6426379]
- Updated dependencies [ee41f37]
  - @seed-design/react-tabs@0.0.3
  - @seed-design/css@0.0.12

## 0.0.11

### Patch Changes

- Updated dependencies [e70f340]
- Updated dependencies [72f344f]
  - @seed-design/css@0.0.11

## 0.0.10

### Patch Changes

- e4b704c: Avatar size=42를 추가합니다.
- de5901d: Icon 컴포넌트에 color, size prop을 추가합니다.
- Updated dependencies [e4b704c]
- Updated dependencies [09fecb9]
  - @seed-design/css@0.0.10
  - @seed-design/react-segmented-control@0.0.2
  - @seed-design/react-snackbar@0.0.2
  - @seed-design/react-popover@0.0.2
  - @seed-design/react-dialog@0.0.2
  - @seed-design/react-tabs@0.0.2

## 0.0.9

### Patch Changes

- 63f8651: MannerTemp 컴포넌트를 추가합니다.
- Updated dependencies [63f8651]
- Updated dependencies [d9b01a9]
  - @seed-design/css@0.0.9

## 0.0.8

### Patch Changes

- 1424700: Notification Badge를 추가합니다.

  - Tabs의 Notification 슬롯을 Notification Badge로 변경합니다.

- Updated dependencies [1424700]
- Updated dependencies [0efeea1]
  - @seed-design/css@0.0.8

## 0.0.7

### Patch Changes

- Updated dependencies [8aca3de]
  - @seed-design/css@0.0.7

## 0.0.6

### Patch Changes

- 3d66c5b: visuallyHidden을 recipe에서 제거합니다.
- Updated dependencies [bf198e8]
- Updated dependencies [3d66c5b]
- Updated dependencies [a8d5242]
- Updated dependencies [ccf3989]
  - @seed-design/css@0.0.6

## 0.0.5

### Patch Changes

- e3234e7: single-slot recipe를 위한 간소화된 인터페이스를 추가합니다.
- Updated dependencies [e3234e7]
- Updated dependencies [5502bed]
  - @seed-design/css@0.0.5

## 0.0.4

### Patch Changes

- 6df5d19: Badge 디자인 업데이트
  - neutral tone 색상 변경
  - pill shape 삭제
- Updated dependencies [6df5d19]
- Updated dependencies [5cb50e7]
  - @seed-design/css@0.0.4

## 0.0.3

### Patch Changes

- Updated dependencies [a33af94]
- Updated dependencies [b180822]
  - @seed-design/css@0.0.3

## 0.0.2

### Patch Changes

- Updated dependencies [d04e344]
  - @seed-design/css@0.0.2

## 0.0.1

### Patch Changes

- b64023c: Initial release of the next version of Seed Design.
- Updated dependencies [b64023c]
  - @seed-design/css@0.0.1
  - @seed-design/react-avatar@0.0.1
  - @seed-design/react-checkbox@0.0.1
  - @seed-design/react-dialog@0.0.1
  - @seed-design/react-popover@0.0.1
  - @seed-design/react-primitive@0.0.1
  - @seed-design/react-progress@0.0.1
  - @seed-design/react-pull-to-refresh@0.0.1
  - @seed-design/react-radio-group@0.0.1
  - @seed-design/react-segmented-control@0.0.1
  - @seed-design/react-snackbar@0.0.1
  - @seed-design/react-switch@0.0.1
  - @seed-design/react-tabs@0.0.1
  - @seed-design/react-text-field@0.0.1
  - @seed-design/react-toggle@0.0.1
  - @seed-design/dom-utils@0.0.1

## 0.0.1-rc.4

### Patch Changes

- Updated dependencies [93cfc30]
  - @seed-design/css@0.0.1-rc.4

## 0.0.1-rc.3

### Patch Changes

- cc4b2c5: fix: externalize subpath imports from `@seed-design/css`
  refactor: streamline package configurations
  refactor(qvism): generate recipe-shared module from cli
- Updated dependencies [cc4b2c5]
  - @seed-design/css@0.0.1-rc.3

## 0.0.1-rc.2

### Patch Changes

- Updated dependencies [14c9983]
  - @seed-design/css@0.0.1-rc.1

## 0.0.1-rc.1

### Patch Changes

- 6ee6544: re-export stylesheet from @seed-design/css package.

## 0.0.1-rc.0

### Patch Changes

- Seed Design V3 release candidate
- Updated dependencies
  - @seed-design/css@0.0.1-rc.0
  - @seed-design/react-avatar@0.0.1-rc.0
  - @seed-design/react-checkbox@0.0.1-rc.0
  - @seed-design/react-dialog@0.0.1-rc.0
  - @seed-design/react-popover@0.0.1-rc.0
  - @seed-design/react-primitive@0.0.1-rc.0
  - @seed-design/react-progress@0.0.1-rc.0
  - @seed-design/react-pull-to-refresh@0.0.1-rc.0
  - @seed-design/react-radio-group@0.0.1-rc.0
  - @seed-design/react-segmented-control@0.0.1-rc.0
  - @seed-design/react-snackbar@0.0.1-rc.0
  - @seed-design/react-switch@0.0.1-rc.0
  - @seed-design/react-tabs@0.0.1-rc.0
  - @seed-design/react-text-field@0.0.1-rc.0
  - @seed-design/react-toggle@0.0.1-rc.0
  - @seed-design/dom-utils@0.0.1-rc.0
