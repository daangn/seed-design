#!/usr/bin/env bash
set -u

# stdin JSON을 한 번만 읽는다.
INPUT="$(cat)"
if [ -z "$INPUT" ]; then
  exit 0
fi

# JSON 필드 추출: jq 우선, 미설치 환경에서는 python3 → node 순서로 fallback한다.
json_extract() {
  if command -v jq >/dev/null 2>&1; then
    printf '%s' "$INPUT" | jq -r '
      [
        (.tool_name // ""),
        (.cwd // ""),
        (.tool_input.filePath // .tool_input.path // .tool_input.file_path // ""),
        (.tool_input.command // "")
      ] | join("\u001f")
    ' 2>/dev/null
    return $?
  fi

  if command -v python3 >/dev/null 2>&1; then
    printf '%s' "$INPUT" | python3 -c '
import json, sys
data = json.load(sys.stdin)
ti = data.get("tool_input") or {}
fp = ti.get("filePath") or ti.get("path") or ti.get("file_path") or ""
cmd = ti.get("command") or ""
sys.stdout.write("\x1f".join([
    str(data.get("tool_name") or ""),
    str(data.get("cwd") or ""),
    str(fp),
    str(cmd),
]))
' 2>/dev/null
    return $?
  fi

  if command -v node >/dev/null 2>&1; then
    printf '%s' "$INPUT" | node -e '
const fs = require("fs");
const data = JSON.parse(fs.readFileSync(0, "utf8"));
const ti = data.tool_input || {};
const fp = ti.filePath || ti.path || ti.file_path || "";
const cmd = ti.command || "";
process.stdout.write([
  String(data.tool_name || ""),
  String(data.cwd || ""),
  String(fp),
  String(cmd),
].join("\x1f"));
' 2>/dev/null
    return $?
  fi

  return 1
}

PARSED="$(json_extract)" || exit 0
IFS=$'\x1f' read -r TOOL_NAME INPUT_CWD FILE_PATH BASH_CMD <<< "$PARSED"

if [ -z "$INPUT_CWD" ]; then
  INPUT_CWD="$(pwd)"
fi

# .gitattributes가 답하지 못하는 재생성 명령만 매핑한다.
regenerate_command() {
  local fp="$1"
  case "$fp" in
    lib/*|*/lib/*|dist/*|*/dist/*)
      printf '%s' "bun packages:build"
      ;;
    docs/*|*/docs/*)
      printf '%s' "bun docs:generate"
      ;;
    *)
      printf '%s' "bun generate:all"
      ;;
  esac
}

# 대상 경로가 속한 git worktree를 기준으로 linguist-generated 속성을 검사한다.
# 다른 worktree의 절대경로·아직 생성되지 않은 파일·디렉터리 대상 모두 처리한다.
is_generated_file() {
  local base_cwd="$1"
  local raw_path="$2"

  if [ -z "$raw_path" ]; then
    return 1
  fi

  local target
  case "$raw_path" in
    /*) target="$raw_path" ;;
    ~/*) target="$HOME/${raw_path#~/}" ;;
    *) target="${base_cwd%/}/$raw_path" ;;
  esac

  local probe="$target"
  local suffix=""
  while [ ! -d "$probe" ]; do
    local base parent
    base="$(basename "$probe")"
    parent="$(dirname "$probe")"
    if [ "$parent" = "$probe" ]; then
      return 1
    fi
    if [ -n "$suffix" ]; then
      suffix="$base/$suffix"
    else
      suffix="$base"
    fi
    probe="$parent"
  done

  local canon_probe
  canon_probe="$(cd "$probe" 2>/dev/null && pwd -P)" || return 1

  local repo_root
  repo_root="$(git -C "$canon_probe" rev-parse --show-toplevel 2>/dev/null)" || return 1

  local canon_target
  if [ -n "$suffix" ]; then
    canon_target="$canon_probe/$suffix"
  else
    canon_target="$canon_probe"
  fi

  case "$canon_target" in
    "$repo_root"/*)
      ;;
    "$repo_root")
      return 1
      ;;
    *)
      return 1
      ;;
  esac

  local rel_path="${canon_target#"$repo_root"/}"
  local check_path="$rel_path"
  if [ -d "$canon_target" ]; then
    check_path="${rel_path%/}/__guard_probe__"
  fi

  local attr_out
  attr_out="$(git -C "$repo_root" check-attr linguist-generated -- "$check_path" 2>/dev/null)" || return 1

  case "$attr_out" in
    *": set")
      return 0
      ;;
    *)
      return 1
      ;;
  esac
}

block_edit() {
  local blocked_path="$1"
  local regen
  regen="$(regenerate_command "$blocked_path")"
  cat >&2 <<EOF

╔════════════════════════════════════════════════════════════╗
║  ⛔ 생성 파일 수정 감지                                    ║
╚════════════════════════════════════════════════════════════╝

수정하려는 파일:
  ${blocked_path}

.gitattributes가 이 경로를 linguist-generated로 표시했습니다.
직접 수정하지 말고 원천 파일을 수정하세요.
원천과 생성 명령은 ARCHITECTURE.md의 「생성 파이프라인」을 보세요.

재생성 명령어:
  \$ ${regen}

이 파일이 생성물이 아니라면 .gitattributes를 고치세요.
EOF
  exit 2
}

# Bash 명령에서 리다이렉트(>, >>, >|, &>, &>>), tee, cp, mv의 대상 경로를 정적으로 추출한다.
extract_bash_write_targets() {
  local cmd="$1"
  printf '%s\n' "$cmd" | awk '
    function emit(tok) {
      if (tok == "" || tok == "-" || tok ~ /^\/dev\// || tok ~ /^&[0-9]+$/ || tok ~ /^\$/) return
      print tok
    }
    function is_sep(tok) {
      return (tok == ";" || tok == "&&" || tok == "||" || tok == "|" || tok == "\n")
    }
    function is_redir(tok) {
      return (tok == ">" || tok == ">>" || tok == ">|" || tok == "1>" || tok == "1>>" || tok == "&>" || tok == "&>>")
    }
    function flush_segment(    i, cmd_idx, cmd_name, arg_count, args, target_dir, expect_t) {
      if (seg_len == 0) return

      # 1. 리다이렉트 대상 추출 및 명령어 인자 수집
      cmd_idx = 0
      arg_count = 0
      target_dir = ""
      expect_t = 0
      for (i = 1; i <= seg_len; i++) {
        t = seg[i]
        if (is_redir(t)) {
          if (i + 1 <= seg_len) {
            emit(seg[i + 1])
            i++
          }
          continue
        }
        # 리다이렉트 연산자에 경로가 바로 붙은 경우 (예: >foo.css, >>foo.css, 1>foo.css, &>foo.css)
        if (t ~ /^(1|&)?>>(.)+$/ || t ~ /^(1|&)?>\|?(.)+$/) {
          sub(/^(1|&)?(>>|>\|?)/, "", t)
          emit(t)
          continue
        }
        if (cmd_idx == 0) {
          if (t ~ /^[A-Za-z_][A-Za-z0-9_]*=/ || t == "env" || t == "command" || t == "sudo") {
            continue
          }
          cmd_idx = i
          cmd_name = t
          continue
        }
        args[++arg_count] = t
      }

      if (cmd_idx == 0) {
        seg_len = 0
        return
      }

      # 공식 bun generate/build 명령은 예외 허용
      if (cmd_name == "bun") {
        seg_len = 0
        return
      }

      # 2. tee 대상 추출
      if (cmd_name == "tee") {
        for (i = 1; i <= arg_count; i++) {
          if (args[i] == "--") {
            for (j = i + 1; j <= arg_count; j++) emit(args[j])
            break
          }
          if (args[i] !~ /^-/) emit(args[i])
        }
      }

      # 3. cp / mv 대상 추출
      if (cmd_name == "cp" || cmd_name == "mv") {
        pos_count = 0
        for (i = 1; i <= arg_count; i++) {
          if (expect_t) {
            target_dir = args[i]
            expect_t = 0
            continue
          }
          if (args[i] == "-t") {
            expect_t = 1
            continue
          }
          if (args[i] ~ /^--target-directory=/) {
            target_dir = args[i]
            sub(/^--target-directory=/, "", target_dir)
            continue
          }
          if (args[i] == "--") {
            for (j = i + 1; j <= arg_count; j++) pos[++pos_count] = args[j]
            break
          }
          if (args[i] ~ /^-/) continue
          pos[++pos_count] = args[i]
        }
        if (target_dir != "") {
          emit(target_dir)
        } else if (pos_count >= 2) {
          emit(pos[pos_count])
        }
      }

      seg_len = 0
    }
    BEGIN {
      seg_len = 0
    }
    {
      line = $0
      n = length(line)
      i = 1
      cur = ""
      in_tok = 0
      q = ""
      while (i <= n) {
        c = substr(line, i, 1)
        c2 = (i < n) ? substr(line, i, 2) : ""
        c3 = (i + 1 < n) ? substr(line, i, 3) : ""

        if (q != "") {
          if (q == "\"" && c == "\\" && i < n) {
            cur = cur substr(line, i + 1, 1)
            i += 2
            continue
          }
          if (c == q) {
            q = ""
            i++
            continue
          }
          cur = cur c
          i++
          continue
        }

        if (c == "\x27" || c == "\"") {
          q = c
          in_tok = 1
          i++
          continue
        }

        if (c == "\\" && i < n) {
          cur = cur substr(line, i + 1, 1)
          in_tok = 1
          i += 2
          continue
        }

        if (c ~ /[ \t]/) {
          if (in_tok) {
            seg[++seg_len] = cur
            cur = ""
            in_tok = 0
          }
          i++
          continue
        }

        if (c2 == "&&" || c2 == "||") {
          if (in_tok) { seg[++seg_len] = cur; cur = ""; in_tok = 0 }
          flush_segment()
          i += 2
          continue
        }

        if (c == ";" || c == "|") {
          if (in_tok) { seg[++seg_len] = cur; cur = ""; in_tok = 0 }
          flush_segment()
          i++
          continue
        }

        if (c3 == "1>>" || c3 == "&>>") {
          if (in_tok) { seg[++seg_len] = cur; cur = ""; in_tok = 0 }
          seg[++seg_len] = c3
          i += 3
          continue
        }

        if (c2 == ">>" || c2 == ">|" || c2 == "1>" || c2 == "&>") {
          if (in_tok) { seg[++seg_len] = cur; cur = ""; in_tok = 0 }
          seg[++seg_len] = c2
          i += 2
          continue
        }

        if (c == ">") {
          if (in_tok) { seg[++seg_len] = cur; cur = ""; in_tok = 0 }
          seg[++seg_len] = ">"
          i++
          continue
        }

        cur = cur c
        in_tok = 1
        i++
      }
      if (in_tok) {
        seg[++seg_len] = cur
      }
      flush_segment()
    }
  '
}

case "$TOOL_NAME" in
  Write|Edit|MultiEdit)
    if is_generated_file "$INPUT_CWD" "$FILE_PATH"; then
      block_edit "$FILE_PATH"
    fi
    ;;
  Bash)
    if [ -n "$BASH_CMD" ]; then
      while IFS= read -r target_path; do
        if [ -n "$target_path" ] && is_generated_file "$INPUT_CWD" "$target_path"; then
          block_edit "$target_path"
        fi
      done <<EOF
$(extract_bash_write_targets "$BASH_CMD")
EOF
    fi
    ;;
esac

exit 0
