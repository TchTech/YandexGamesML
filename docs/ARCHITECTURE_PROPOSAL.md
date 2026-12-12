# Architecture proposal

**Status: approved for local-first MVP and preparation for a later embeddable
product.** Approved by the product owner in the project conversation on
2026-12-12. This approval covers the boundaries below. It does not approve a
backend, account system, collaborative filtering, or changes to the rubric.

## Product boundary

Build a local-first browser service that helps a player choose one game at a
time. It recommends from a fixed public-link catalog, learns from explicit
genre choices and signed feedback, and stores a guest profile in the browser.
It does not claim that a launch click proves gameplay or retention.

## Proposed shape

```text
index.html
  └─ src/main.ts
       ├─ data/catalog.json
       ├─ src/ui/        render and user interaction
       ├─ src/profile/   versioned localStorage and event log
       └─ src/ranking/   pure deterministic ranking functions

evaluation/
  ├─ profiles.mjs       feedback examples and held-out labels
  ├─ metrics.mjs        Precision@5 and timing
  └─ run.mjs            imports the same catalog and ranker as the UI
```

The proposed MVP keeps the current browser-only TypeScript/Vite direction:

- `src/ui/` owns rendering and interaction; it calls the profile service and
  receives the catalog and ranker through a small mount boundary.
- `src/profile/` owns versioned persistence, shown IDs, saved games, and
  impression/feedback/launch events. It must not depend on DOM APIs.
- `src/ranking/` owns the pure ranker and score explanation. It must not read
  browser storage, held-out labels, or UI state.
- `data/catalog.json` owns fixed-order test catalog records and public launch
  URLs.
- `evaluation/` owns synthetic feedback and relevance labels. Labels never
  flow into the ranker.
- The coordinator owns app entry points, root scripts, lockfile, integration,
  and the final README.

No backend is proposed for the MVP. If a backend becomes necessary, bring a
separate decision record covering privacy, persistence, deployment, and
failure behavior before introducing it.

## Proposed contracts

- Catalog record: `id`, `title`, `description`, `genres`, `launchUrl`,
  optional `imageUrl`.
- Ranker: `rankGames(catalog, profile, seenIds)` returns unseen games in
  deterministic order, with score components and catalog-order tie breaking.
- Profile: one versioned localStorage record; positive feedback drives the
  saved list; every impression, feedback action, and outbound launch has a
  game ID and timestamp.
- Evaluation: three prelabelled profiles; feedback IDs and held-out candidate
  IDs are disjoint; both algorithms receive identical candidates; baseline is
  fixed catalog order; report Precision@5 per profile, mean, measured duration,
  and a before/after score trace.

## Role model

| Role | Responsibility | Proposed ownership |
| --- | --- | --- |
| Product owner | Sets goals, approves architecture and visual direction, resolves product tradeoffs | Approval gates and rubric |
| Architect/coordinator | Writes contracts, decomposes work, assigns ownership, reviews and integrates | Root files, shared interfaces, integration |
| UI/UX designer | Researches references, produces flows, wireframes, tokens, and interaction/accessibility rules | `docs/design/` |
| Frontend engineer | Implements approved browser experience and persistence | `src/ui/`, `src/profile/` |
| Ranking/catalog function | Provisional functional area from the runbook; this does not expand or assign work by the unresolved `BKR` label | `data/`, `src/ranking/` |
| QA/evaluation | Locks fixtures, validates split integrity, replays scenarios, records real evidence | `evaluation/` |

`BKR` remains unexpanded until the owner clarifies it. Do not dispatch
role-specific work based on that acronym. The ranking/catalog paths above are
a separate provisional functional mapping from the existing runbook.

## Approval and change control

1. The UI/UX role gathers references and proposes, but does not implement, the
   visual system.
2. The architect publishes this RFC plus the design proposal and a rubric-to-test
   matrix.
3. The product owner reviews those artifacts and records approval or requested
   changes here. Implementation work that changes the design or architecture
   waits for that decision.
4. After approval, the architect creates narrowly owned Orca tasks. Each task
   names its paths, acceptance evidence, dependencies, timebox, and checks.
5. Workers commit on separate branches. The architect reviews branch diffs,
   merges them, and replays checks on the integration branch.
6. QA verifies the integrated app against the rubric; the owner accepts the
   final demo and freeze.

### Decision record

- Architecture proposal: approved for local-first MVP, 2026-12-12.
- Design direction: approved as a Yandex Games-inspired direction, 2026-12-12.
- BKR meaning: unresolved; no assignment based on the acronym.
- Ranking/catalog functional path mapping: provisional, from the runbook.
- Product-owner approval: approved in project conversation.
- Approval date / issue or PR: 2026-12-12; recorded in docs/decisions/0001-product-direction.md.

## Acceptance gates

- **Ranking (35 points):** 30+ games, 3+ prelabelled profiles, at least 5
  identical held-out candidates per profile, no feedback/label leakage,
  Precision@5 by profile and mean, measured time, and an explainable trace.
- **Ease (25 points):** readable single-game card, clear feedback, saved list,
  valid launch link, return path, keyboard operation, and responsive layout.
- **First/repeat visit (25 points):** skip or choose genres; distinct no-preference,
  puzzle, and racing runs; positive and negative feedback; no repeats; reload
  persistence; genre edit; full reset; and explicit exhaustion.
- **Completeness (15 points):** clean install, one-command local start,
  reproducible checks/evaluation, at least 30 marked test games, event log,
  documented environment, and honest limitations.

No score is awarded for a command that has not been run or a browser scenario
that has not been replayed and recorded.
