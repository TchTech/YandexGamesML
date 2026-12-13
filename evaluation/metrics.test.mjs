import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import catalog from '../data/catalog.json' with { type: 'json' }
import ids from './ids.json' with { type: 'json' }
import { profiles, originalProfiles, additionalProfiles, contrastProfiles } from './profiles.mjs'
import { evaluate, precision5 } from './metrics.mjs'
import { rankGames } from '../src/ranking/index.ts'

test('precision counts hits only in first five', () => {
  assert.equal(precision5(ids, new Map([ids[0], ids[4], ids[5]].map(id => [id, 1]))), 0.4)
  assert.throws(() => precision5(ids.slice(0, 4), new Map()), /Need five/)
  assert.throws(() => precision5([ids[0], ...ids], new Map()), /Duplicate/)
})

test('fixed catalog order and distinct prelabelled scenarios', () => {
  assert.deepEqual(catalog.map(g => g.id), ids)
  assert.equal(originalProfiles.length, 3)
  assert(additionalProfiles.length >= 3)
  assert.equal(new Set(profiles.map(p => p.name)).size, profiles.length)
  assert(additionalProfiles.some(p => p.preferredGenres.length === 0))
  assert(additionalProfiles.some(p => p.preferredGenres.length > 1))
  const genres = new Set(catalog.flatMap(g => g.genres))
  for (const p of profiles) {
    assert(p.preferredGenres.every(g => genres.has(g)))
    assert.equal(p.labels.size + p.feedback.length, ids.length)
    const relevantCount = [...p.labels.values()].reduce((a, b) => a + b)
    assert.equal(relevantCount, p.name === 'Traffic and speed' ? 4 : 5)
    if (p.feedback.length) assert.deepEqual(new Set(p.feedback.map(f => f.value)), new Set([1, -1]))
  }
})

test('opposite votes reorder unseen games with identical genres', () => {
  const [drifting, traffic] = contrastProfiles
  const seen = drifting.feedback.map(vote => vote.gameId)
  assert.deepEqual(seen, traffic.feedback.map(vote => vote.gameId))
  assert.deepEqual(drifting.preferredGenres, traffic.preferredGenres)
  const driftId = 'test-drift-boss'
  const highwayId = 'test-highway-racer'
  const [drift, highway] = [driftId, highwayId].map(id => catalog.find(game => game.id === id))
  assert.deepEqual(drift.genres, highway.genres)
  const driftRows = rankGames(catalog, drifting, seen)
  const trafficRows = rankGames(catalog, traffic, seen)
  const position = (rows, id) => rows.findIndex(row => row.game.id === id)
  assert(position(driftRows, driftId) < position(driftRows, highwayId))
  assert(position(trafficRows, highwayId) < position(trafficRows, driftId))
})

test('stunt feedback raises a non-racing title with identical candidates', () => {
  const profile = contrastProfiles[2]
  const seen = profile.feedback.map(vote => vote.gameId)
  const baseline = rankGames(catalog, { ...profile, feedback: [] }, seen)
  const personalized = rankGames(catalog, profile, seen)
  const id = 'test-happy-wheels'
  const rank = rows => rows.findIndex(row => row.game.id === id)
  assert(!catalog.find(game => game.id === id).genres.includes('Гонки'))
  assert(rank(personalized) >= 0 && rank(personalized) < rank(baseline))
  assert(personalized[rank(personalized)].components.content > 0)
})

function reverse(games, profile, seen) {
  return games.filter(g => !seen.includes(g.id)).reverse().map(game => ({ game }))
}

for (const p of profiles) test(p.name + ': fixed candidates, only specified signals', () => {
  const calls = []
  const rank = (games, profile, seen) => {
    assert.equal(games, catalog)
    assert.deepEqual(seen, p.feedback.map(f => f.gameId))
    calls.push(profile)
    return reverse(games, profile, seen)
  }
  const result = evaluate(catalog, rank, p)
  const { preferredGenres, feedback } = p
  assert.deepEqual(calls, [
    { preferredGenres, feedback: [] },
    { preferredGenres: [], feedback },
    { preferredGenres, feedback }
  ])
  const heldOut = [...p.labels.keys()]
  assert.deepEqual(result.baselineTop, heldOut.slice(0, 5))
  for (const key of ['genresOnlyTop', 'feedbackOnlyTop', 'personalizedTop']) {
    assert.deepEqual(result[key], heldOut.slice(-5).reverse())
  }
})

test('reject invalid splits and feedback before passing data to rankGames', () => {
  const p = originalProfiles[1]
  function reject(changes, error) {
    assert.throws(() => evaluate(catalog, () => assert.fail('rankGames called'), { ...p, ...changes }), error)
  }
  const feedback = p.feedback[0]
  const [id] = p.labels.keys()
  reject({ feedback: [{ gameId: id, value: 1 }] }, /leaked/)
  reject({ feedback: [...p.feedback, feedback] }, /Duplicate feedback/)
  reject({ feedback: [{ gameId: 'absent', value: -1 }] }, /Unknown feedback/)
  reject({ feedback: [{ ...feedback, value: 0 }] }, /Invalid feedback/)
  reject({ labels: new Map([...p.labels].slice(1)) }, /Incomplete split/)
  reject({ labels: new Map(p.labels).set(id, 2) }, /Non-binary/)
  assert.throws(() => evaluate([...catalog, catalog[0]], reverse, p), /Duplicate catalog/)
})

test('reject mismatched candidates even outside the first five in any variant', () => {
  for (const invalidCall of [1, 2, 3]) {
    let count = 0
    const rank = (...args) => {
      const rows = reverse(...args)
      if (++count === invalidCall) rows[rows.length - 1] = rows[0]
      return rows
    }
    assert.throws(() => evaluate(catalog, rank, originalProfiles[1]), /Candidate mismatch/)
  }
})

test('CLI reports honest means, timings and a matched before/after trace', () => {
  const cli = fileURLToPath(new URL('./run.mjs', import.meta.url))
  const data = JSON.parse(execFileSync(process.execPath, [cli, '--json'], { encoding: 'utf8' }))
  const rows = data.precisionAt5
  assert.deepEqual(rows.map(row => row.name), profiles.map(p => p.name))
  const variants = ['baseline', 'genresOnly', 'feedbackOnly', 'personalized']
  for (const [i, row] of rows.entries()) {
    assert(row.p95Ms >= row.ms && row.ms >= 0)
    assert.equal(row.candidates, profiles[i].labels.size)
    for (const key of variants) {
      const top = row[key + 'Top']
      assert.equal(top.length, 5)
      assert(top.every(id => profiles[i].labels.has(id)))
      assert.equal(row[key], precision5(top, profiles[i].labels))
    }
  }
  for (const [subset, mean] of [
    [rows, data.mean], [rows.slice(0, 3), data.originalMean], [rows.slice(3), data.additionalMean]
  ]) {
    for (const key of [...variants, 'ms']) {
      assert.equal(mean[key], subset.reduce((sum, row) => sum + row[key], 0) / subset.length)
    }
  }
  const { genresOnly, drifting, traffic, crossGenre } = data.contrastTrace
  const [drift, highway] = ['test-drift-boss', 'test-highway-racer']
  assert(drifting[drift] < genresOnly[drift] && traffic[drift] > genresOnly[drift])
  assert(traffic[highway] < genresOnly[highway] && drifting[highway] > genresOnly[highway])
  assert(crossGenre.personalized['test-happy-wheels'] < crossGenre.genresOnly['test-happy-wheels'])
  const [empty, puzzle] = rows
  assert.deepEqual(empty.personalizedTop, empty.baselineTop)
  const { before, afterLike, after, feedback } = data.puzzleTrace
  assert.deepEqual(before.top, puzzle.genresOnlyTop)
  assert.deepEqual(after.top, puzzle.personalizedTop)
  assert.deepEqual(feedback, originalProfiles[1].feedback)
  assert(after.position < before.position)
  for (const stage of [before, afterLike, after]) {
    assert.equal(stage.id, 'test-mines')
    assert.equal(stage.top[stage.position - 1], stage.id)
    assert(stage.top.every(id => originalProfiles[1].labels.has(id)))
    assert.equal(stage.score, Object.values(stage.components).reduce((a, b) => a + b))
  }
})
