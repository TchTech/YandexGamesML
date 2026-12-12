export const PROFILE_KEY = "gamesml.profile.v1"

export type Profile = {
  version: 1
  preferredGenres: string[]
  shownIds: string[]
  feedback: { gameId: string; value: 1 | -1; timestamp: string }[]
  events: { gameId: string; type: "impression" | "feedback" | "launch"; timestamp: string }[]
}

export function fresh(): Profile {
  return { version: 1, preferredGenres: [], shownIds: [], feedback: [], events: [] }
}

export function load(storage: Storage): Profile | null {
  const raw = storage.getItem(PROFILE_KEY)
  if (!raw) return null
  try {
    const p = JSON.parse(raw)
    const strings = (a: unknown) => Array.isArray(a) && a.every(x => typeof x === "string")
    return p?.version === 1 && strings(p.preferredGenres) && strings(p.shownIds)
      && Array.isArray(p.feedback) && Array.isArray(p.events)
      && p.feedback.every((f: Profile["feedback"][number]) =>
        typeof f?.gameId === "string" && (f.value === 1 || f.value === -1))
      ? p : null
  } catch {
    return null
  }
}
