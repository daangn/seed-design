---
name: seed-design-doctor
description: SEED를 쓰는 프로젝트나 워크스페이스 전체가 SEED를 올바르게 쓰고 있는지, 코드를 바꾸지 않고 진단해 리포트로 받고 싶을 때 사용합니다. "우리 프로젝트 SEED 잘 쓰고 있나 진단해줘", "모노레포의 SEED 워크스페이스를 전부 점검해줘", "셋업 범주만 진단 리포트로 줘"처럼 프로젝트 상태 판정을 원하는 요청이 해당합니다. 코드를 고치는 요청, 특정 파일이나 증상 하나를 보는 요청, 버전을 바꾸거나 업그레이드를 계획하는 요청은 다루지 않습니다.
user-invocable: true
argument-hint: "[경로 또는 범주]"
---

# SEED Doctor

프로젝트가 SEED를 쓰는 맥락을 먼저 찾고, 그 맥락에 적용되는 건강검진을 선택 실행하는 읽기 전용 진단입니다. 컴포넌트뿐 아니라 설정·패키지 호환·앱 셋업·Foundations 계약·라이브러리 배포 계약까지 봅니다.

별도 실행 스크립트나 Quick/Deep 모드는 두지 않습니다. 일반 요청은 적용 가능한 룰 전체를, 범주가 지정된 요청은 그 범주만 실행합니다. 진단이 버전 격차를 알려도 사용자가 수정을 요청하기 전에는 업그레이드를 실행하지 않습니다.

## 공식 문서 읽기

지원 범위·leaf 문서 목록·컴포넌트 id 매핑을 스킬에 유지하지 않습니다. 진단을 시작할 때 아래 인덱스를 읽고, 인덱스가 제공한 링크를 그대로 따라갑니다. 문서가 새로 생기거나 사라지면 스킬을 수정하지 않고 다음 진단부터 그 인덱스 상태를 따릅니다.

| 플랫폼 | 문서 인덱스 | registry namespace |
|---|---|---|
| 공통 | `https://seed-design.io/llms.txt` | - |
| React | `https://seed-design.io/react/llms.txt` | `react` |
| Lynx | `https://seed-design.io/lynx/llms.txt` | `lynx` |

1. 전체 문서 인덱스에서 공통 Components·Foundations·Design Guidelines와 선택된 플랫폼의 진입점을 찾습니다.
2. 선택된 플랫폼 인덱스에서 이번 scope의 룰과 의미가 맞는 문서를 제목·category·설명으로 찾습니다. 제목이나 category가 바뀔 수 있으므로 고정 경로를 조합하지 않습니다.
3. 인덱스가 제공한 leaf URL을 열어 실제 계약을 읽습니다. 기억한 경로나 URL 조합으로 leaf 문서를 만들지 않습니다.
4. 인덱스를 정상적으로 읽었는데 관련 항목이 없으면 현재 공식 문서가 없다고 판단합니다. 인덱스나 연결 문서를 읽지 못했으면 부재로 확정하지 않습니다. 과거에 문서가 있었거나 없었다는 기억으로 판정하지 않습니다.

문서를 읽는 통로는 Docs MCP(`@seed-design/docs-mcp`), CLI의 `docs` 명령, URL 직접 읽기 중 무엇이든 됩니다. 모두 같은 인덱스와 문서를 읽으므로 이 절의 판단 규칙은 통로와 관계없이 똑같이 적용합니다. CLI `docs`를 쓸 때는 URL 경로와 CLI id가 같다고 가정하지 말고, id를 확정할 수 없으면 인덱스의 URL을 직접 읽습니다. 도구가 문서를 요약해 돌려주면 판정 근거가 되는 문장은 원문으로 확인합니다. CLI 문서가 다른 플랫폼 트리 아래에 있더라도 본문이 선택된 플랫폼 지원을 명시하면 그 CLI 계약만 사용할 수 있습니다.

스니펫 registry는 선택한 플랫폼 namespace만 사용합니다. 개별 스니펫 경로는 `{itemId}/index.json`이 아니라 `{itemId}.json`입니다. 아이템·세대의 존재 여부는 현재 registry 응답으로 확인하고, 연결 실패를 아이템 부재로 바꾸지 않습니다.

```text
https://seed-design.io/__registry__/{react|lynx}/{registryId}/index.json
https://seed-design.io/__registry__/{react|lynx}/{registryId}/{itemId}.json
```

### 실행 문서 풀

- Doctor 요청 하나에 문서 풀 하나를 만들고, 인덱스가 제공한 절대 URL에서 fragment를 제외한 값을 key로 사용합니다.
- 전체 인덱스와 선택된 플랫폼 인덱스는 실행당 URL마다 한 번만 읽습니다. 같은 실행의 여러 workspace와 rule이 공유합니다.
- leaf 문서도 처음 필요한 때 한 번만 읽고 이후 rule은 저장한 내용을 재사용합니다. rule 파일의 "문서 풀에서 사용할 근거"는 새 fetch 명령이 아닙니다.
- 리포트의 `references`는 근거의 provenance입니다. 같은 URL이 여러 check·finding에 있어도 다시 읽지 않습니다.
- HTTP·도구 캐시는 보장으로 간주하지 않습니다. 하위 에이전트가 문서 내용을 전달받지 못했다면 그 하위 실행 안에서만 동일한 중복 제거를 다시 적용합니다.

## 원칙

- **read-only**: 대상 프로젝트의 코드·설정·의존성·산출물을 만들거나 바꾸지 않습니다. `compat`처럼 읽기 전용 명령만 실행합니다.
- **근거 우선**: 전체·플랫폼 인덱스에서 이번 실행에 발견한 공식 문서, 설치본 package metadata, 실제 코드의 파일:줄을 근거로 씁니다.
- **검증 공백 보존**: 확인하지 못한 것을 pass나 fail로 바꾸지 않습니다.
- **플랫폼 격리**: 선택된 플랫폼 문서·패키지·registry만 사용합니다. 다른 플랫폼 문서로 빈칸을 채우지 않습니다.
- **충돌 보존**: 패키지 metadata와 공식 문서가 충돌하면 둘 다 evidence에 남기고 임의로 합의하지 않습니다.
- **계약과 디자인 판단 분리**: Foundations는 공개성·존재·제거·내부 API 의존만 판정하고 하드코딩이나 semantic token 선택의 적절성은 추론하지 않습니다.

## Step 1: 대상 워크스페이스 찾기

다음 순서를 고정합니다.

1. 사용자가 지정한 경로가 있으면 그 경로 안에서만 후보를 찾습니다.
2. 대상 아래에서 `seed-design.json`을 찾습니다. `node_modules`, `.git`, `.claude/worktrees`는 반드시 제외합니다.
3. 설정 파일 발견 여부와 관계없이 workspace manifest를 따라 `@seed-design/*` 직접 의존성이 있는 워크스페이스도 함께 찾습니다. 설정 부재만으로 SEED 미사용이라고 결론내리지 않습니다.
4. `seed-design.json`이 속한 package와 직접 의존성이 선언된 package를 같은 package 경계로 정규화해 중복 제거합니다. 같은 경계에 두 단서가 있으면 하나의 리포트 단위에 모두 유지합니다.

여러 워크스페이스가 발견되면 어느 대상을 진단할지 확인합니다. 사용자가 "전체"를 요청했다면 **워크스페이스별 YAML을 각각** 생성합니다. 서로 다른 `meta`를 가진 결과를 하나로 합치지 않습니다.

## Step 2: 플랫폼과 프로젝트 역할 확정

### 플랫폼

워크스페이스마다 아래 우선순위를 적용합니다.

1. 사용자 명시
2. `seed-design.json.framework`
3. 직접 의존성
   - React: `@seed-design/react`, `@seed-design/css`
   - Lynx: `@seed-design/lynx-react`, `@seed-design/lynx-css`, `@lynx-js/react`

높은 순위 단서를 낮은 순위 단서로 덮어쓰지 않습니다. 설정과 의존성이 충돌하면 묻지 않고 선택된 플랫폼을 우선순위대로 유지하되, 그 충돌 자체가 진단 대상이므로 `project-config`가 finding으로 냅니다. 같은 순위에서 React·Lynx가 동시에 잡혀 플랫폼을 정할 수 없으면 사용자에게 확인합니다. React를 기본값으로 추측하지 않습니다.

### app·library 역할

역할은 비배타적입니다. 한 워크스페이스가 앱을 실행하면서 다른 워크스페이스에 공개 진입점을 제공할 수도 있으므로 `meta.projectKinds`에 둘 다 넣을 수 있습니다.

- `app` 증거: 실제 앱 entry, dev/start 실행, 앱 framework 설정, 배포 가능한 application target
- `library` 증거: `exports`·`main`·`module`·`types` 같은 소비 진입점 **그리고** library mode·tsup·rollup·publish artifact 같은 빌드/배포 증거

`private: true`나 사내 배포는 library를 배제하지 않습니다. 반대로 `build` 스크립트 하나만으로 library라 부르지 않습니다. 어느 역할도 증명되지 않으면 `projectKinds: []`로 두고 setup·library check에 적용 제외 이유를 남깁니다.

## Step 3: 문서 로드와 사실 수집

1. 실행 문서 풀을 만들고 전체 문서 인덱스와 선택된 플랫폼 인덱스를 한 번씩 읽어 넣습니다.
2. 문서 풀의 인덱스에서 이번 scope의 룰에 필요한 문서를 찾고, leaf URL이 문서 풀에 없을 때만 읽습니다.
3. 공통 컴포넌트는 문서 풀의 전체 인덱스가 연결한 Components 문서와 각 문서의 Platform 표에서 현재 매핑을 찾습니다.

그다음 대상에서 필요한 사실만 읽습니다.

1. `seed-design.json`의 strict schema, framework, path
2. workspace `package.json`의 직접 의존성과 app/library 증거
3. hoist를 고려한 실제 설치본 package.json, peerDependencies, exports
4. snippet root의 `@file`, `@requires` 헤더
5. TypeScript paths, 번들러 alias·plugin·external, 앱 entry와 전역 CSS
6. SEED import·토큰·CSS 변수·컴포넌트 사용처와 기존 dist 증거

패키지 매니저는 대상에 가장 가까운 lockfile로 정하고(`bun` → `pnpm` → `yarn` → `npm`), 실행이 필요하면 그 매니저의 실행기를 사용합니다. 설치본을 읽을 수 없으면 선언 범위로 판정하지 않고 해당 check를 `not-verified`로 둡니다.

## Step 4: 검사 범위와 룰 실행

### 범위 선택

- "SEED 잘 쓰고 있나" 같은 일반 진단: 아래 룰 전체를 scope에 넣습니다.
- "셋업만", "라이브러리 배포 계약만" 같은 요청: 해당 category만 scope에 넣습니다.
- 탐색에 config를 읽더라도 범주 지정 요청에서 config category 룰까지 자동으로 확대하지 않습니다.

category는 `config | compatibility | setup | foundations | components | library`입니다. 룰마다 적용 조건·판정 방법·중복 경계는 해당 룰 파일에 있습니다.

| 룰 | category | 판단하는 것 |
|---|---|---|
| [project-config](rules/project-config.md) | config | 현재 CLI 설정 계약, framework 충돌, snippet path·alias 연결 |
| [package-compatibility](rules/package-compatibility.md) | compatibility | 플랫폼 패키지 설치본 조합 |
| [snippet-compatibility](rules/snippet-compatibility.md) | compatibility | 현재 패키지와 설치 스니펫의 CLI `compat` 결과 |
| [outdated-version](rules/outdated-version.md) | compatibility | 직접 설치한 패키지의 최신 세대 격차만 |
| [snippet-generation](rules/snippet-generation.md) | compatibility | 설치 스니펫과 registry의 최신 세대 차이만 |
| [project-setup](rules/project-setup.md) | setup | 선택된 플랫폼 문서가 요구하는 앱 설치·스타일 연결 |
| [foundation-contract](rules/foundation-contract.md) | foundations | 토큰 존재·공개성·내부 스타일 API 의존 |
| [no-deprecated-component](rules/no-deprecated-component.md) | components | 플랫폼에 유효한 출처가 있는 deprecated 항목만 |
| [component-guidelines](rules/component-guidelines.md) | components | 공통 디자인 문서와 매핑 가능한 플랫폼 구현의 대조 |
| [library-authors](rules/library-authors.md) | library | 공식 저자 문서가 있는 플랫폼의 peer·external·CSS·배포 계약 |

### 룰 상태

scope에 들어온 룰마다 `checks[]`를 하나 이상 만듭니다. `check.rule`은 `seed/<룰 파일 이름>` 형식입니다(예: `seed/project-config`).

- `pass`: 적용 조건이 성립하고, 정적 진단을 끝냈으며 finding이 없음. `evidence`를 씁니다.
- `fail`: 적용 조건이 성립하고 finding이 하나 이상 있음. `evidence`를 씁니다.
- `not-applicable`: 역할·사용 증거가 없거나, 정상적으로 읽은 현재 인덱스에 필요한 공식 계약이 없음. `reason`을 씁니다.
- `not-verified`: 인덱스·연결 문서·네트워크·도구·설치본·경로를 확인하지 못함. `reason`을 씁니다.

모든 check에는 판정 또는 적용 제외를 뒷받침하는 공식 `references`가 필요합니다. 문서를 발견한 check는 플랫폼 인덱스와 실제로 읽은 leaf 문서를 함께 기록하고, 문서 부재 check는 확인한 플랫폼 인덱스를 기록합니다.

각 `check.rule`은 리포트 안에서 유일해야 합니다. finding은 동일한 `rule`의 `fail` check가 있을 때만 만들고, 각 `fail` check에는 적어도 하나의 finding이 있어야 합니다. `pass`·`not-applicable`·`not-verified` check의 rule은 findings에 나오면 안 됩니다.

[component-guidelines](rules/component-guidelines.md)는 현재 공통 문서와 플랫폼 인덱스로 연결 가능한 컴포넌트마다 반복하고, rule에 컴포넌트 문서 id를 붙여 유일하게 만듭니다(예: `seed/component-guidelines/bottom-sheet`). `coverage`·`verdicts`도 채웁니다. 공식 계약을 찾지 못한 룰도 조용히 빼지 말고 해당 범주가 scope라면 `not-applicable`로 남깁니다.

### severity

- `error`: 실제 패키지·스니펫 비호환, CLI를 막는 config, 앱의 필수 setup 누락, 현재 설치본에서 해석되지 않는 공개 계약
- `warn`: deprecated 사용, 내부 component vars/API, 컴포넌트 가이드라인 이탈, peer·external·CSS 소유권 같은 라이브러리 배포 위험
- `info`: 최신 세대와의 격차, minor·patch 최신성, 알아두면 되는 교체 기회

같은 원인과 같은 수정으로 사라지는 finding은 하나로 묶고 전체 파일은 `files[]`에 둡니다. 룰 간 책임 경계는 각 룰의 "중복 경계"를 따릅니다.

## Step 5: 결과 저장

YAML을 쓰기 전에 [references/report.md](references/report.md)를 읽고 그 형식, 저장 전 의미 검증, 수정 프롬프트 계약, HTML 리포트 규칙을 따릅니다. 각 finding의 `remediation`은 그대로 복사해 전달할 수 있는 수정 프롬프트이며, 사용자가 별도로 수정을 요청하기 전에는 실행하지 않습니다.

- 대상 프로젝트에는 쓰지 않습니다. schema v2 YAML과 HTML을 같은 임시 디렉토리에 저장하고 두 경로를 알려줍니다.
- 사용자가 명시적으로 "YAML만"을 요청한 경우에만 HTML을 생략합니다.
- 여러 워크스페이스를 전체 진단하면 각 workspace마다 schema v2 YAML과 HTML을 한 쌍씩 만듭니다.
- 같은 workspace를 범주별로 나눠 검사했다면 `checks`·`findings`·`verdicts`·`coverage`·`rejected`를 합치고 findings에서 summary를 다시 계산합니다. `meta`가 다르면 합치지 않습니다.
- 채팅에는 workspace별 요약, 적용 제외·미검증 수, "먼저 할 것"과 YAML·HTML 경로만 전달합니다.

