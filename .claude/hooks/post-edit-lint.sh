#!/usr/bin/env bash
set -u

FILE_PATH="$(jq -r '.tool_response.filePath // .tool_input.file_path // .tool_input.filePath // empty')"
if [[ -z "$FILE_PATH" ]] || [[ ! -f "$FILE_PATH" ]]; then
  exit 0
fi

output="$(bun vp check --no-fmt --quiet --no-error-on-unmatched-pattern "$FILE_PATH" 2>&1)"
exit_code=$?

if [[ $exit_code -ne 0 ]]; then
  echo "$output" >&2
  exit 2
fi

exit 0
