# tools/oxlint-plugin

저장소 전용 Oxlint JS 플러그인(`seed/*` 규칙)이다. 루트 `vite.config.ts`의 `lint.jsPlugins`가 `src/index.ts`를 상대 경로로, 빌드 없이 불러온다.

## 검증

- 규칙 테스트·타입 → `bun --filter @seed-design/oxlint-plugin test && bun --filter @seed-design/oxlint-plugin typecheck`
- 저장소 전체 → `bun vp lint --quiet`가 error 0건이어야 한다.
- 실제 오류 확인 → 규칙을 어기는 임시 파일을 대상 경로에 만들고 `bun vp lint --quiet <파일>`로 error를 본 뒤 지운다.

## 작업 절차

### 규칙을 추가할 때

1. `AGENTS.md`·`TECH.md`·`.agents/learnings/`에 이미 적힌 규칙 가운데 AST와 파일 경로만으로 판정할 수 있는 것을 고른다. 타입 정보나 런타임 결과가 필요한 규칙은 옮기지 않는다 → 문서에 둔다.
2. `src/rules/<rule-name>.ts`에 `vite-plus/lint/plugins`의 `defineRule`로 규칙 하나를 쓴다. `meta.docs.description`에 원문 문서 경로를 적고, 오류 메시지에는 대신 할 행동을 쓴다. `oxlint`·`@oxlint/plugins`를 직접 import하지 않는다 → `vite-plus/prefer-vite-plus-imports`가 막고, 설치된 Oxlint와 버전이 어긋난다.
3. `src/index.ts`의 `rules`에 `<rule-name>`으로 등록한다. 규칙 이름은 `seed/<rule-name>`이 된다.
4. 루트 `vite.config.ts`에서 켠다. 원문 규칙이 특정 경로에만 적용되면 `lint.overrides`에 그 경로로 켜고, 저장소 전체면 `lint.rules`에 둔다.
5. `src/rules/__testfixtures__/<rule-name>/`에 걸리는 파일·통과하는 파일을 두고, `src/rules/<rule-name>.test.ts`에서 `src/lint-fixture.ts`의 `lintFixture(<rule-name>)` 결과를 전체 일치로 검증한다. fixture 폴더 이름이 규칙 이름이다. `lintFixture`가 `seed/<rule-name>`만 켠 설정을 임시로 만들므로 fixture에 `.oxlintrc.json`을 두지 않는다. 검사한 파일 수도 함께 고정해 통과 fixture가 실제로 검사됐는지 확인한다.
6. `bun vp lint --quiet`로 저장소 전체 false positive가 0건인지 확인한다. 걸리는 기존 코드가 있으면 규칙 범위를 좁히거나 원문 규칙의 적용 범위를 다시 확인한다. 기존 코드를 고치는 일은 별도 변경으로 나눈다.
7. 원문 문서의 규칙은 지우지 않고 lint가 막는다는 사실을 남긴다(`TECH.md`의 `typescript/no-explicit-any` 문장처럼).

## 규칙

- 플러그인 코드는 Node type stripping이 지울 수 있는 TypeScript로만 쓴다. Oxlint가 플러그인을 빌드 없이 Node의 `import()`로 그대로 불러온다.
  - 상대 import에 확장자를 빼지 않는다 → `./rules/<rule-name>.ts`처럼 `.ts`를 적는다. 테스트의 상대 import도 같게 맞춘다.
  - 타입만 가져올 때 일반 `import`를 쓰지 않는다 → `import type`을 쓴다.
  - `enum`·`namespace`·parameter property를 쓰지 않는다 → 객체 상수·모듈·명시적 필드 대입을 쓴다.
- `RuleTester`(`vite-plus/lint/plugins-dev`)를 쓰지 않는다 → Bun 런타임을 지원하지 않아 `bun test`에서 throw한다. `lintFixture`로 실제 `vp lint`를 돌린다.
- fixture 경로에 `lib`·`dist`처럼 `.gitignore`가 무시하는 폴더 이름을 쓰지 않는다 → 커밋되지 않고 lint 대상에서도 빠진다.
