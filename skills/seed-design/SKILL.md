---
name: seed-design
description: SEED Design 컴포넌트나 Foundations의 스펙을 묻거나, SEED로 화면과 컴포넌트를 구현, 설치, 설정하거나, 기존 SEED 코드를 고치거나(deprecated 교체, 가이드라인 위반 수정 포함), 특정 SEED 코드가 예상대로 동작하지 않는 원인을 찾을 때 사용합니다. 사용자가 SEED를 언급하지 않아도 `@seed-design/*` 의존성이나 `seed-design.json`이 있는 프로젝트에서 SEED 컴포넌트, 토큰, 설정을 다루면 해당합니다. 설치된 SEED 버전을 바꾸는 작업과 프로젝트 전체 진단 리포트는 다루지 않습니다.
user-invocable: true
argument-hint: "[질문 또는 주제]"
---

# SEED Design

SEED의 공식 문서와 CLI를 단일 원천으로 삼아 질문에 답하고 코드를 작성합니다. 이 스킬에는 문서 내용을 복사하지 않고, 공통 디자인 지식에서 플랫폼 구현으로 이어지는 탐색 절차만 둡니다.

## 1. 요청 분류

| 분류 | 예 | 플랫폼 판별 |
|---|---|---|
| 공통 컴포넌트 스펙·Foundations | Anatomy, Properties, Guidelines, 색상, 타이포그래피, 스페이싱 | 불필요 |
| 플랫폼 구현 | 사용법, Props, 설치, 셋업, 스니펫, 코드 작성, CLI 실행, 동작 문제 | 필요 |

공통 스펙이나 Foundations만 묻는다면 프로젝트가 없어도 바로 공통 문서를 읽습니다. 구현까지 함께 묻는다면 공통 문서를 먼저 읽은 다음, 플랫폼을 판별하고 해당 플랫폼 문서를 결합합니다.

## 2. 플랫폼 판별

플랫폼에 따라 결과가 달라지는 요청에만 아래 순서를 적용합니다.

1. 사용자가 명시한 플랫폼: React 또는 Lynx
2. 대상 워크스페이스의 `seed-design.json.framework`
3. 대상 워크스페이스의 직접 의존성
   - React: `@seed-design/react`, `@seed-design/css`
   - Lynx: `@seed-design/lynx-react`, `@seed-design/lynx-css` 또는 `@lynx-js/react`

높은 순위의 명확한 단서를 낮은 순위의 단서로 덮어쓰지 않습니다. 같은 대상 안에서 설정과 의존성이 충돌하면 설정이 낡았을 수 있으므로 사용자에게 확인합니다.

모노레포에서는 루트 `package.json`만 보지 말고 요청 대상 워크스페이스를 먼저 찾습니다. React와 Lynx 워크스페이스가 함께 발견되거나 대상 경로가 불명확하면, 작업을 시작하기 전에 어느 워크스페이스 또는 플랫폼인지 묻습니다. 단서가 없거나 한 단계에서 여러 플랫폼이 동시에 잡혀도 묻습니다. 불확실한 상황에서 React를 기본값으로 사용하지 않습니다. 이는 문서 라우팅 규칙이며, CLI의 공개 동작이나 `seed-design.json` 기본값을 바꾸는 규칙이 아닙니다.

패키지 매니저는 대상 워크스페이스에 가장 가까운 lockfile로 정합니다(`bun` → `pnpm` → `yarn` → `npm`). `@seed-design/*` 버전은 `package.json`의 선언 범위가 아니라 hoist를 고려한 실제 설치본에서 읽습니다.

## 3. 공식 문서 읽기

문서 목록과 지원 범위를 스킬에 복사하지 않습니다. 요청할 때마다 아래 인덱스를 먼저 읽고, 인덱스가 제공한 링크를 그대로 따라갑니다.

- 전체 문서 인덱스: `https://seed-design.io/llms.txt`
- React 문서 인덱스: `https://seed-design.io/react/llms.txt`
- Lynx 문서 인덱스: `https://seed-design.io/lynx/llms.txt`

1. 전체 문서 인덱스에서 공통 Components·Foundations·Patterns 또는 선택된 플랫폼의 현재 진입점을 찾습니다.
2. 플랫폼 구현 요청이면 선택된 플랫폼 인덱스를 읽고, 제목·category·설명으로 필요한 문서를 찾습니다.
3. 인덱스가 제공한 leaf URL을 열어 실제 계약을 읽습니다. 기억한 경로나 URL 조합으로 leaf 문서를 만들지 않습니다.
4. 인덱스를 정상적으로 읽었는데 관련 항목이 없으면 현재 공식 문서가 없다고 판단합니다. 인덱스 자체를 읽지 못했으면 부재로 확정하지 않습니다.

선택한 플랫폼에 문서나 registry 항목이 없으면 그 플랫폼의 구현·문서가 없다고 알립니다. 다른 플랫폼 문서로 대체하지 않습니다.

문서를 읽는 통로는 Docs MCP(`@seed-design/docs-mcp`), CLI의 `docs` 명령, URL 직접 읽기 중 무엇이든 됩니다. 모두 같은 인덱스와 문서를 읽으므로 이 절의 판단 규칙은 통로와 관계없이 똑같이 적용합니다. CLI `docs`를 쓸 때는 URL 경로와 CLI id가 같다고 가정하지 말고, id를 확정할 수 없으면 인덱스의 URL을 직접 읽습니다. 도구가 문서를 요약해 돌려주면 판정 근거가 되는 문장은 원문으로 확인합니다.

스니펫 registry는 선택한 플랫폼 namespace만 사용합니다. 개별 스니펫 경로는 `{itemId}/index.json`이 아니라 `{itemId}.json`입니다.

```text
https://seed-design.io/__registry__/{react|lynx}/{registryId}/index.json
https://seed-design.io/__registry__/{react|lynx}/{registryId}/{itemId}.json
```

## 4. 컴포넌트와 CLI 답변

공통 문서 id와 구현 문서 id가 다르면 공통 문서의 Platform 표와 선택된 플랫폼 인덱스로 실제 id를 찾습니다.

CLI 질문이면 전체·플랫폼 인덱스에서 `CLI`, `Commands`, `Configuration`에 해당하는 현재 링크를 찾아 읽습니다. 문서가 어느 플랫폼 트리 아래에 있는지만으로 지원 플랫폼이나 옵션을 추론하지 않습니다. 명령·플래그·설정 필드는 연결된 문서 또는 설치한 CLI 소스가 명시한 값만 사용합니다.

구현에 필요할 때만 프로젝트에서 다음을 더 읽습니다.

- `seed-design.json`의 `path`와 해당 디렉토리의 `@file` 헤더 파일 → 스니펫 설치 여부
- 번들러 설정(`vite.config`, `rsbuild.config`, `webpack.config` 등)

## 5. 코드 작성 계약

- 토큰은 문서·CSS·플랫폼 API에서 표기가 달라질 수 있습니다. 공통 Foundations 문서에서 의미와 토큰을 확인한 뒤, 코드 표기는 선택된 플랫폼 구현 문서에서 확인합니다. 한 플랫폼의 코드 표기를 다른 플랫폼에 복사하지 않습니다.
- 공식 문서나 설치본 package exports가 공개한 토큰·변수·import 경로만 씁니다. 컴포넌트 전용 변수나 내부 경로에 기대지 않습니다.
- 공식 문서·registry가 deprecated로 표시한 컴포넌트·옵션·토큰은 새 코드에 쓰지 않습니다. 대체안은 문서가 명시한 것만 사용합니다.
- 컴포넌트를 쓰거나 같은 역할의 UI를 만들 때는 공통 컴포넌트 문서의 Guidelines(Do/Don't)를 읽고 따릅니다. 설치본에 같은 역할의 컴포넌트가 있으면 직접 구현하지 않습니다.
- 앱 설치·설정은 플랫폼 인덱스의 설치 문서 중 프로젝트가 택한 방식 하나의 단계만 따릅니다. 다른 방식의 요구사항을 섞지 않습니다.
- 패키지를 추가할 때는 구현 패키지와 스타일 패키지를 설치본 peerDependencies나 플랫폼 인덱스의 호환 문서에 맞춥니다.
- 스니펫을 추가하거나 고친 뒤에는 현재 CLI 문서가 안내하는 읽기 전용 호환 검사로 `@requires`와 설치된 패키지가 맞는지 확인합니다.
- `seed-design.json`의 snippet path, TypeScript paths, 번들러 alias가 같은 디렉토리를 가리키게 둡니다.
- 다른 패키지가 소비하는 라이브러리라면 플랫폼 인덱스의 Library Authors 문서가 요구하는 peer·external·CSS 계약을 따릅니다.

## 6. 응답과 실행 원칙

- 공식 문서를 실제로 읽고 근거 링크와 함께 답합니다.
- 설치·실행 명령은 대상 프로젝트의 패키지 매니저에 맞춥니다.
- 사용자가 요청한 범위만 수정합니다.
- 없는 경로나 API를 추측하지 않습니다.
- 작업이 끝나면 현재 맥락에 맞는 다음 단계만 짧게 제안합니다.
