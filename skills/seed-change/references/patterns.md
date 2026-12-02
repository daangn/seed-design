# Changeset 메시지 작성 규칙

패키지별 bump는 [version-matrix.md](version-matrix.md)로 먼저 확정한다. 이 문서는 확정된 bump를 소비자가 이해할 한국어 메시지로 쓰는 방법만 다룬다.

## 기본 문장

문장 형식은 기존 CHANGELOG가 아니라 이 문서의 규칙과 [예시](#배포된-항목의-예)를 기준으로 한다. 이미 배포된 항목에는 이 규칙을 따르지 않는 문장이 많다.

- 첫 문장에는 바뀐 API, 값, 동작을 쓴다. 작업 과정, 파일 목록, 목적("~하기 위해"), 사용 장면("~위에서도", "~경우에 사용할 수 있습니다")으로 시작하지 않는다.
- 새 API를 언제 쓰는지 알아야 고를 수 있으면 사용 장면을 첫 문장 아래 불릿 한 줄로 덧붙인다. 그 밖의 배경과 필요한 이유는 문서와 PR에 둔다.
- 값이 바뀌면 대상, 이전 값, 새 값을 쓴다.
- 원인과 내부 구현(계산 방식, 렌더와 commit 횟수, 의존 관계, 리팩터링, 생성 스크립트 실행)은 쓰지 않는다.
- 메시지는 `~합니다` 체 현재형으로 쓴다. `~했습니다`, `~해요`를 섞지 않는다.
- 가운뎃점(·)으로 낱말을 잇지 않는다 → 쉼표, "와/과", "및"으로 자연스러운 문장을 만든다.
- 컴포넌트명, prop, 타입, 명령어, export 경로는 백틱으로 감싼다.
- 사용자가 해야 할 일이 있으면 정확한 교체 대상과 명령을 적는다.
- 한 changeset에는 하나의 사용자 변화만 담는다.

## bump별 구조

### `major`

첫 줄을 `(BREAKING CHANGE: …)`로 시작한다. 괄호 안에는 변경 설명이 아니라 사용자가 해야 할 마이그레이션을 쓴다.

```text
(BREAKING CHANGE: `PageBanner.TextContent`를 `PageBanner.Content`로 변경해야 합니다.) Page Banner의 `TextContent` 슬롯 이름을 `Content`로 변경합니다.

- `PageBanner.TextContent`를 제거합니다.
- `PageBanner.Body`를 사용해 본문 스타일을 지정합니다.
```

마이그레이션 방법이 없으면 제거된 기능과 대체 수단이 없다는 사실을 적는다. `minor`나 `patch`에는 `BREAKING CHANGE` 접두사를 쓰지 않는다.

### `minor`

기존 사용법을 유지한 채 무엇을 새로 쓸 수 있는지 쓴다. 선택적으로 최신화해야 하는 Registry snippet은 설치 방법을 함께 적는다.

```text
Content Placeholder 컴포넌트를 추가합니다.

- `npx @seed-design/cli@latest add ui:content-placeholder`로 Registry 컴포넌트를 설치할 수 있습니다.
```

### `patch`

재현 조건과 잘못됐던 동작을 쓰고, 고쳐진 결과로 문장을 맺는다.

```text
Checkbox가 비활성 상태에서 잘못된 접근성 값을 전달하던 문제를 수정합니다.
```

여러 수정이 같은 원인과 사용자 결과를 공유할 때만 짧은 제목 아래 불릿을 쓴다.

```text
Text Field의 오류 상태 표시를 수정합니다.

- 오류 메시지가 있을 때 접근성 설명을 올바르게 연결합니다.
- 오류 상태 색상이 Recipe와 일치하도록 수정합니다.
```

자동 dependency 전파 때문에 patch changeset이 필요하지만 사용자 변화가 없으면 다음처럼 쓴다. 이 표현을 일반 내부 작업에 changeset을 더하는 근거로 쓰지 않는다.

```text
(사용자 변경사항 없음) 내부 의존성을 호환되는 버전으로 갱신합니다.
```

## 여러 패키지

하나의 기능이 CSS, wrapper, Headless 패키지에 함께 반영되면 한 changeset에 묶는다. 패키지마다 bump가 달라도 같은 사용자 변화면 한 파일에 둘 수 있다. 서로 독립적인 버그 수정과 기능 추가는 파일을 나눈다.

```text
---
"@seed-design/css": minor
"@seed-design/react": minor
---

Content Placeholder 컴포넌트를 추가합니다.
```

## Registry snippet

snippet만 바뀐 경우의 bump 판단은 [version-matrix.md](version-matrix.md)「Registry snippet」을 따른다. 공개 패키지에 새 기능을 추가하고 snippet이 그 기능을 쓰는 경우에만 그 changeset 메시지에서 최신 설치 방법을 안내한다.

```text
Bottom Sheet에 드래그로 닫는 기능을 추가합니다.

- `npx @seed-design/cli@latest add ui:bottom-sheet`로 최신 Registry 컴포넌트를 설치하면 사용할 수 있습니다.
```

재설치가 필요한 `major`라면 마이그레이션 문장에 재설치를 함께 적는다.

```text
(BREAKING CHANGE: Bottom Sheet Registry 컴포넌트를 다시 설치하고 `snapPoints` 사용처를 수정해야 합니다.) Bottom Sheet의 snap point API를 변경합니다.
```

## 배포된 항목의 예

배포된 CHANGELOG에서 고른 항목이다. 좋은 예의 가운뎃점은 위 규칙에 맞게 고쳤다.

### 좋은 예

새 값과 적용 대상만 쓴다.

```text
`Box`의 `pl`, `pr`과 `bleed` 계열 속성(`bleed`, `bleedX`, `bleedY`, `bleedTop`, `bleedRight`, `bleedBottom`, `bleedLeft`)에 `"safeArea"` 값을 지정할 수 있습니다.
```

기본 동작과 끄는 방법을 함께 쓴다.

```text
`Dialog.Title`에 기본 `accessibility-heading`을 추가해 스크린 리더가 제목으로 읽도록 합니다.

- 제목으로 읽히지 않게 하려면 `accessibility-heading={false}`를 지정합니다.
```

사용 장면은 첫 문장 뒤 불릿으로 둔다. 원문은 사용 장면을 두 번째 문장에 이어 썼다.

```text
`AppBarSlot` 컴포넌트를 추가합니다.

- `AppBarLeft`, `AppBarMain`, `AppBarRight`에 해당하지 않는 요소를 `AppBar`에 배치할 때 쓰면 다른 요소와 같은 화면 전환 트랜지션이 적용됩니다.
```

값이 바뀌면 대상, 이전 값, 새 값을 쓴다.

```text
Select Box와 `variant="separated"` Accordion Item의 border 색을 `$color.stroke.neutral-muted`에서 `$color.stroke.neutral-weak`로 변경합니다.
```

```text
Top Navigation 높이를 iOS와 Android 모두 56px로 통일합니다. `theme=cupertino` App Bar와 App Screen의 높이가 44px에서 56px로 바뀝니다.
```

patch는 재현 조건과 증상을 한 문장으로 쓴다.

```text
`pop({ animate: false })`로 화면을 닫았을 때 다시 드러난 화면이 왼쪽으로 밀린 채 고정되던 문제를 수정합니다.
```

```text
Android에서 indeterminate `ProgressCircle`의 원호가 항상 반 바퀴 이상으로 그려지고 양 끝의 둥근 cap이 보이지 않던 문제를 수정합니다.
```

major는 괄호에 할 일을, 본문에 결과를 쓴다.

```text
(BREAKING CHANGE: `typography`를 제외한 `@seed-design/css/vars/component` import를 디자인 토큰(`@seed-design/css/vars`)으로 바꿔야 합니다.) `@seed-design/css/vars/component`에서 `typography`만 제공합니다.
```

### 나쁜 예

배경과 기존 문제를 설명한다 → 첫 문장만 남긴다.

```text
라이선스를 Apache-2.0으로 명시했습니다. 기존에는 `license` 필드가 비어 있어 저장소 루트의 Apache License 2.0과 일치하지 않았고, 배포물에 `LICENSE`와 `NOTICE`가 포함되지 않아 이용 조건을 확인할 수 없었습니다.
```

내부 동작과 측정 수치를 쓴다 → 사용자가 보는 결과만 쓴다.

```text
Tabs·ChipTabs가 처음 표시될 때 trigger마다 폭 측정을 따로 반영해 trigger 수만큼 Main Thread commit을 보내던 문제를 수정합니다. 모든 trigger가 측정되기 전에는 … `@lynx-js/react` 0.125.0에서 trigger 8개인 Tabs의 mount commit이 39회에서 21회로 …
```

가운뎃점으로 컴포넌트를 나열하고, 두 번째 문장에서 내부 계산 방식을 설명한다.

```text
가로 모드처럼 좌우 safe area inset이 있는 기기에서 Bottom Sheet 안에 연 Menu·Select·Popover·Help Bubble이 inset만큼 안쪽으로 밀리던 문제를 고칩니다. 이미 safe area 안쪽에 그려진 레이어 안에서는 inset을 다시 빼지 않고 위치 경계를 계산합니다.
```

소비자에게 영향이 없는 내부 변경을 쓴다.

```text
`@seed-design/react`에서 `@seed-design/css/vars/component` 의존을 제거하여 ImageFrame `offsetX` `offsetY` 및 ScrollFog `size`의 기본값을 기존과 동일한 값으로 하드코딩합니다.
```

첫 문장이 "개선합니다"뿐이고, 본문은 내부 구현을 설명한다.

```text
Lynx 컴포넌트의 pressed 색상 피드백을 개선합니다.

기존 Background Thread의 상태 갱신에 의존하던 pressed 색상 반응을 Main Thread의 `:active` 기반으로 개선하고, …
```

## 파일 형식

```text
---
"@seed-design/패키지명": patch|minor|major
---

한국어 메시지
```

- 위치는 `.changeset/<형용사-명사-동사>.md`다. 파일명은 기존 파일과 겹치지 않는 영어 소문자 세 단어로 만든다.
- 패키지명은 쌍따옴표로 감싼다.
- frontmatter와 메시지 사이에 빈 줄 하나를 둔다.

## 피해야 할 표현

- breaking change를 `minor`로 분류하지 않는다 → `major`로 쓴다.
- "개선합니다", "업데이트합니다", "관련 컴포넌트를 업데이트합니다", "파일을 이동합니다"처럼 무엇이 어떻게 바뀌는지 드러나지 않는 문장으로 끝내지 않는다 → 바뀐 API, 값, 동작을 쓴다.
- 커밋 메시지나 PR 설명을 그대로 복사하지 않는다.
- dependency가 바뀌었다는 이유만으로 소비 패키지의 공개 변화를 추측하지 않는다.
- 로컬 peer range 수정이 끝났다거나 현재 작업에서 peer 하한을 고치라고 쓰지 않는다 → peer 검토 대상은 최종 보고에 남긴다(version-matrix「peer dependency 후속 처리」).
