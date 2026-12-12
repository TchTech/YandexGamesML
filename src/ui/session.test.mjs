import test from "node:test"
import assert from "node:assert/strict"
import { load, PROFILE_KEY } from "../profile/index.ts"
import { orderComparison, positionChange } from "./explain.ts"
import { session } from "./session.ts"
import { rankGames } from "../ranking/index.ts"
import catalog from "../../data/catalog.json" with { type: "json" }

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
  const before = load(store)
  const next = session(games, rank, store)
  assert.deepEqual(load(store), before)
  assert.equal(next.onboarding, false)
  assert.deepEqual(next.saved, [games[0]])
  assert.equal(next.current.id, "b")
  assert.equal(next.shownCount, 3)
  next.vote(1)
  assert.equal(next.current.id, "c")
  next.vote(-1)
  assert.equal(next.current, undefined)
  assert.equal(session(games, rank, store).current, undefined)
  const profile = load(store)
  assert.deepEqual(profile.shownIds, ["a", "d", "b", "c"])
  assert.deepEqual(profile.events.map(e => e.type + e.gameId), [
    "impressiona", "feedbacka", "impressiond", "feedbackd",
    "impressionb", "launcha", "feedbackb", "impressionc", "feedbackc",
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
  first.choose([])
  assert.equal(first.current.id, "a")
  first.choose(["Спорт", "Аркады"])
  first.choose(["Аркады", "Спорт"])
  assert.equal(first.shownCount, 2)
  assert.equal(first.current.id, "d")
  first.vote(1)
  const next = session(games, rank, store)
  assert.deepEqual(next.genres, ["Спорт", "Аркады"])
  assert.deepEqual(next.saved, [games[3]])
  next.reset()
  assert.ok(next.onboarding)
  assert.deepEqual(next.saved, [])
  assert.equal(next.shownCount, 0)
  assert.deepEqual(next.events, [])
  assert.deepEqual(next.feedback, [])
  assert.equal(next.explanation, undefined)
  assert.equal(store.getItem(PROFILE_KEY), null)
  assert.equal(store.getItem("other"), "keep")
  next.choose([])
  assert.equal(next.current.id, "a")
})

test("real ranker provides the current explanation before and after reload", () => {
  const store = memory()
  const first = session(catalog, rankGames, store)
  first.choose(["Головоломки"])
  const gameId = first.current.id
  first.vote(1)
  const [expected] = rankGames(catalog, {
    preferredGenres: first.genres,
    feedback: [{ gameId, value: 1 }],
  }, [gameId])
  assert.ok(expected.components.feedbackGenre > 0)
  for (const state of [first, session(catalog, rankGames, store)]) {
    assert.equal(state.current.id, expected.game.id)
    assert.deepEqual(state.explanation, expected.components)
    assert.equal(state.events.length, 3)
    assert.equal(state.persistent, true)
    assert.deepEqual(state.feedback.map(f => f.value), [1])
  }
})

test("legacy v1 resumes only the last unanswered impression, including after launch", () => {
  const store = memory()
  const first = session(games, rank, store)
  first.choose([])
  first.choose(["Спорт"])
  first.launch("d")
  const legacy = load(store)
  delete legacy.currentId
  store.setItem(PROFILE_KEY, JSON.stringify(legacy))
  const restored = session(games, rank, store)
  assert.equal(restored.current.id, "d")
  assert.deepEqual(restored.events, legacy.events)
  restored.vote(-1)
  assert.equal(restored.current.id, "c")
})

test("genre edit after feedback preserves saved games, explicit exhaustion survives reload", () => {
  const store = memory()
  const first = session(games.slice(0, 2), rank, store)
  first.choose([])
  first.vote(1)
  first.choose(["Спорт"])
  assert.equal(first.current, undefined)
  const restored = session(games.slice(0, 2), rank, store)
  assert.equal(restored.current, undefined)
  assert.equal(restored.shownCount, 2)
  assert.deepEqual(restored.saved, [games[0]])
  assert.equal(restored.events.length, 3)
})

test("damaged records do not prevent onboarding and a clean start", () => {
  const store = memory()
  session(games, rank, store).choose([])
  const good = load(store)
  for (const change of [
    { events: [null] }, { events: [{ ...good.events[0], timestamp: "invalid" }] },
    { feedback: [null] }, { feedback: [{ gameId: "a", value: 1 }] },
    { currentId: "never-shown" }, { shownIds: ["a", "a"] }, { version: 2 },
  ]) {
    store.setItem(PROFILE_KEY, JSON.stringify({ ...good, ...change }))
    const state = session(games, rank, store)
    assert.ok(state.onboarding)
    state.choose([])
    assert.equal(load(store).events.length, 1)
  }
})

test("saved games are newest first and an exhausted reload needs no write", () => {
  const store = memory()
  const state = session(games, rank, store)
  state.choose([])
  const liked = []
  for (const value of [1, -1, 1, 1]) {
    if (value === 1) liked.unshift(state.current)
    state.vote(value)
  }
  assert.deepEqual(state.saved, liked)
  let writes = 0
  const loaded = session(games, rank, { ...store, setItem() { writes++ } })
  assert.equal(loaded.current, undefined)
  assert.deepEqual(loaded.saved, liked)
  assert.equal(writes, 0)
})

test("blocked storage keeps feedback, launches and reset available in memory", () => {
  const fail = () => { throw Error("Storage blocked") }
  for (const store of [
    null,
    { getItem: fail, setItem: fail, removeItem: fail },
    { ...memory(), setItem: fail },
  ]) {
    const state = session(games, rank, store)
    state.choose([])
    state.vote(1)
    state.launch("a")
    assert.equal(state.persistent, false)
    assert.deepEqual(state.saved, [games[0]])
    assert.equal(state.events.length, 4)
    state.reset()
    assert.ok(state.onboarding)
    assert.equal(state.events.length, 0)
  }
})

test("reset still removes the previous snapshot after a failed write", () => {
  const store = memory()
  const state = session(games, rank, store)
  state.choose([])
  store.setItem = () => { throw Error("Quota exceeded") }
  state.vote(-1)
  assert.equal(state.persistent, false)
  state.reset()
  assert.equal(load(store), null)
})

for (const initialVote of [1, -1]) {
  test(`all jury profiles reach exhaustion across reloads, first vote ${initialVote}`, () => {
    const sequences = new Set()
    for (const genres of [[], ["Головоломки"], ["Гонки"]]) {
      const store = memory()
      let state = session(catalog, rankGames, store)
      state.choose(genres)
      const shown = []
      for (let i = 0; i < catalog.length; i++) {
        const id = state.current.id
        shown.push(id)
        state = session(catalog, rankGames, store)
        assert.equal(state.current.id, id)
        state.vote(i % 2 === 0 ? initialVote : -initialVote)
      }
      // A shared first like can legitimately align the first few recommendations.
      sequences.add(shown.join(","))
      assert.equal(new Set(shown).size, catalog.length)
      assert.equal(session(catalog, rankGames, store).current, undefined)
      assert.deepEqual(state.events.filter(e => e.type === "impression").map(e => e.gameId), shown)
    }
    assert.equal(sequences.size, 3)
  })
}

test("reset recovers persistence after quota failure and reports a blocked deletion", () => {
  const store = memory()
  const state = session(games, rank, store)
  state.choose([])
  const { setItem, removeItem } = store
  store.setItem = () => { throw Error("Quota exceeded") }
  state.vote(1)
  assert.equal(state.persistent, false)
  store.removeItem = () => { throw Error("Blocked") }
  assert.equal(state.reset(), false)
  assert.equal(state.persistent, false)
  assert.equal(load(store).currentId, "a")
  store.removeItem = removeItem
  store.setItem = setItem
  assert.equal(state.reset(), true)
  state.choose(["Спорт"])
  assert.equal(state.persistent, true)
  const restored = session(games, rank, store)
  assert.equal(restored.current.id, "d")
  assert.equal(restored.events.length, 1)
  assert.deepEqual(restored.feedback, [])
})

test("catalog, personal and previous positions use the same unseen games", () => {
  const store = memory()
  const first = session(catalog, rankGames, store)
  first.choose(["Головоломки"])
  assert.deepEqual(orderComparison(catalog, rankGames, first), { baseline: 2, personal: 1, total: 30 })
  first.vote(1)
  first.launch(first.saved[0].id)
  for (const state of [first, session(catalog, rankGames, store)]) {
    assert.equal(state.current.title, "Сапёр")
    assert.deepEqual(orderComparison(catalog, rankGames, state), { baseline: 21, personal: 1, total: 29 })
    assert.equal(positionChange(catalog, rankGames, state).before, 3)
    assert.equal(state.events.length, 4)
  }
  first.choose(["Гонки"])
  assert.equal(orderComparison(catalog, rankGames, first).total, 28)
  assert.equal(positionChange(catalog, rankGames, first), undefined)
  first.reset()
  assert.equal(orderComparison(catalog, rankGames, first), undefined)
  first.choose([])
  assert.deepEqual(orderComparison(catalog, rankGames, first), { baseline: 1, personal: 1, total: 30 })
})
