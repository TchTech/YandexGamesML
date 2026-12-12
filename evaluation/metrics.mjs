import assert from 'node:assert/strict'

export function precision5(ids, labels) {
  assert(ids.length >= 5, 'Need five results')
  assert.equal(new Set(ids).size, ids.length, 'Duplicate ranked ID')
  return ids.slice(0, 5).filter(id => labels.get(id) === 1).length / 5
}

// Only the full ranking is timed. Compare order after stopping the clock.
export const timing = { warmups: 10, runs: 101 }
function measure(rank, expected) {
  for (let i = 0; i < timing.warmups; i++) rank()
  const times = []
  for (let i = 0; i < timing.runs; i++) {
    const start = performance.now()
    const rows = rank()
    times.push(performance.now() - start)
    assert.deepEqual(rows.map(row => row.game.id), expected, 'Non-deterministic ranking')
  }
  times.sort((a, b) => a - b)
  return { ms: times[Math.floor(times.length / 2)], p95Ms: times[Math.ceil(times.length * 0.95) - 1] }
}

export function evaluate(catalog, rankGames, fixture, { benchmark = false } = {}) {
  const { name, preferredGenres, feedback, labels } = fixture
  const seen = feedback.map(f => f.gameId)
  const ids = catalog.map(g => g.id)
  assert.equal(new Set(ids).size, ids.length, 'Duplicate catalog ID')
  assert.equal(new Set(seen).size, seen.length, 'Duplicate feedback ID')
  assert(feedback.every(f => f.value === 1 || f.value === -1), 'Invalid feedback')
  assert(seen.every(id => ids.includes(id)), 'Unknown feedback game')
  assert(seen.every(id => !labels.has(id)), 'Feedback leaked into labels')
  const baseline = ids.filter(id => !seen.includes(id))
  const candidates = [...baseline].sort()
  assert.deepEqual([...labels.keys()].sort(), candidates, 'Incomplete split')
  assert([...labels.values()].every(value => value === 0 || value === 1), 'Non-binary label')

  // Remove exactly the same examples even when their values are hidden.
  const result = { name, candidates: baseline.length, orders: {} }
  function record(key, order) {
    assert.deepEqual([...order].sort(), candidates, 'Candidate mismatch: ' + key)
    result[key] = precision5(order, labels)
    result.orders[key] = order
    result[key + 'Top'] = order.slice(0, 5)
  }
  record('baseline', baseline)
  const genresOnly = rankGames(catalog, { preferredGenres, feedback: [] }, seen)
  const feedbackOnly = rankGames(catalog, { preferredGenres: [], feedback }, seen)
  record('genresOnly', genresOnly.map(row => row.game.id))
  record('feedbackOnly', feedbackOnly.map(row => row.game.id))

  const profile = { preferredGenres, feedback }
  const rank = () => rankGames(catalog, profile, seen)
  const start = performance.now()
  const ranked = rank()
  const ms = performance.now() - start
  const personalized = ranked.map(row => row.game.id)
  record('personalized', personalized)
  return { ...result, ...(benchmark ? measure(rank, personalized) : { ms }) }
}
