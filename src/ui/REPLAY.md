# Browser session replay

Mount once with `mountApp(root, catalog, rankGames)` from `src/ui/index.ts`.
Use a fresh browser profile on the same origin. Inspect `gamesml.profile.v1`
in localStorage. The optional `currentId` is the active unanswered card ID,
or null after exhaustion. For older v1 records without that field, only
the last shown card can resume, and only if it has no feedback.

1. Skip genre selection. Check the first card and a single impression.
2. Reload twice. Expect the same card and explanation, with no additional events.
3. Like the card. Check the next recommendation and one new saved game.
4. Launch that saved game, return, and reload. Check the launch event, retained
   save and unchanged active card. The click alone does not establish playtime.
5. Give a negative vote. Check the next game and unchanged saved list.
6. Apply the same genres. Nothing should advance. Change the selection and
   apply again. Check the new preference, the next unseen card, and retained
   votes. Reload to verify the new card and profile.
7. Vote through the remaining catalog. Check the end message and saved links
   after reload. Each shown ID should have exactly one impression.
8. Confirm full reset. Verify removal of the profile key and a clean start.
9. With localStorage disabled, verify the warning and repeat votes, launch,
   and reset. The in-memory profile is limited to this page.
10. Focus «Нравится» and hold Enter. Release it and check that exactly one
    game was rated. Press Enter again to rate the next game.
11. Open the same address in a second tab of the same browser profile. Vote
    in the first tab. Check the second tab shows the new card and saved list
    without an extra impression. Reset in the first tab while the second tab
    has a genre dialog open. Both tabs should return to onboarding.
