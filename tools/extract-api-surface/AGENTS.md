# tools/extract-api-surface

지정한 workspace 패키지의 공개 API 표면을 추출하는 CLI다. 사용법과 출력 규칙은 `README.md`를 따른다.

## 검증

- `bun --filter @seed-design/extract-api-surface test && bun --filter @seed-design/extract-api-surface typecheck`

## 규칙

- 실행 진입점은 `src/cli.ts` 하나다. 인자 해석과 파일 입출력만 두고 추출과 렌더링은 모듈로 분리한다.
- 테스트는 대응하는 구현 옆에 `*.test.ts`로 둔다.
- program에는 대상 패키지와 그 workspace 의존성 closure만 넣는다. 패키지 경계를 넘는 import는 선언된 의존성을 거치므로 이것으로 충분하고, docs처럼 무관한 패키지의 선언이 해석 실패를 일으키지 않는다.
- `typescript`는 루트 devDependency를 사용한다. 추출은 `lib/`·`dist/` 대신 대응하는 소스를 읽는다.
- 모듈 해석은 `src/program.ts`가 맡는다. 해석 실패는 추출을 멈추는 오류로 다루고, 새로 생긴 해석 공백은 해석 규칙을 고쳐서 메운다.
- 출력은 두 시점을 같은 순서로 정렬해야 diff가 의미를 가진다. export·멤버·패키지는 이름순으로 정렬하고, union 멤버는 출력 전에 정렬한다.
- 렌더링 형식을 바꾸면 모든 PR의 diff가 형식 변화로 채워진다. CI는 base와 head를 PR 쪽 CLI 하나로 추출하므로 형식 변경 PR 자체의 diff는 비지만, 그 PR에서 전체 출력 차이를 직접 확인한다.
- 테스트는 실제 저장소 패키지가 아니라 임시 디렉터리에 만든 fixture 모노레포를 입력으로 쓰고, 렌더링 결과는 전체 일치로 검증한다.
