# GitHub and Orca agent workflow

This repository is intended to be usable by teammates and coding agents from a
fresh GitHub checkout. Keep task briefs, evidence, and decisions in the
repository; do not depend on a coordinator's local files or terminal history.
`AGENTS.md` is the canonical provider-neutral contract.

## Research, decision, implementation

1. Read `AGENTS.md`, `HACKATHON_RUNBOOK.md`, `RULES_OF_HACK.md`, and the
   current status of `docs/ARCHITECTURE_PROPOSAL.md` and
   `docs/DESIGN_DIRECTION.md`.
2. For a material architecture or visual-system decision, the architect gives
   two or three independent research agents the same problem, constraints, and
   rubric, assigning distinct options. Research tasks are read-only: record
   dated source URLs, evidence, assumptions, trade-offs, effort ranges, and
   falsifiable acceptance checks. No product-code changes during research.
3. Normalize evidence and score each option with
   `docs/templates/ARCHITECTURE_SCORECARD_TEMPLATE.md`. The proposed weights
   are a draft; get owner approval before scoring real options. Include
   dimension-level rationale, confidence, risks, and weighted totals. Do not
   treat a total as an automatic winner.
4. The architect verifies the evidence, documents a recommendation and
   conflicts, and records the product owner's `approved`, `revise`, or
   `rejected` decision with rationale in the experiment record. Pending,
   revise, or rejected decisions do not authorize implementation.
5. After approval, the architect publishes bounded implementation tasks with
   owners, paths, dependencies, acceptance evidence, timebox, and commands.
   Each writing task uses a separate Orca worktree/branch and focused commit.
   Workers stay within assigned paths; the coordinator reviews before
   integrating.

## Roles and branch boundaries

- **Product owner:** final authority on product behavior, architecture, visual
  direction, and rubric trade-offs.
- **Architect/coordinator:** owns decision records, shared contracts, task
  dependencies, root app/scripts/lockfile, integration, and final evidence.
- **UI/UX designer:** researches references and proposes flows, tokens, and
  interaction/accessibility rules before UI implementation.
- **Frontend engineer:** implements approved browser experience in `src/ui/`
  and `src/profile/`.
- **Ranking/catalog function:** the runbook's functional work area for `data/`
  and `src/ranking/`; this does not define or expand the unresolved `BKR`
  acronym and is not an assignment based on that label.
- **BKR:** unresolved label. Do not expand it or dispatch role-specific work
  using it until the owner clarifies the meaning.
- **QA/evaluation:** owns `evaluation/`, protects held-out data, and
  independently replays the integrated flow.

The coordinator may change ownership or dependencies only by documenting the
decision. Workers do not edit outside assigned paths or merge into the
integration branch. GitHub PRs are the human-readable handoff and include the
task brief, branch/commit, changed paths, check results, evidence, and open
risks. Never push directly to `main`.

## Task brief template

```text
Goal and rubric criterion:
Dependencies / approved contract:
Allowed paths:
Excluded paths:
Acceptance evidence:
Commands:
Timebox:
Report: branch/commit, changed paths, checks/results, evidence, open risks.
```

## Integration and freeze

### Collaborator onboarding

For a teammate with no prior chat context, create a bounded issue using
[`agent-onboarding.md`](agent-onboarding.md). State the goal, owner,
dependencies, allowed and excluded paths, timebox, commands, and acceptance
evidence. The teammate starts from a clean checkout and reads the approved
decision record. The agent reports branch, commit, paths, checks, evidence, and
risks. The coordinator reviews the PR. Settled product decisions do not need
to be re-approved for each task.

Before Orca creates its worktree, fetch and verify that the selected base is
current remote main. Orca may use a stale local main branch. Record the exact
starting SHA in the task evidence.

The coordinator integrates only after checking scope, diff, and worker
evidence. Run these gates on the integration branch:

```text
npm ci
npm run check
npm test
npm run build
npm run evaluate
```

Then replay clean no-preference, puzzle, and racing profiles in the target
browser. Record OS, browser/runtime versions, first-card timing, outcomes, and
limitations from actual runs. Freeze only when the jury checklist is complete;
never replace missing evidence with estimates.

## Skills and local hook

The Orca host previously reported `lean-build`, `tdd`, `verify-and-stop`,
`surgical-patch`, `design-system`, `frontend-design`, and `ui-ux-pro-max` as
installed Codex selectors. Availability is provider-specific: each agent
checks its own environment and otherwise follows the repository templates and
commands. The “тейту/тату” skill name is unresolved; do not guess a selector.

`.githooks/pre-commit` is optional and user-provided. It runs
`git diff --cached --check`; it is not automatically enabled. A contributor
may opt in locally with `git config --local core.hooksPath .githooks`. Do not
change the hook or configure it automatically. GitHub Actions performs the
documented checks; it does not push, merge, or deploy.

## Product owner decisions

The local-first MVP and Yandex Games-inspired direction were approved by the product owner on 2026-12-12. See [decision record](decisions/0001-product-direction.md). The approval does not include backend or account features.
