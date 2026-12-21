#!/usr/bin/env bash
# Claude Code PreToolUse hook: before Claude runs `git push`, run the same gates as the
# "Deploy to GitHub Pages" workflow, with the REAL typecheck (CI's `tsc --noEmit` checks
# no file). Exit 2 blocks the push and shows Claude why. Only Claude's pushes are checked.
cmd=$(jq -r '.tool_input.command // empty')
case "$cmd" in *"git push"*) ;; *) exit 0 ;; esac
case "$cmd" in *"--dry-run"*|*"--delete"*) exit 0 ;; esac

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
export PATH="/opt/homebrew/bin:$PATH"
fail() { echo "Push blocked by .claude/hooks/pre-push-gates.sh: $1" >&2; exit 2; }

npm run lint --silent >/tmp/ts-gate-lint.txt 2>&1 || fail "npm run lint failed (see /tmp/ts-gate-lint.txt)."
npm test --silent >/tmp/ts-gate-test.txt 2>&1 || fail "npm test failed (see /tmp/ts-gate-test.txt). In a worktree with a symlinked node_modules, qrValidator.test.ts fails for setup reasons only."
errors=$(npx tsc --noEmit -p tsconfig.app.json 2>&1 | grep -c "error TS")
baseline=$(cat .claude/tsc-baseline 2>/dev/null || echo 0)
if [ "$errors" -gt "$baseline" ]; then
  fail "real typecheck has $errors errors, more than the $baseline in .claude/tsc-baseline. Run: npx tsc --noEmit -p tsconfig.app.json"
fi
if [ "$errors" -lt "$baseline" ]; then
  echo "Typecheck errors went down to $errors: lower .claude/tsc-baseline to $errors in this commit." >&2
fi
exit 0
