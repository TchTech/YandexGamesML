import { fresh, load, PROFILE_KEY } from "../profile/index.ts"
import type { Profile } from "../profile/index.ts"

export type Card = {
  id: string
  title: string
  description: string
  genres: string[]
  launchUrl: string
  imageUrl?: string
}

export type Rank<T extends Card> = (games: T[], profile: Profile, seen: string[]) => { game: T }[]

export function session<T extends Card>(games: T[], rank: Rank<T>, storage: Storage) {
  const previous = load(storage)
  let profile = previous ?? fresh()
  let current: T | undefined
  let onboarding = !previous
  const persist = () => storage.setItem(PROFILE_KEY, JSON.stringify(profile))

  function advance() {
    current = rank(games, profile, profile.shownIds)[0]?.game
    if (current) {
      profile.shownIds.push(current.id)
      profile.events.push({ type: "impression", gameId: current.id, timestamp: new Date().toISOString() })
    }
    persist()
  }
  if (previous) advance()

  return {
    get onboarding() { return onboarding },
    get current() { return current },
    get genres() { return profile.preferredGenres },
    get saved() {
      const ids = new Set(profile.feedback.filter(f => f.value === 1).map(f => f.gameId))
      return games.filter(g => ids.has(g.id))
    },
    choose(genres: string[]) {
      onboarding = false
      profile.preferredGenres = genres
      advance()
    },
    vote(value: 1 | -1) {
      if (!current) return
      const entry = { gameId: current.id, timestamp: new Date().toISOString() }
      profile.feedback.push({ ...entry, value })
      profile.events.push({ ...entry, type: "feedback" })
      advance()
    },
    launch(gameId: string) {
      profile.events.push({ gameId, type: "launch", timestamp: new Date().toISOString() })
      persist()
    },
    reset() {
      storage.removeItem(PROFILE_KEY)
      profile = fresh()
      current = undefined
      onboarding = true
    },
  }
}
