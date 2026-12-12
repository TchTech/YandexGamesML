export const PROFILE_KEY = "gamesml.profile.v1"

export type Profile = {
  version: 1
  preferredGenres: string[]
  shownIds: string[]
  // Missing in legacy v1. Explicit null means no unanswered card is active.
  currentId?: string | null
  feedback: { gameId: string; value: 1 | -1; timestamp: string }[]
  events: { gameId: string; type: "impression" | "feedback" | "launch"; timestamp: string }[]
}

export function fresh(): Profile {
  return { version: 1, preferredGenres: [], shownIds: [], currentId: null, feedback: [], events: [] }
}

function parse(raw: string | null): Profile | null {
  if (!raw) return null
  try {
    const p: Profile = JSON.parse(raw)
    const strings = (a: unknown) => Array.isArray(a) && a.every(x => typeof x === "string")
    if (p?.version !== 1 || !strings(p.preferredGenres) || !strings(p.shownIds)
      || !Array.isArray(p.feedback) || !Array.isArray(p.events)) return null

    const seen = new Set(p.shownIds)
    const validEntry = (entry: { gameId: string; timestamp: string }) =>
      seen.has(entry?.gameId) && typeof entry.timestamp === "string"
      && Number.isFinite(Date.parse(entry.timestamp))
    if (seen.size !== p.shownIds.length
      || !p.feedback.every(f => validEntry(f) && (f.value === 1 || f.value === -1))
      || !p.events.every(e => validEntry(e) && ["impression", "feedback", "launch"].includes(e.type)))
      return null

    const voted = new Set(p.feedback.map(f => f.gameId))
    if (voted.size !== p.feedback.length) return null
    if (p.currentId != null && (p.currentId !== p.shownIds.at(-1) || voted.has(p.currentId)))
      return null
    return p
  } catch {
    return null
  }
}

// On storage errors, keep using the in-memory session. Never clear another app's data.
export function profileStore(storage: Storage | null) {
  let persistent = storage !== null
  return {
    get persistent() { return persistent },
    load() {
      try {
        return parse(storage?.getItem(PROFILE_KEY) ?? null)
      } catch {
        persistent = false
        return null
      }
    },
    save(profile: Profile) {
      if (!persistent) return
      try {
        storage?.setItem(PROFILE_KEY, JSON.stringify(profile))
      } catch {
        persistent = false
      }
    },
    reset() {
      // Deletion can still work after a quota failure.
      try {
        storage?.removeItem(PROFILE_KEY)
        // Clearing the old snapshot may have freed enough room for a fresh one.
        persistent = storage !== null
        return true
      } catch {
        persistent = false
        return false
      }
    },
  }
}

export function load(storage: Storage): Profile | null {
  return profileStore(storage).load()
}
