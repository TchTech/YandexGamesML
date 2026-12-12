# Tasks

## 1. Resolve owner decisions

- [x] 1.1 Record the safe deferrals in `design.md`: keep `BKR` and “тейту/тату” unresolved, use only verified skill selectors, and leave scorecard weights as a draft pending owner approval; verify no new task is assigned using an assumed acronym or selector.
- [x] 1.2 Record that the owner approved the documentation/CI scope by requesting application, while product architecture and visual direction remain pending separate approval; verify this change does not alter UI or ranking behavior.

## 2. Publish portable agent guidance

- [x] 2.1 Update `AGENTS.md` with the approved research/approval/implementation gates, role boundaries, GitHub handoff format, skill fallback, and required commands; review it against `docs/AGENT_WORKFLOW.md` for consistency.
- [x] 2.2 Add `CLAUDE.md` that directs Claude sessions to `AGENTS.md` as the canonical project contract; verify the files do not contain conflicting instructions.
- [x] 2.3 Add repository experiment and scorecard templates under `docs/` with source/date, assumptions, competing options, dimension scores, confidence, risks, architect recommendation, and owner decision fields; verify a sample completed comparison can be recorded without implementation changes.
- [x] 2.4 Update `docs/AGENT_WORKFLOW.md` to document the approved experiment lifecycle, Orca skill availability/fallbacks, GitHub PR reporting, and optional hook opt-in; verify `.githooks/pre-commit` remains unchanged and `core.hooksPath` stays unset.

## 3. Add GitHub validation

- [x] 3.1 Add `.github/workflows/ci.yml` for pull requests and pushes to `main`, pinned to the approved Node runtime, running `npm ci`, `npm run check`, `npm test`, `npm run build`, and `npm run evaluate`; verify workflow syntax and that each command is present.
- [x] 3.2 Run all five documented commands from a clean dependency install and confirm the workflow does not push, merge, or deploy.

## 4. Review and handoff

- [x] 4.1 Review the final diff for scope, approval-gate consistency, and preservation of user-owned hook/configuration; record evidence and unresolved risks in the final handoff and any owner-opened GitHub PR.
