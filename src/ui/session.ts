import { fresh, profileStore } from "../profile/index.ts"
import type { Profile } from "../profile/index.ts"
import type { Game, RankedGame } from "../ranking/index.ts"

export type Card = Game
type Recommendation<T> = { game: T; components?: RankedGame["components"] }
export type Rank<T extends Card> = (games: T[], profile: Profile, seen: string[]) => Recommendation<T>[]

export function session<T extends Card>(games: T[], rank: Rank<T>, storage: Storage | null) {
  const store = profileStore(storage)
  const byId = new Map(games.map(game => [game.id, game]))
  const previous = store.load()
  let profile = previous ?? fresh()
  let recommendation: Recommendation<T> | undefined
  let onboarding = !previous

  function advance() {
    recommendation = rank(games, profile, profile.shownIds)[0]
    profile.currentId = recommendation?.game.id ?? null
    if (recommendation) {
      const gameId = recommendation.game.id
      profile.shownIds.push(gameId)
      profile.events.push({ type: "impression", gameId, timestamp: new Date().toISOString() })
    }
    store.save(profile)
  }

  if (previous) {
    // Older v1 records only have a chronological history. Earlier unanswered
    // impressions were skipped and must not reappear after changing genres.
    const id = previous.currentId === undefined ? previous.shownIds.at(-1) : previous.currentId
    if (id && !previous.feedback.some(f => f.gameId === id)) {
      const seen = previous.shownIds.filter(shown => shown !== id)
      recommendation = rank(games, previous, seen).find(row => row.game.id === id)
    }
    if (!recommendation && previous.shownIds.length < games.length) advance()
  }

  return {
    get onboarding() { return onboarding },
    get current() { return recommendation?.game },
    get explanation() { return recommendation?.components },
    get persistent() { return store.persistent },
    get genres() { return profile.preferredGenres },
    get shownCount() { return profile.shownIds.length },
    get previousIds() { return profile.shownIds.filter(id => id !== recommendation?.game.id) },
    get feedback() { return profile.feedback },
    get events() { return profile.events },
    gameById(id: string) { return byId.get(id) },
    get saved() {
      const saved: T[] = []
      for (const entry of profile.feedback) {
        const game = byId.get(entry.gameId)
        if (game && entry.value === 1) saved.push(game)
      }
      return saved.reverse()
    },
    choose(genres: string[]) {
      const selected = new Set(genres)
      if (!onboarding && selected.size === profile.preferredGenres.length
        && profile.preferredGenres.every(g => selected.has(g))) return
      onboarding = false
      profile.preferredGenres = [...selected]
      advance()
    },
    vote(value: 1 | -1) {
      if (!recommendation) return
      const entry = { gameId: recommendation.game.id, timestamp: new Date().toISOString() }
      profile.feedback.push({ ...entry, value })
      profile.events.push({ ...entry, type: "feedback" })
      advance()
    },
    launch(gameId: string) {
      if (!profile.shownIds.includes(gameId)) return
      profile.events.push({ gameId, type: "launch", timestamp: new Date().toISOString() })
      store.save(profile)
    },
    reset() {
      profile = fresh()
      recommendation = undefined
      onboarding = true
      return store.reset()
    },
  }
}
