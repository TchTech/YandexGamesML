# Track 3 · One-day Orca runbook

Build **«Во что сыграть дальше?»** against [RULES_OF_HACK.md](RULES_OF_HACK.md). Use the rubric below to decide what ships. The repo starts with the brief and README, so start the integration contract immediately.

## Setup and ownership

Open this repository in Orca. In an Orca-managed terminal, load the installed CLI guides with `orca skills get orca-cli` and `orca skills get orchestration` (use the Orca-provided executable if the session specifies one). Follow the version-matched guide to create and supervise worker tasks. Assign one worktree per writing worker. Have all workers start from the coordinator's committed contract.

| Role | Dispatch brief | Skills to use if installed |
| --- | --- | --- |
| Coordinator | Own the integration branch, app shell, package scripts, rubric board, final README and demo. Set file ownership and integrate reviewed worker branches. | lean-build, verify-and-stop |
| Ranking and catalog | Own `src/ranking/` and `data/catalog.json`. Build a 30+ game catalog with public launch links and a deterministic ranker using TF-IDF descriptions, genre features and signed feedback. Expose a score breakdown for the demo. | lean-build, tdd |
| Browser experience | Own `src/ui/` and `src/profile/`. Deliver Russian-language onboarding with skip, one-card feedback, saved list, launch, exhaustion, reload, genre changes, reset and local event logging. | lean-build, surgical-patch |
| Evaluation and QA | Own `evaluation/` and jury walkthrough. Lock prelabelled fixtures for at least three profiles, keep feedback and evaluation candidate IDs disjoint, compare baseline and personalised Precision@5, and record browser checks and actual timings. Review the integrated build independently. | tdd, verify-and-stop |

Recommended architecture is a local TypeScript browser app with localStorage, a shared pure ranking module and a CLI evaluation entry point. Use the same ranker and catalog in the UI and evaluation. Keep the evaluation labels in the evaluator. Agree on these interfaces before dispatching:

- Catalog record: `id`, `title`, `description`, `genres`, `launchUrl`, optional `imageUrl`. Catalog array order defines the fixed baseline.
- Ranking takes the catalog, preferred genres and signed feedback and returns sorted unseen games with deterministic ties and score components. The evaluator supplies the identical held-out candidate set to both rankers while allowing the personalised ranker to build its profile from separate feedback games.
- Persist preferred genres, feedback and shown IDs in a versioned localStorage record. Record impression, feedback and launch-click events with a game ID and timestamp. Agree whether the current card resumes on reload, when an impression is recorded, and how full reset clears profile-scoped data. Use browser isolation or reset to reproduce clean profiles.
- Coordinator owns the root scripts and lockfile. Use `npm ci`, `npm run dev`, `npm run check`, `npm test`, `npm run build` and `npm run evaluate` as the submission commands. Implement and verify them before listing them as working in the README.

## Agent lifecycle

Run a dependency chain of contract → three parallel worker tasks → integration → jury replay → freeze. In each dispatch include the criterion, allowed paths, acceptance evidence, timebox and commands. Workers report their branch or commit, evidence, and open risks through Orca's completion flow. Route questions through the coordinator and record interface decisions once for all affected workers.

Track every task as **ready → running → review → verified**, with **blocked** when a dependency prevents progress. The coordinator checks in every 30–45 minutes and on completion or blocker events. Move a task to verified after replaying its acceptance evidence on the integration branch. When review fails, assign the smallest fix, rerun the failed check and any dependent checks. After two rounds without progress, reduce optional scope or assign a narrower task with a concrete reproduction. Keep packaging and the last known working build available throughout.

## Hooks and gates

The optional repository pre-commit hook runs `git diff --cached --check` and fails fast on whitespace errors or conflict markers introduced in staged changes. Inspect any existing Git hooks configuration before opting in with `git config --local core.hooksPath .githooks`. Run the same command manually if the worktree cannot use the repo hook. Keep the evaluator and browser replay at integration gates so agents can make intermediate commits quickly.

| Gate | Required evidence |
| --- | --- |
| Worker review | Focused checks, staged diff check, commit and known gaps |
| Integration | Clean build, check command, and repeatable evaluator output with profile-level scores, mean and ranking duration |
| Jury replay | Three fresh profiles, feedback-driven change, valid launch and return, reload persistence, saved list, genre change, full reset and exhaustion |
| Submission | Fresh checkout install/start, actual OS/browser/runtime/library versions, ports, environment and data/reset steps, known limitations, 3–5 minute rehearsal |

## Rubric board

| Points | Criterion | Evidence to attach before freeze |
| --- | --- | --- |
| 35 | Ranking quality | Three or more prelabelled test profiles. The same held-out candidate IDs and at least five candidates per profile for both algorithms. Fixed catalog order baseline, Precision@5 per profile and mean, measured ranking time and one before/after score trace. Lock weights before evaluating held-out labels. Report actual results even if the baseline wins. |
| 25 | Ease of choice | A readable card with title, description, genres and image when available. Clear feedback buttons, saved list and launch link. Replay a launch to an existing game and return to the service. |
| 25 | First and repeat visits | Replay clean profiles with no preference, puzzle preference and racing preference. Give positive and negative feedback in each, confirm distinct rankings, no repeats until exhaustion, persistence after reload and predictable genre change and full reset. |
| 15 | Completeness | Clean install and run on the demo machine. Clearly marked test data, at least 30 games with multiple genres, impression/feedback/launch events, test scenario with expected results and actual measurements. Core demo runs locally without a paid API. |

## Timebox

| Elapsed | Outcome |
| --- | --- |
| 0–1h | Scaffold and commit the contract. Dispatch three workers. Agree on baseline and evaluation split before measuring. |
| 1–4h | Get a thin integrated flow from onboarding through feedback to the next card and reload. Run the first independent evaluation with the agreed fixtures. |
| 4–7h | Finish catalog, persistence, launch, reset and event log. Run all three jury profiles. Close gaps in weighted order, accounting for dependencies. |
| 7–9h | Fix integration blockers, check the launch links, capture timings and replay from a fresh checkout. Freeze features. |
| 9–10h | Rehearse the demo twice. Package source, README, data and jury scenario. Reserve remaining time for recovery and submission. |

Demo sequence for about four minutes. Start with skip and a fresh card. Show how puzzle or racing feedback moves a specific unseen game up, with an explanation of its score. Open the saved list, launch a game, return and reload. Show catalog exhaustion as the recovery scenario and reset to restore a fresh feed. Close with the measured baseline and personalised results and the one-command reproducer. Treat launch events as outbound clicks and synthetic results as a check of the ranking mechanics.
