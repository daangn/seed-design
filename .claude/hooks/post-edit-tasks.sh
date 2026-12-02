#!/usr/bin/env bash
set -u

FILE_PATH="$(jq -r '.tool_response.filePath // .tool_input.file_path // .tool_input.filePath // empty')"
if [[ -z "$FILE_PATH" ]]; then
  exit 0
fi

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
# docs
# ============================================================
if [[ "$FILE_PATH" == *"docs/registry/"* ]]; then
  run_with_feedback bun docs:generate
fi

# ============================================================
# packages
# ============================================================
if [[ "$FILE_PATH" == *"packages/rootage/"* ]]; then
  run_with_feedback bun rootage:generate
  run_with_feedback bun qvism:generate

elif [[ "$FILE_PATH" == *"packages/qvism-preset/"* ]]; then
  run_with_feedback bun qvism:generate

elif [[ "$FILE_PATH" == *"packages/lynx-qvism-preset/"* ]]; then
  run_with_feedback bun qvism:generate

elif [[ "$FILE_PATH" == *"packages/react-headless/"* ]]; then
  run_with_feedback bun headless:build
  run_with_feedback bun --filter @seed-design/react build

elif [[ "$FILE_PATH" == *"packages/react/"* ]]; then
  run_with_feedback bun --filter @seed-design/react build

elif [[ "$FILE_PATH" == *"packages/lynx-react-headless/"* ]]; then
  run_with_feedback bun lynx-headless:build
  run_with_feedback bun --filter @seed-design/lynx-react build

elif [[ "$FILE_PATH" == *"packages/lynx-react/"* ]]; then
  run_with_feedback bun --filter @seed-design/lynx-react build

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
  summary="✓ All tasks completed successfully:"
  for cmd in "${EXECUTED_COMMANDS[@]}"; do
    summary+=$'\n'"  - $cmd"
  done
  jq -n --arg ctx "$summary" '{
    hookSpecificOutput: {
      hookEventName: "PostToolUse",
      additionalContext: $ctx
    }
  }'
fi

exit 0
