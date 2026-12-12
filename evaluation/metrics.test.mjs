import test from 'node:test'
import assert from 'node:assert/strict'
import ids from './ids.json' with { type: 'json' }
import { profiles } from './profiles.mjs'
import { evaluate, precision5 } from './metrics.mjs'

const catalog = ids.map(id => ({ id }))
test('precision counts hits only in first five', () => {
  assert.equal(precision5(ids, new Map([ids[0], ids[4], ids[5]].map(id => [id, 1]))), 0.4)
  assert.throws(() => precision5(ids.slice(0, 4), new Map()))
})

for (const p of profiles) test(p.name, () => {
  assert.equal(p.labels.size + p.feedback.length, ids.length)
  assert.equal([...p.labels.values()].reduce((a,b) => a+b), 5)
  const rank = (games, profile, seen) => {
    assert.deepEqual(Object.keys(profile).sort(), ['feedback', 'preferredGenres'])
    assert.deepEqual(seen, p.feedback.map(f => f.gameId))
    return games.filter(g => !seen.includes(g.id)).reverse().map(game => ({ game }))
  }
  const result = evaluate(catalog, rank, p)
  assert.deepEqual(result.baselineTop, [...p.labels.keys()].slice(0, 5))
  assert.deepEqual(result.personalizedTop, [...p.labels.keys()].reverse().slice(0, 5))
  assert.throws(() => evaluate(catalog, (...args) => rank(...args).slice(1), p), /Candidate mismatch/)
  assert.throws(() => evaluate(catalog, rank, {
    ...p, feedback: [{ gameId: p.labels.keys().next().value, value: 1 }]
  }), /leaked/)
})
