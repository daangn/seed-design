# skills

SEED를 쓰는 외부 프로젝트에 배포하는 공개 Skill의 원천이다. `.claude/skills`, `.agents/skills`는 이 디렉터리를 가리키는 symlink다 → symlink 쪽 경로를 고치지 말고 여기를 고친다.

## 검증

- reference·rule 파일명·경로나 다른 문서가 링크하는 제목을 바꿨으면 `SKILL.md`와 `docs/content/ai-integration/skill/*.mdx`에서 옛 경로·anchor를 검색해 함께 고친다. 문서가 `doc-gen:file`로 Skill 파일을 직접 읽으므로 `bun docs:test`로 확인한다.

## 규칙

### 디렉터리

- 이 디렉터리에는 외부 사용자용 공개 Skill만 둔다. 저장소 작업 절차를 담은 Skill을 추가하지 않는다 → 저장소 규칙은 가장 좁은 경로의 `AGENTS.md`에 둔다.
- Skill 디렉터리는 kebab-case로 만들고 `SKILL.md`를 둔다. 부가 자료는 해당 Skill의 `references/`, `rules/`, `assets/`에 두고 상대 경로는 Skill 디렉터리 기준으로 쓴다.
- `seed-design*` Skill은 `docs/content/ai-integration/skill/`에 그대로 노출되고 `npx skills add`로 배포된다. 저장소의 학습 경로나 저장소 내부 절차를 넣지 않는다 → 외부 프로젝트에서 그대로 성립하는 내용만 쓴다.
- 말투는 합니다체다. 공개 문서와 함께 노출되기 때문이다.

### Skill 경계

- `seed-design*` Skill은 사용자의 목적으로 나눈다. 설치된 SEED 버전을 바꾸거나 바꿀 계획을 세우면 `seed-design-upgrade`, 아니면서 결과물이 프로젝트 상태 판정이면 `seed-design-doctor`, 둘 다 아니면 `seed-design`이다. 새 내용은 이 기준으로 한 Skill에만 둔다.
- 사용자는 Skill 하나만 설치할 수 있고 Skill은 자기 디렉터리 밖을 읽지 못한다. 그래서 플랫폼 판별과 공식 문서 읽기 규칙은 각 `SKILL.md`에 따로 적는다 → 이 규칙을 바꾸면 세 `SKILL.md`를 같은 커밋에서 함께 고친다. 다른 Skill의 이름이나 파일을 가리키지 않는다.

### `SKILL.md`

- frontmatter에는 `name`과 `description`을 둔다. `description`은 작업 범위를 나열하지 말고 모델이 호출해야 하는 상황만 짧고 구체적으로 쓴다.
- 본문은 최소 라우터다: 적용 조건, 필요한 입력, 결과, 승인·중단 경계, reference 연결만 둔다. 세부 workflow·예시·긴 배경은 필요한 분기에서만 읽히는 reference로 옮긴다.
- 다른 Skill보다 먼저 선택되도록 유도하는 표현을 넣지 않는다 → 겹치는 Skill은 사용자 요청과 실제 파일·플랫폼·workflow 조건으로 구분한다.
- 특정 모델·에이전트 버전에 의존하는 절차를 기본값으로 두지 않는다 → 같은 결과를 내는 가장 단순한 절차를 쓰고, 불필요한 질문·전체 탐색·반복 검증을 요구하지 않는다.
