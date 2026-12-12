import test from "node:test"
import assert from "node:assert/strict"
import { load, PROFILE_KEY } from "../profile/index.ts"
import { session } from "./session.ts"

const games = ["a", "b", "c", "d"].map(id => ({ id }))
function rank(catalog, profile, seen) {
  const remaining = catalog.filter(g => !seen.includes(g.id))
  if (profile.feedback.at(-1)?.value === 1 || profile.preferredGenres.includes("Спорт"))
    remaining.reverse()
  return remaining.map(game => ({ game }))
}
function memory() {
  const data = new Map()
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  }
}

test("skip, rerank, save, launch, reload, exhaust", () => {
  const store = memory()
  const first = session(games, rank, store)
  assert.ok(first.onboarding)
  assert.equal(load(store), null)
  first.choose([])
  assert.equal(first.current.id, "a")
  first.vote(1)
  assert.equal(first.current.id, "d")
  first.vote(-1)
  assert.equal(first.current.id, "b")
  first.launch("a")
  const next = session(games, rank, store)
  assert.equal(next.onboarding, false)
  assert.deepEqual(next.saved, [games[0]])
  assert.equal(next.current.id, "c")
  next.vote(-1)
  assert.equal(next.current, undefined)
  assert.equal(session(games, rank, store).current, undefined)
  const profile = load(store)
  assert.deepEqual(profile.shownIds, ["a", "d", "b", "c"])
  assert.deepEqual(profile.events.map(e => e.type + e.gameId), [
    "impressiona", "feedbacka", "impressiond", "feedbackd",
    "impressionb", "launcha", "impressionc", "feedbackc",
  ])
  for (const e of [...profile.feedback, ...profile.events])
    assert.equal(new Date(e.timestamp).toISOString(), e.timestamp)
})

test("change genres, persist preferences and reset only this profile", () => {
  const store = memory()
  store.setItem("other", "keep")
  store.setItem(PROFILE_KEY, "{")
  const first = session(games, rank, store)
  assert.ok(first.onboarding)
  first.choose([])
  first.choose(["Спорт"])
  assert.equal(first.current.id, "d")
  first.vote(1)
  const next = session(games, rank, store)
  assert.deepEqual(next.genres, ["Спорт"])
  next.reset()
  assert.ok(next.onboarding)
  assert.deepEqual(next.saved, [])
  assert.equal(store.getItem(PROFILE_KEY), null)
  assert.equal(store.getItem("other"), "keep")
  next.choose([])
  assert.equal(next.current.id, "a")
})
