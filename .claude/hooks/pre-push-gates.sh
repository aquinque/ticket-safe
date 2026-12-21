#!/usr/bin/env bash
# Claude Code PreToolUse hook: before Claude runs `git push`, run the same gates as the
# "Deploy to GitHub Pages" workflow (lint, typecheck, tests). Exit 2 blocks the push and shows Claude why. Only Claude's pushes are checked.
cmd=$(jq -r '.tool_input.command // empty')
case "$cmd" in *"git push"*) ;; *) exit 0 ;; esac
case "$cmd" in *"--dry-run"*|*"--delete"*) exit 0 ;; esac

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
export PATH="/opt/homebrew/bin:$PATH"
fail() { echo "Push blocked by .claude/hooks/pre-push-gates.sh: $1" >&2; exit 2; }

npm run lint --silent >/tmp/ts-gate-lint.txt 2>&1 || fail "npm run lint failed (see /tmp/ts-gate-lint.txt)."
npm test --silent >/tmp/ts-gate-test.txt 2>&1 || fail "npm test failed (see /tmp/ts-gate-test.txt). In a worktree with a symlinked node_modules, qrValidator.test.ts fails for setup reasons only."
npm run typecheck --silent >/tmp/ts-gate-tsc.txt 2>&1 || fail "npm run typecheck failed (see /tmp/ts-gate-tsc.txt)."
exit 0
