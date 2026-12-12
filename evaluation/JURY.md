# Evaluation and jury replay

From the integrated root with Node 22.18+ and a Node-compatible TypeScript ranker, run
`node evaluation/run.mjs`. A project using tsx can use `tsx evaluation/run.mjs`.
Run `node --test evaluation/metrics.test.mjs` independently.

The three synthetic profiles in profiles.mjs each have five fixed relevant IDs.
All remaining IDs in ids.json except the feedback examples are negatives.
The first profile has hidden mixed tastes and gives the ranker no signals.
These examples test expected behavior on a small curated catalog. They cannot
estimate real user satisfaction. Freeze ranking weights before evaluating.

Read baseline and personalized as hits among the first five divided by five.
The mean gives each profile equal weight. Each ms value measures one synchronous
rankGames call including scoring, excluding imports and validation. Repeat runs
should match except for timing. The Sudoku trace holds puzzle preference and
excluded IDs constant while adding both signed examples.

## Browser checklist

Status at fixture handoff — all browser checks pending. No browser timings recorded.

Start the integrated app and use three separate clean browser profiles on the
same origin. Open developer tools to inspect the app's versioned localStorage
record. Start a stopwatch at onboarding and stop at the first playable card.
Record actual times and first five IDs in order for each run. Reload to advance
without adding feedback. Compare the three sequences for distinct ordering.
Browser runs start without feedback, so their sequences can differ from the CLI.

| Profile | Onboarding | First five IDs | Elapsed |
| --- | --- | --- | --- |
| Mixed | Skip | Pending | Pending |
| Puzzle | Головоломки | Pending | Pending |
| Racing | Гонки | Pending | Pending |

1. Verify one impression per displayed ID. After reload expect a new unseen
   card and persistence of prior shown IDs.
2. Like one card and dislike the next. Verify signed feedback for both IDs
   and only the liked game in saved games. Reload and recheck the list.
3. Launch a game, return to the app and verify the saved list persists.
   Check impression, feedback and launch events for IDs and ISO timestamps.
4. Change the preferred genre. Verify the new preference survives reload
   and previously shown games stay excluded.
5. Continue until every ID has appeared. Check that exhaustion is explicit,
   survives reload and offers recovery without repeating cards.
6. Fully reset. Check at onboarding that the previous profile is gone.
   Skip onboarding and confirm the original first card can appear again,
   with no old feedback, saved games or events.
