# Design

## Context

See `proposal.md` for motivation. The repository has an early local TypeScript/Vite MVP and root npm scripts. `AGENTS.md` and the architecture/design drafts exist, but no approved architecture decision is recorded. Orca reports design and build skills installed for Codex; these selectors are provider-specific and not guaranteed in a teammate's environment. `.githooks/pre-commit` already runs `git diff --cached --check`, while `core.hooksPath` is unset.

## Goals / Non-Goals

**Goals:**

- Compare a small number of architecture/design options using equal research briefs and source-backed evidence.
- Score options against the project rubric and local-demo constraints without allowing an agent score to replace product-owner approval.
- Give GitHub contributors and Claude/Copilot agents consistent role boundaries, checks, handoff format, skill fallbacks, and hook setup instructions.
- Add CI for the commands the project already uses.

**Non-Goals:**

- Change product architecture, UI, ranking, catalog, profile behavior, or current hook implementation.
- Install provider-specific skills, enable Git hooks automatically, or grant agents permission to merge/push.
- Make architecture selection autonomous; the scorecard informs a human decision.

## Decisions

### Research-first experiment loop

Use the following gated flow:

```text
Shared problem brief + rubric
             |
             v
  2-3 independent research agents
  (different options, no code changes)
             |
             v
  Evidence normalization and review
             |
             v
  Independent scorecard + risks
             |
             v
  Architect recommendation
             |
             v
  Product-owner approve / revise / reject
             |
             v
  Owned implementation tasks and PRs
             |
             v
  Integration checks + independent QA
```

Researchers receive the same constraints, target files, and question. Each
reports a distinct option, source URLs and access date, assumptions, trade-offs,
estimated effort as a range, and falsifiable acceptance checks. They do not
modify product code or see another researcher's conclusions before their own
option is recorded. The architect checks citations and compares equivalent
evidence; unsupported assertions are marked unknown rather than scored as fact.

Limit a decision to at most three viable options, including the status quo when
useful. The evaluator scores each option from 0 to 5 on:

| Dimension | Weight |
| --- | ---: |
| Fit to the applicable hackathon rubric and user journey | 30% |
| Evidence quality and measurement validity | 20% |
| Local-demo feasibility, time, and dependency cost | 15% |
| UX, accessibility, and responsive behavior | 15% |
| Ownership boundaries and parallel integration risk | 10% |
| Maintainability and GitHub/team portability | 10% |

For each score, include evidence, a one-sentence rationale, and confidence
(high/medium/low). Report weighted totals and unresolved risks, but do not
auto-select a winner. The architect may recommend an option only after reviewing
the evidence and disclosing conflicts or missing research. The owner records
`approved`, `revise`, or `rejected` plus a short rationale. No implementation
task is dispatched for a decision marked `revise`, `rejected`, or pending.

### Role and ownership model

The project owner is the final product/architecture authority. The architect
owns the decision log, contracts, task graph, root integration, and review.
UI/UX researches and proposes flows/tokens before the frontend engineer
implements them. QA/evaluation independently tests the integrated result.
`BKR` remains an unexpanded role label until its intended meaning is confirmed;
the existing runbook's ranking/catalog role is a provisional functional
mapping, not a confirmed acronym expansion.

Every writing task has one worktree, explicit path ownership, acceptance
evidence, required commands, dependencies, and a timebox. Workers commit
focused changes; the architect reviews and integrates. GitHub PRs carry the
same report so work remains available outside Orca.

### Agent instructions and skills

Keep `AGENTS.md` as the provider-neutral repository contract. Add a concise
`CLAUDE.md` that points to and does not contradict it. Store role, experiment,
and scorecard templates in the repository instead of local temp files.

Use installed Orca skill selectors when present (`design-system`,
`frontend-design`, `ui-ux-pro-max`, `lean-build`, `tdd`, and
`verify-and-stop`). Check availability on each worker's provider and fall back
to the checked-in templates and commands when missing. Do not copy provider
skill packages into the repository or treat skill availability as a task
dependency. The additional skill name described as “тейту/тату” remains
unresolved and must not be guessed into a task selector.

### Hooks and CI

Document the existing `.githooks/pre-commit` as optional and show the
developer-run opt-in command `git config --local core.hooksPath .githooks`.
Leave both the hook file and local Git configuration untouched. Add a GitHub
Actions workflow on pull requests and pushes to `main` that uses Node.js 26,
`npm ci`, then `npm run check`, `npm test`, `npm run build`, and
`npm run evaluate`. CI reports failures; it does not merge or deploy.

## Risks / Trade-offs

- [Research agents may repeat the same option or cite weak sources] →
  Architect assigns distinct hypotheses and the evaluator scores evidence
  quality separately from claimed benefits.
- [Weighted totals can create false precision] → Keep dimension-level scores,
  confidence, rationale, and unresolved risks visible; only the owner decides.
- [Provider skill catalogs differ across participants] → Check availability
  per worker and make repository templates and npm commands sufficient.
- [A Git hook may surprise contributors or behave differently across shells] →
  Preserve the existing hook, document opt-in, and run the same whitespace
  check in CI.
- [Node 26 availability may differ on contributor machines] → Pin CI to the
  tested runtime and document the minimum runtime before implementation.
- [Acronyms or skill names may be misheard] → Keep BKR and the “тейту/тату”
  skill unresolved until the owner clarifies them; do not dispatch them as
  assumed names.

## Migration Plan

1. Review and approve this proposal/design, including the unresolved role and
   skill labels.
2. Update `AGENTS.md`, add `CLAUDE.md`, add experiment/scorecard templates, and
   update the agent workflow docs.
3. Add the pull-request CI workflow; preserve `.githooks/pre-commit` and leave
   `core.hooksPath` unset.
4. Validate the docs and workflow commands from a clean checkout, then update
   the README with the approved contributor process.

Rollback is a focused revert of the documentation/CI commit. No product data
or runtime migration is required.

## Open Questions

- Before the first architecture experiment or role-specific dispatch, clarify
  what `BKR` stands for. Until then, keep it unexpanded and do not assign work
  based on that acronym; the existing ranking/catalog role remains a separate
  functional assignment.
- Before the first skill-dependent task, clarify the exact selector meant by
  “тейту/тату”. Until then, use only verified installed selectors documented
  above and do not guess an additional skill.
- The 30/20/15/15/10/10 scorecard weights are a draft. The owner must approve
  or revise them before they are used to score actual architecture options.
- Product architecture and visual direction remain separate owner-approval
  decisions; approval of this documentation/CI workflow does not approve them.
