# Product direction

**Status:** approved
**Date:** 2026-12-12
**Owner:** Product owner

## Goal

Help new and returning players find a game they want to play faster. Measure
time to confirmed choice and success rate. Track launches and later visits
separately. Playtime on external games is unavailable.

## Product and architecture

Build a standalone local-first showcase that can later be embedded. The MVP
uses a guest profile in localStorage, a local catalog, and one shared ranker
for browser and evaluation. A backend, accounts, cross-device sync, and
collaborative recommendations need a new owner decision.

## Experience

- Genre choice is optional. Feedback changes the next unseen game.
- Saved games derive from positive feedback without double counting.
- Reload restores an unanswered card without another impression.
- Changed genres take effect on the next unseen card and retain history.
- Reset clears the profile and local event history.
- Visual direction is inspired by Yandex Games. Tokens and layouts need review.
- Support buttons, keyboard, swipe, player-interest visualization, and truthful
  explanations for players and jury.

## Ranking

Use existing TF-IDF and genre ranking for the demo. Rocchio stays experimental.
Its measured gain on six synthetic profiles was 0.067 Precision@5, below the
0.10 replacement threshold, and concentrated in one profile.

## Deferred

Specific visual tokens, numeric NFR targets, detailed story priorities, and
server architecture remain open. Final freeze requires QA.
