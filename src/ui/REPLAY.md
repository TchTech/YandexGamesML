Mount once with `mountApp(root, catalog, rankGames)` from `src/ui/index.ts`.
The bundler must handle CSS and TypeScript imports with extensions.
Inspect localStorage key `gamesml.profile.v1` during replay.

1. Start clean and click «Пропустить». Check the first card and one impression.
2. Click «Нравится». Check the next ranked card and the previous title in «Сохранённые».
3. Launch the saved game with «Играть». Check the new tab and launch event.
4. Click «Не моё». Check the next game and unchanged saved list.
5. Reload. Check the first unseen recommendation, retained saves and distinct shown IDs.
6. Click «Изменить жанры», select a genre and apply. Check preferredGenres and the next unseen card.
7. Vote through the remaining catalog. Check the end message and saved links.
8. Confirm «Сбросить всё». Check the key is gone and onboarding returns. Select genres and verify a fresh history.
