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
        additionalContext: ("AGENTS.md mechanical checks passed (" + $path + ", " + $lines + " lines). Self-review before moving on:\n- Keep only rules valid for the current codebase\n- Remove past history, verbose background, and generic advice\n- Avoid duplicating parent AGENTS.md, ARCHITECTURE.md, or TECH.md")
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
