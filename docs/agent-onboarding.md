# Collaborator task brief

Use this brief when a teammate starts from a clean clone without project chat
history. The coordinator replaces the bracketed fields before assigning work.

## Start from current main

Before creating an Orca worktree, fetch the repository and verify that the
selected base is the current remote default branch:

```sh
git fetch origin
git rev-parse origin/main
gh api repos/TchTech/YandexGamesML/branches/main --jq .commit.sha
```

The two commit IDs must match. Create the worktree from `origin/main`, not a
possibly stale local `main`. If they differ, fast-forward local main when it
is safe, or use the current remote commit as the worktree base. Report the
starting SHA in the completion report.

## Task

- Goal and user story: [one observable outcome]
- Owner: [role or teammate]
- Dependencies: [issue/decision IDs, or none]
- Timebox: [estimate]

## Read first

1. `AGENTS.md`
2. `docs/decisions/0001-product-direction.md`
3. `HACKATHON_RUNBOOK.md` and `RULES_OF_HACK.md`
4. The relevant contract, product requirement, and linked issue

If the task conflicts with an approved decision, stop and report the conflict
to the coordinator. Do not ask the product owner to repeat a settled decision.

## Boundaries

- Allowed paths: [explicit paths]
- Excluded paths: all other paths, including shared contracts unless assigned
- Work in a separate Orca worktree and feature branch.
- Do not push to `main` or send messages outside Orca without authorization.

## Acceptance

- Observable result: [testable behavior or document evidence]
- Automated checks: `npm ci`, `npm run check`, `npm test`,
  `npm run build`, `npm run evaluate` as relevant to the change
- Manual evidence: [replay steps, screenshots or measurements]

## Completion report

Include branch and commit, changed paths, commands and results, acceptance
evidence, and remaining risks. A task is complete after coordinator review.
