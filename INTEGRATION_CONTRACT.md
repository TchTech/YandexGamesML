# Integration contract

This contract is the shared starting point for the hackathon work. Keep the app
local-first: a TypeScript browser app, a local JSON catalog, and a versioned
`localStorage` profile. The UI and evaluator must use the same pure ranker.

## Shared data and ranking API

Catalog records have `id`, `title`, `description`, `genres`, and `launchUrl`,
with optional `imageUrl`. Catalog array order is the fixed baseline order.

`src/ranking/` owns the shared `Game`, `Feedback`, `RankingProfile`, and
`RankedGame` types and exports:

```ts
rankGames(
  catalog: Game[],
  profile: RankingProfile,
  seenIds?: string[],
): RankedGame[]
```

`RankingProfile` contains preferred genre strings and signed feedback entries
(`gameId`, `value: 1 | -1`). `RankedGame` contains the game, a numeric score,
and named score components suitable for explaining a recommendation. Ranking
uses TF-IDF/cosine description similarity and Jaccard genre overlap; signed
feedback combines both similarities. Fixed component weights are preference
1.0, feedback genre 0.7, and description content 0.3. It must be deterministic,
exclude seen IDs, and use catalog order to break ties. The evaluation baseline
is the catalog order, not a second ranking heuristic. Keep ranking weights
fixed before scoring held-out labels.

## Profile and event contract

Persist one versioned profile under one documented localStorage key:

```ts
{
  version: 1,
  preferredGenres: string[],
  feedback: Array<{ gameId: string; value: 1 | -1; timestamp: string }>,
  shownIds: string[],
  currentId?: string | null,
  events: Array<{
    type: "impression" | "feedback" | "launch";
    gameId: string;
    timestamp: string;
  }>
}
```

The saved list is derived from positive feedback. Record an impression once
when a card is first shown, and record feedback and outbound launch clicks with
the game ID and ISO timestamp. Reload restores the unanswered card without a new
impression. The optional currentId records that card, or null on exhaustion.
For older v1 records, only the last shown ID without an answer can resume.
Changing genres advances to the next unseen card, preserving history. Applying
unchanged genres keeps the same card. Reset removes the key and starts clean.
If storage is unavailable, the UI warns the player and uses memory for the page.

The optional moderated study at evaluation/study.html uses an isolated
in-memory session for each participant and the same controls for both orders.
Its measurements stay in the tab until exported or discarded. The player
entry point never imports the study, evaluator or labels.

## Ownership and acceptance boundary

- Ranking/catalog: `src/ranking/` and `data/catalog.json`.
- Browser experience: `src/ui/` and `src/profile/`.
- Evaluation/QA: `evaluation/`; keep held-out labels inside the evaluator and
  separate from feedback examples.
- Coordinator: root app shell, package scripts/lockfile, integration, final
  README, and demo walkthrough.

Workers must stay within their owned paths except for focused tests colocated
with their work. Do not edit the root package manifest, lockfile, app entry
point, or README; report required integration hooks to the coordinator. Keep
the UI in Russian, make the first-visit genre step skippable, and support
feedback, saved games, launch, exhaustion, reload, genre changes, reset, and
local event logging.

The evaluator uses at least three prelabelled profiles and identical held-out
candidate IDs for baseline and personalization, with at least five candidates
per profile. Feedback games and held-out candidate IDs must be disjoint.
Report Precision@5 per profile and mean, measured ranking time, and an
explainable before/after score trace. No paid API or network service is needed
for the core demo.
