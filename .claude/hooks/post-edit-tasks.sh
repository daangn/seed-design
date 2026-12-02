#!/bin/bash
FILE_PATH=$(jq -r '.tool_response.filePath')

EXECUTED_COMMANDS=()

# Function to run command and exit with code 2 on failure (so Claude sees the error)
run_with_feedback() {
  local output
  output=$("$@" 2>&1)
  local exit_code=$?

  if [[ $exit_code -ne 0 ]]; then
    echo "$output" >&2
    exit 2
  fi

  EXECUTED_COMMANDS+=("$*")
}

# ============================================================
# AGENTS.md
# ============================================================
if [[ "$FILE_PATH" == */AGENTS.md || "$FILE_PATH" == "AGENTS.md" ]]; then
  CHECKOUT_ROOT=$(git -C "$(dirname "$FILE_PATH")" rev-parse --show-toplevel 2>/dev/null || true)
  if [[ -n "$CHECKOUT_ROOT" && -f "$CHECKOUT_ROOT/scripts/check-agents-md.ts" ]]; then
    run_with_feedback bun "$CHECKOUT_ROOT/scripts/check-agents-md.ts" "$FILE_PATH"
    LINE_COUNT=$(wc -l < "$FILE_PATH" | tr -d ' ')
    jq -n --arg path "$FILE_PATH" --arg lines "$LINE_COUNT" '{
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext: ("AGENTS.md 기계 검사 통과 (" + $path + ", " + $lines + "줄). 아래 작성 원칙을 확인하라:\n- 현재 기준으로 유효한 내용만 남겼는가\n- 과거 사정·장황한 배경·일반론이 없는가\n- 상위 AGENTS.md·ARCHITECTURE.md·TECH.md와 겹치지 않는가")
      }
    }'
  fi
  exit 0
fi

# ============================================================
# docs
# ============================================================
if [[ "$FILE_PATH" == *"docs/registry/"* ]]; then
  run_with_feedback bun --filter @seed-design/docs generate:registry
fi

# ============================================================
# packages
# ============================================================
if [[ "$FILE_PATH" == *"packages/rootage/"* ]]; then
  run_with_feedback bun rootage:generate
  run_with_feedback bun qvism:generate

elif [[ "$FILE_PATH" == *"packages/qvism-preset/"* ]]; then
  run_with_feedback bun qvism:generate

elif [[ "$FILE_PATH" == *"packages/react-headless/"* ]]; then
  run_with_feedback bun headless:build
  run_with_feedback bun --filter @seed-design/react build

elif [[ "$FILE_PATH" == *"packages/react/"* ]]; then
  run_with_feedback bun --filter @seed-design/react build

elif [[ "$FILE_PATH" == *"packages/figma/"* ]]; then
  run_with_feedback bun --filter @seed-design/figma build

elif [[ "$FILE_PATH" == *"packages/cli/"* ]]; then
  run_with_feedback bun --filter @seed-design/cli build

elif [[ "$FILE_PATH" == *"packages/stackflow/"* ]]; then
  run_with_feedback bun --filter @seed-design/stackflow build
fi

# ============================================================
# ecosystem
# ============================================================
if [[ "$FILE_PATH" == *"ecosystem/rootage/"* ]]; then
  run_with_feedback bun --filter @seed-design/rootage-core build
  run_with_feedback bun --filter @seed-design/rootage-cli build
elif [[ "$FILE_PATH" == *"ecosystem/qvism/"* ]]; then
  run_with_feedback bun --filter @seed-design/qvism-core build
  run_with_feedback bun --filter @seed-design/qvism-cli build
fi

# ============================================================
# Success feedback (only if any commands were executed)
# ============================================================
if [[ ${#EXECUTED_COMMANDS[@]} -gt 0 ]]; then
  echo "✓ All tasks completed successfully:" >&2
  for cmd in "${EXECUTED_COMMANDS[@]}"; do
    echo "  - $cmd" >&2
  done
  exit 2
fi
