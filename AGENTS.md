# Agent instructions

Read `HACKATHON_RUNBOOK.md`, `RULES_OF_HACK.md`,
`docs/AGENT_WORKFLOW.md`, and `docs/decisions/0001-product-direction.md`
before taking a task. The local-first MVP and product direction are approved.
Specific visual tokens and layouts still require design review.

## Approved boundary

Build the local TypeScript/Vite application with a guest profile, local
catalog, shared browser/CLI ranker, explainable recommendations, optional
genre onboarding, feedback, saved games, reload recovery, launch, exhaustion,
and reset. Keep the current TF-IDF and genre model as the demo default.
Do not add a backend, accounts, cross-device sync, or collaborative filtering
without a new product-owner decision. Rocchio remains experimental.

## Ownership

- Coordinator owns root scripts, lockfile, app shell, shared contracts,
  integration, README, task decomposition, and final review.
- Ranking/catalog owns `src/ranking/` and `data/catalog.json`.
- Browser experience owns `src/ui/` and `src/profile/`.
- QA owns `evaluation/` and independent replay.
- Stay in task paths. Ask the coordinator before crossing ownership.
- Use one Orca worktree per writing task. Do not push directly to main.

## Required checks

```text
npm ci
npm run check
npm test
npm run build
npm run evaluate
```

Do not claim checks or browser behavior that were not run. Report branch,
commit, changed paths, commands/results, evidence, and open risks.

## Approval

The product direction is recorded in `docs/decisions/0001-product-direction.md`.
For material changes outside that boundary, use `docs/AGENT_WORKFLOW.md`,
record evidence and owner decision, and wait for approval. Scorecard weights
remain provisional. Specific visual tokens need design review.
