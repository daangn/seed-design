# @seed-design/lynx-react-dialog

## 1.0.2

### Patch Changes

- e4fcae6: `container`를 지정한 Dialog·Alert Dialog·Bottom Sheet·Menu Sheet를 Android 뒤로 가기로 닫은 뒤 다시 열 수 없던 문제를 고쳤습니다. 뒤로 가기는 native overlay를 직접 닫는데, 컴포넌트는 열린 상태로 남아 있었습니다.
  
  이제 뒤로 가기로 overlay가 닫히면 컴포넌트도 닫히고 `onOpenChange(false)`가 호출됩니다. Backdrop의 `clickToClose`가 `false`여도(Alert Dialog 기본값) 닫힙니다. native가 overlay를 이미 닫았기 때문이며, React 버전에서 Escape 키로 닫히는 것과 같습니다. Bottom Sheet·Menu Sheet의 `onOpenChange` reason은 새 값 `"dismiss"`입니다. reason을 직접 나열한 타입(`"trigger" | "closeButton" | "interactOutside" | "drag"`)을 쓰고 있다면 `BottomSheetOpenChangeReason`이나 `MenuSheetOpenChangeReason`으로 바꾸세요. `forceMount`로 overlay를 남겨 두는 경우에는 다음에 열 때 보이도록 overlay를 새로 만듭니다.

## 1.0.1

### Patch Changes

- 4b1d559: `@lynx-js/react` peer dependency 하한을 `>=0.100.0`에서 `>=0.117.0`으로 올려 Lynx 패키지 전체와 맞춥니다.

## 1.0.0

### Major Changes

- a684488: (BREAKING CHANGE: `@seed-design/lynx-react`, `@seed-design/lynx-css`, 직접 설치한 모든 `@seed-design/lynx-react-*` 패키지를 함께 `^1.0.0`으로 올리고 [SEED Lynx 1 업그레이드 가이드](https://seed-design.io/lynx/updates/upgrade/v1)에 따라 코드를 수정해야 합니다.)
  
  SEED Lynx 패키지를 `1.0.0`으로 출시하고, 이후 버전부터 semver에 따라 호환성을 안내합니다.
  
  - 기존 코드의 수정이 필요한 변경은 major 버전으로, 기존 사용법을 유지하는 기능 추가는 minor 버전으로, 오류 수정은 patch 버전으로 배포합니다.

### Minor Changes

- e1a260b: SEED 스타일 없이 `Dialog`를 조합하는 `@seed-design/lynx-react-dialog`를 제공합니다.
  
  - `Root`의 제어·비제어 열림 상태와 `onOpenChange`·`skipAnimation`을 제공합니다.
  - `Trigger`·`Positioner`·`Backdrop`·`Content`·`Title`·`Description`·`CloseButton`을 사용할 수 있습니다.
  - `Positioner`는 `container`·`overlayLevel`·`dialogViewProps`를 지원합니다.
