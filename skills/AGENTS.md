# skills

SEED를 쓰는 외부 프로젝트에 `npx skills add`로 배포하는 공개 Skill이다. `.claude/skills`, `.agents/skills`는 이 디렉터리의 symlink다 → 여기를 고친다.

## 검증

- Skill 파일 경로를 바꾸면 `docs/content/ai-integration/skill/*.mdx`의 `doc-gen:file` 경로도 고치고 `bun docs:test`로 확인한다.
- `description`을 바꾸면 실제 요청 여러 개로 어느 Skill이 로드되는지 확인한다.

## 규칙

- 외부 프로젝트에서 그대로 성립하는 내용만 쓴다. 저장소 작업 절차는 해당 경로의 `AGENTS.md`에 둔다.
- 말투는 합니다체다. 문서 사이트에 그대로 노출된다.
- 공식 문서에 있는 내용은 옮겨 적지 않고 문서를 가리킨다.
- Skill은 사용자 목적으로 나눈다. 설치된 SEED 버전을 바꾸거나, 바꿀 계획을 세우거나, 바꾼 뒤 생긴 문제에 대응하면 `seed-design-upgrade`, 프로젝트 전체 진단 리포트면 `seed-design-doctor`, 나머지는 `seed-design`이다.
- 에이전트는 `description`만 보고 Skill을 고른다 → 위 경계를 각 `description`에 그 Skill이 다루지 않는 요청으로 적는다.
- Skill은 따로 설치되고 자기 디렉터리 밖을 읽지 못한다 → 다른 Skill을 가리키지 않는다. 세 Skill이 함께 쓰는 플랫폼 판별과 문서 읽기 규칙은 각 `SKILL.md`에 적고, 바꿀 때 셋을 함께 고친다.
- `SKILL.md`에는 모든 실행에 필요한 절차를 두고, 일부 분기에서만 필요한 내용은 `references/`로 옮긴다.
