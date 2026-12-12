import assert from 'node:assert/strict'

export function precision5(ids, labels) {
  assert(ids.length >= 5, 'Need five results')
  return ids.slice(0, 5).filter(id => labels.get(id) === 1).length / 5
}

export function evaluate(catalog, rankGames, fixture) {
  const { name, preferredGenres, feedback, labels } = fixture
  const seen = feedback.map(f => f.gameId)
  const ids = catalog.map(g => g.id)
  assert.equal(new Set(ids).size, ids.length, 'Duplicate catalog ID')
  assert(seen.every(id => ids.includes(id)), 'Unknown feedback game')
  assert(seen.every(id => !labels.has(id)), 'Feedback leaked into labels')
  const baseline = ids.filter(id => !seen.includes(id))
  assert.deepEqual([...labels.keys()].sort(), [...baseline].sort(), 'Incomplete split')
  const start = performance.now()
  const ranked = rankGames(catalog, { preferredGenres, feedback }, seen)
  const ms = performance.now() - start
  const personalized = ranked.map(r => r.game.id)
  assert.deepEqual([...personalized].sort(), [...baseline].sort(), 'Candidate mismatch')
  return {
    name, candidates: baseline.length, ms,
    baseline: precision5(baseline, labels),
    personalized: precision5(personalized, labels),
    baselineTop: baseline.slice(0, 5), personalizedTop: personalized.slice(0, 5)
  }
}
