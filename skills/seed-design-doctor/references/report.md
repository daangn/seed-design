# Doctor 리포트 형식

Doctor 결과를 YAML과 HTML로 기록하는 계약입니다.

## YAML

결과의 단일 원천은 schema v2 YAML입니다. 스키마는 `assets/doctor-report.schema.json`입니다.
예시의 `{...LeafUrlResolvedFromIndex}`는 실행 시 선택한 플랫폼 인덱스에서 찾은 실제 leaf URL로 바꿉니다.

```yaml
schemaVersion: 2
meta:
  target: /path/to/project
  workspace: packages/ui            # 모노레포일 때만
  framework: react
  projectKinds: [app, library]       # 비배타적. 증거가 없으면 []
  date: "2026-08-16"                # string 유지를 위해 따옴표 사용
  seed:
    installed: { "@seed-design/react": 2.3.0, "@seed-design/css": 2.5.0 }
    latest: { "@seed-design/react": 2.3.0, "@seed-design/css": 2.5.0 }
    snippetRoot: ./src/seed-design
summary: { error: 0, warn: 1, info: 0 }
checks:
  - rule: seed/project-config
    category: config
    status: pass
    evidence: seed-design.json의 framework·path와 alias가 일치함
    references:
      - https://seed-design.io/react/llms.txt
      - "{configurationLeafUrlResolvedFromIndex}"
  - rule: seed/library-authors
    category: library
    status: fail
    evidence: package.json은 소비 진입점을 내보내지만 SEED가 dependencies에 선언됨
    references:
      - https://seed-design.io/react/llms.txt
      - "{libraryAuthorsLeafUrlResolvedFromIndex}"
  - rule: seed/snippet-generation
    category: compatibility
    status: not-applicable
    reason: 설치 스니펫이 없음
    references:
      - https://seed-design.io/react/llms.txt
findings:
  - rule: seed/library-authors
    severity: warn
    message: 소비 가능한 패키지가 @seed-design/react를 dependencies에 선언합니다.
    file: packages/ui/package.json
    references:
      - https://seed-design.io/react/llms.txt
      - "{libraryAuthorsLeafUrlResolvedFromIndex}"
    remediation: |-
      다음 SEED Doctor finding을 수정해 주세요.

      대상 프로젝트: /path/to/project
      대상 파일: packages/ui/package.json
      문제: 소비 가능한 패키지가 @seed-design/react를 dependencies에 선언합니다.

      요구사항:
      - 공식 Library Authors 문서에서 현재 설치본과 호환되는 peer 범위를 확인해 @seed-design/react 선언을 옮겨 주세요.
      - 번들러 external 설정과 소비자의 CSS import 계약도 같은 문서 기준으로 맞춰 주세요.
      - 공개 API와 관련 없는 파일은 변경하지 마세요.

      근거:
      - https://seed-design.io/react/llms.txt
      - {libraryAuthorsLeafUrlResolvedFromIndex}

      먼저 저장소의 AGENTS.md와 package scripts를 확인하세요. 수정 후 package scripts에서 변경 범위에 맞는 검증을 선택해 실행하고 결과를 알려 주세요.
coverage: []
verdicts: []
rejected: []
```

### 필드 관계

- `checks`: 실제 검사 범위. 통과·실패·적용 제외·미검증을 모두 보여 줍니다.
- `findings`: 고칠 것만. `checks.status: fail`인 룰에서 나옵니다.
- `findings[].remediation`: finding 하나를 별도 수정 요청으로 전달할 수 있는 완결된 프롬프트입니다. Doctor가 프롬프트를 실행했다는 뜻은 아닙니다.
- `summary`: findings를 severity별로 다시 센 값입니다. 손으로 추정하지 않습니다.
- `verdicts`: component-guidelines의 기준별 판정 전체. `pass | fail | unknown | not-verified`를 유지합니다.
- `coverage`: component-guidelines 컴포넌트마다 1단계 기계 수집 기준 수(`expected`), `verdicts`에 실제로 나온 1단계 기준 수(`judged`), 2단계 판단 보충 수(`derived`). `expected != judged`면 기준을 건너뛴 실행 결함입니다.
- `rejected`: 실제 검토했지만 공식 기준이 허용하거나 증거가 부족해 finding으로 만들지 않은 후보입니다.

### 저장 전 의미 검증

JSON Schema는 배열 간 동적 `rule` 일치를 표현하지 못하므로, YAML을 저장하기 전에 다음 의미 검증을 별도로 수행합니다.

1. `checks[].rule`이 중복되지 않음
2. 모든 `findings[].rule`에 동일한 rule의 `fail` check가 정확히 하나 있음
3. 모든 `fail` check에 동일한 rule의 finding이 적어도 하나 있음
4. `summary`가 findings의 severity별 개수와 일치하고, 모든 `coverage`의 `expected == judged`임

하나라도 실패하면 리포트를 완료한 것으로 보고하지 말고 판정·집계를 먼저 바로잡습니다.

### verdict의 unknown

`verdicts.unknown`은 문서 임계값 부재·런타임 의존·코드 밖 정보·문서 충돌처럼 기준별 판정이 불가능할 때 사용합니다. 룰 실행 자체의 적용 여부를 나타내는 `checks.status`와 혼동하지 않습니다.

`verdicts.unknownReason`은 다음 네 값으로 이유와 조치 주체를 보존합니다.

- `no-threshold`: 문서가 위반 임계값을 정하지 않음. 조치 주체는 SEED 문서입니다.
- `runtime-dependent`: 런타임 데이터에 따라 달라짐. 조치 주체는 프로젝트입니다.
- `not-in-code`: 코드만으로 확인할 수 없음. 조치 주체는 프로젝트입니다.
- `doc-conflict`: 공식 문서 문장끼리 충돌하거나 두 가지로 읽힘. 조치 주체는 SEED 문서입니다.

### component-guidelines finding 연결

component-guidelines finding은 1단계 기계 기준에서 나왔으면 `criterionIds`, 2단계 판단 기준에서 나왔으면 `criterion`으로 verdict와 연결합니다. `criterion`에 id 문자열을 섞지 않습니다. 같은 기준의 위반이 여러 파일에 있으면 파일별로 내되, 공유 구현 하나가 원인이거나 수정 한 번으로 모두 사라지면 대표 `file` 한 건과 `files[]` 전체 목록으로 묶습니다.

`rejected`는 실제로 살펴본 후보만 적습니다. 공식 문서가 허용하거나, 증거가 부족하거나, 역할이 다른 구현이거나, 의도적인 도메인 선택으로 보이는 경우에 candidate·reason·file을 남깁니다. 칸을 채우기 위해 후보를 만들지 않습니다.

### 수정 프롬프트 계약

각 finding의 `remediation`은 설명문이 아니라 그대로 복사해 코딩 에이전트에 전달할 수 있는 명령형 프롬프트로 씁니다. 하나의 프롬프트만 읽어도 수정 범위를 이해할 수 있도록 다음을 포함합니다.

1. `meta.target`과 finding의 `file`, 값이 있으면 `line`
2. finding의 `message`로 확인한 문제
3. 공식 문서에서 도출한 구체적인 수정 요구사항
4. 관련 없는 파일·공개 API·사용자 변경을 보존하는 제약
5. finding의 `references` 전체
6. 저장소 지침과 package scripts를 먼저 확인하고 변경 범위에 맞게 검증하라는 요청

존재하지 않는 명령·파일·대체 API를 프롬프트에 추측해서 넣지 않습니다. 확인한 것만 쓰고, 확인하지 못한 부분은 공식 문서를 확인하라고 적습니다. 여러 finding이 같은 원인과 한 번의 수정으로 해결되면 기존 묶음 규칙대로 하나의 finding과 하나의 프롬프트를 만듭니다. Doctor는 이 프롬프트를 생성만 하며, 사용자가 실제 수정을 요청하기 전에는 실행하지 않습니다.

## HTML 리포트

스키마와 저장 전 의미 검증을 통과한 YAML만 입력으로 사용해 `assets/report-template.html`의 구조를 채웁니다. HTML에서 판정이나 집계를 별도로 만들지 않습니다. 렌더링에 실패하면 검증된 YAML은 보존하고 실패 이유를 알리며, HTML까지 생성된 것처럼 보고하지 않습니다.

- 한 파일로 완결합니다. CDN·외부 폰트·JavaScript를 쓰지 않고 `<details>`로 접습니다.
- "먼저 할 것" 다음에 **범주별 검사 범위**를 보여 줍니다.
- `not-applicable`·`not-verified` 이유와 references를 숨기지 않습니다.
- 기존 finding 근거·수정 프롬프트, 판정 표, coverage, 기각 목록, severity count를 보존합니다.
- footer에 대상 코드를 수정하지 않았음을 명시합니다.
