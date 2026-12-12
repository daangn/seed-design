---
name: seed-design-upgrade
description: 설치된 `@seed-design/*` 패키지나 SEED 스니펫을 다른 버전으로 올리거나 되돌리거나 서로 맞도록 바꿀 때, 업그레이드하면 무엇이 깨지는지와 작업 순서를 미리 알아야 할 때, 스니펫을 다시 받다가 로컬 수정과 충돌할 때 사용합니다. 사용자가 SEED를 언급하지 않아도 `@seed-design/*`의 버전 변경, changelog, breaking change를 다루면 해당합니다.
user-invocable: true
argument-hint: "[목표 버전 또는 패키지]"
---

# SEED Upgrade

설치된 SEED 패키지와 스니펫의 현재 상태를 공식 upgrade·changelog·CLI 문서에 연결해 업그레이드 경로를 만들고, 사용자가 요청하면 실행합니다. CLI와 registry는 데이터를 제공하고, 이 절차는 프로젝트 영향과 순서를 해석합니다.

## 플랫폼 판별

업그레이드 대상 워크스페이스마다 아래 순서로 플랫폼을 정합니다.

1. 사용자가 명시한 플랫폼: React 또는 Lynx
2. 대상 워크스페이스의 `seed-design.json.framework`
3. 대상 워크스페이스의 직접 의존성
   - React: `@seed-design/react`, `@seed-design/css`
   - Lynx: `@seed-design/lynx-react`, `@seed-design/lynx-css` 또는 `@lynx-js/react`

높은 순위의 명확한 단서를 낮은 순위의 단서로 덮어쓰지 않습니다. 같은 대상 안에서 설정과 의존성이 충돌하면 설정이 낡았을 수 있으므로 사용자에게 확인합니다.

모노레포에서는 루트 `package.json`만 보지 말고 요청 대상 워크스페이스를 먼저 찾습니다. React와 Lynx 워크스페이스가 함께 발견되거나 대상 경로가 불명확하면, 작업을 시작하기 전에 어느 워크스페이스 또는 플랫폼인지 묻습니다. 단서가 없거나 한 단계에서 여러 플랫폼이 동시에 잡혀도 묻습니다. 불확실한 상황에서 React를 기본값으로 사용하지 않습니다.

패키지 매니저는 대상 워크스페이스에 가장 가까운 lockfile로 정합니다(`bun` → `pnpm` → `yarn` → `npm`). `@seed-design/*` 버전은 `package.json`의 선언 범위가 아니라 hoist를 고려한 실제 설치본에서 읽습니다. node_modules와 lockfile을 모두 읽을 수 없을 때만 선언 범위 하한을 임시 입력으로 쓰고, 과다 보고 가능성을 밝힙니다.

## 공식 문서 읽기

버전 경계·changelog 경로·호환표·CLI 명령과 플래그를 스킬에 복사하지 않습니다. 요청할 때마다 아래 인덱스를 먼저 읽고, 인덱스가 제공한 링크를 그대로 따라갑니다.

- 전체 문서 인덱스: `https://seed-design.io/llms.txt`
- React 문서 인덱스: `https://seed-design.io/react/llms.txt`
- Lynx 문서 인덱스: `https://seed-design.io/lynx/llms.txt`

1. 전체 문서 인덱스에서 선택된 플랫폼의 현재 진입점을 찾습니다.
2. 선택된 플랫폼 인덱스에서 upgrade·migration·changelog·CLI·Commands·Configuration·registry 문서를 찾습니다. 공유 라이브러리이면 Library Authors 또는 같은 역할의 배포 계약 문서도 찾습니다.
3. 인덱스가 제공한 leaf URL과 문서가 안내한 CLI id만 사용합니다. 기억한 경로나 URL 조합으로 leaf 문서를 만들지 않습니다.
4. 인덱스를 정상적으로 읽었는데 관련 문서가 없으면 공식 경로가 없다고 알립니다. 인덱스나 연결 문서를 읽지 못했으면 부재로 확정하지 않고, 읽지 못한 문서를 사용자에게 알리고 멈춥니다.

다른 플랫폼의 문서·옵션·호환표를 이식하지 않습니다. CLI 문서가 다른 플랫폼 트리 아래에 있더라도 본문이 선택된 플랫폼 지원을 명시할 때만 사용합니다.

문서를 읽는 통로는 Docs MCP(`@seed-design/docs-mcp`), CLI의 `docs` 명령, URL 직접 읽기 중 무엇이든 됩니다. 모두 같은 인덱스와 문서를 읽으므로 이 절의 판단 규칙은 통로와 관계없이 똑같이 적용합니다. CLI `docs`를 쓸 때는 URL 경로와 CLI id가 같다고 가정하지 말고, id를 확정할 수 없으면 인덱스의 URL을 직접 읽습니다. 도구가 문서를 요약해 돌려주면 판정 근거가 되는 문장은 원문으로 확인합니다.

스니펫 registry는 선택한 플랫폼 namespace만 사용합니다. 개별 스니펫 경로는 `{itemId}/index.json`이 아니라 `{itemId}.json`입니다.

```text
https://seed-design.io/__registry__/{react|lynx}/{registryId}/index.json
https://seed-design.io/__registry__/{react|lynx}/{registryId}/{itemId}.json
```

## Workflow

### 1. 대상과 버전 확정

- 위 플랫폼 판별대로 플랫폼, 워크스페이스, 패키지 매니저, 실제 설치본 버전을 확정합니다.
- 목표 버전이 없으면 현재 registry latest와 사용자가 원하는 업그레이드 범위를 확인합니다.

### 2. 현재 호환 진단

- 구현·스타일 패키지 조합은 실제 설치본 peerDependencies를 먼저 봅니다. 현재 버전 구간에 별도 호환표가 필요하다고 upgrade 문서가 명시하면 인덱스가 연결한 그 표를 읽습니다.
- 스니펫 호환은 현재 CLI 문서가 안내하는 읽기 전용 호환 검사로 설치 스니펫의 `@requires`와 패키지 버전을 대조합니다. 스니펫 검사 결과로 패키지 조합까지 통과했다고 판단하지 않습니다.
- 문서와 metadata가 충돌하면 둘 다 근거로 남기고 임의로 버전 규칙을 만들지 않습니다.

### 3. 변경사항 수집

- 플랫폼 인덱스가 연결한 changelog에서 현재 설치본 이후 목표 버전까지의 항목을 가져옵니다. 문서가 제공하는 package slug·버전 조회 방식을 그대로 사용하고, 목표 버전보다 높은 항목은 SemVer로 걸러 냅니다.
- breaking, 재설치 필요, 동작 변경, updated dependencies를 구분합니다.

### 4. 프로젝트 영향 분석

- 변경된 컴포넌트·prop·토큰·API를 실제 코드에서 찾습니다.
- 패키지·스니펫·내부 스타일 API 영향을 분리합니다.
- 사용하지 않는 변경은 영향 없음으로, 코드 밖 확인이 필요한 항목은 미검증으로 남깁니다.

### 5. 경로와 순서 제시

1. 공식 호환 계약에 맞는 패키지 조합
2. breaking 변경 대응
3. 현재 CLI 문서가 지목한 스니펫 갱신
4. 호환 검사와 프로젝트 테스트

공유 라이브러리는 현재 저자 문서가 요구하는 peer·external·CSS 배포 계약도 함께 반영합니다.

### 6. 실행

사용자가 실제 수정을 요청하기 전에는 설치·갱신 명령을 실행하지 않고, 대상 프로젝트의 패키지 매니저로 된 명령만 제시합니다.

- 스니펫은 현재 CLI 문서가 대상 버전용 스니펫이나 registry 선택 방식을 제공할 때 그 방식만 사용합니다.
- 파일이 달라 충돌하면 문서가 제공하는 backup·overwrite·skip 동작을 확인합니다. 로컬 커스터마이징이 있으면 복구 가능한 backup 방식을 우선 제안하고, 실제 변경 전 사용자 요청을 확인합니다.
- 작은 컴포넌트 단위로 갱신하고 동작·스타일을 검증한 뒤 다시 호환 검사를 실행합니다.

## 판정 경계

- 스니펫의 현재 패키지 호환 → CLI 호환 검사
- 패키지끼리의 호환 → 설치본 metadata와 현재 공식 호환 문서
- 최신 스니펫 세대와의 차이 → canonical registry와 현재 공식 세대 근거
- 로컬 코드 차이 → 자동 덮어쓰기 근거가 아니라 merge 대상

## 보고 형식

- 현재/목표 패키지와 근거 문서
- 즉시 수정할 호환 오류
- 버전 경계별 breaking과 영향 파일
- 스니펫 재설치·merge 대상
- 미적용·미검증 항목과 이유
- 단계별 실행·검증 순서
