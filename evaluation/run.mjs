import assert from 'node:assert/strict'
import catalog from '../data/catalog.json' with { type: 'json' }
import { rankGames } from '../src/ranking/index.ts'
import ids from './ids.json' with { type: 'json' }
import { profiles, originalProfiles, contrastProfiles } from './profiles.mjs'
import { evaluate, timing } from './metrics.mjs'

assert.deepEqual(catalog.map(game => game.id), ids, 'Catalog order differs from frozen baseline')
const results = profiles.map(p => evaluate(catalog, rankGames, p, { benchmark: true }))
const fields = ['baseline', 'genresOnly', 'feedbackOnly', 'personalized', 'ms']
function averages(rows) {
  return Object.fromEntries(fields.map(key => [
    key, rows.reduce((sum, row) => sum + row[key], 0) / rows.length
  ]))
}

const { preferredGenres, feedback } = profiles.find(p => p.name === 'Puzzle')
function trace(entries) {
  const seen = feedback.map(f => f.gameId)
  const ranked = rankGames(catalog, { preferredGenres, feedback: entries }, seen)
  const index = ranked.findIndex(r => r.game.id === 'test-mines')
  assert(index >= 0, 'Trace game is missing from the ranked catalog')
  const { game, score, components } = ranked[index]
  return {
    id: game.id, position: index + 1, score, components,
    top: ranked.slice(0, 5).map(row => row.game.id)
  }
}

const mean = averages(results)
const originalMean = averages(results.slice(0, originalProfiles.length))
const additionalMean = averages(results.slice(originalProfiles.length))
const puzzleTrace = {
  feedback, before: trace([]), afterLike: trace(feedback.slice(0, 1)), after: trace(feedback)
}

function positions(profile, feedback, targets) {
  const seen = profile.feedback.map(vote => vote.gameId)
  const ranked = rankGames(catalog, { preferredGenres: profile.preferredGenres, feedback }, seen)
  const order = new Map(ranked.map(({ game }, index) => [game.id, index + 1]))
  for (const id of targets) assert(order.has(id), 'Trace game is missing: ' + id)
  return Object.fromEntries(targets.map(id => [id, order.get(id)]))
}

const [drifting, traffic, stunts] = contrastProfiles
const racingTargets = ['test-drift-boss', 'test-highway-racer']
const stuntTargets = ['test-happy-wheels']
const contrastTrace = {
  genresOnly: positions(drifting, [], racingTargets),
  drifting: positions(drifting, drifting.feedback, racingTargets),
  traffic: positions(traffic, traffic.feedback, racingTargets),
  crossGenre: {
    genresOnly: positions(stunts, [], stuntTargets),
    personalized: positions(stunts, stunts.feedback, stuntTargets)
  }
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({
    precisionAt5: results, mean, originalMean, additionalMean, timing, puzzleTrace, contrastTrace
  }, null, 2))
} else {
  const titles = new Map(catalog.map(g => [g.id, g.title]))
  const fixed = number => number.toFixed(3)
  console.log('Precision@5  ·  Синтетические профили  ·  Кандидаты совпадают во всех четырёх вариантах')
  console.log('Профиль                  N  Каталог    Жанры   Ответы   Вместе   p50 мс   p95 мс')
  for (const row of [
    ...results,
    { name: 'Исходные профили', ...originalMean },
    { name: 'Новые профили', ...additionalMean },
    { name: 'Все профили', ...mean }
  ]) {
    const scores = fields.map(key => fixed(row[key]).padStart(8))
    console.log(row.name.padEnd(23), String(row.candidates ?? '').padStart(2),
      ...scores, row.p95Ms === undefined ? '' : fixed(row.p95Ms).padStart(8))
  }
  console.log(`Замеры полного rankGames на профиль · прогревов ${timing.warmups}, вызовов ${timing.runs}.`)
  console.log('В строках групп указаны средние по профилям, в том числе среднее медиан времени.')
  console.log('\nСапёр  ·  Выбраны головоломки, 2048 и Basket Random исключены на каждом шаге.')
  console.log('Балл = выбранные жанры + жанры из ответов + сходство описаний')
  for (const [label, row] of [
    ['Без ответов', puzzleTrace.before],
    ['+ 2048', puzzleTrace.afterLike],
    ['+ 2048, − Basket Random', puzzleTrace.after]
  ]) {
    const { preference, feedbackGenre, content } = row.components
    console.log(`${label}  ·  место ${row.position}  ·  ${fixed(row.score)} = ${fixed(preference)} + ${fixed(feedbackGenre)} + ${fixed(content)}`)
    console.log('  ' + row.top.map(id => titles.get(id)).join(' → '))
  }
  console.log('\nГонки · Одинаковые начальные жанры и кандидаты · Места Drift Boss / Highway Racer')
  for (const [label, pair] of [
    ['Только жанры', contrastTrace.genresOnly],
    ['+ Drift Escape, − Racing Limits', contrastTrace.drifting],
    ['− Drift Escape, + Racing Limits', contrastTrace.traffic],
  ]) console.log(label + ' · ' + racingTargets.map(id => pair[id]).join(' / '))
  console.log('Happy Wheels, без жанра «Гонки» · + Moto X3M, − Drift Hunters · место ' +
    contrastTrace.crossGenre.genresOnly[stuntTargets[0]] + ' → ' +
    contrastTrace.crossGenre.personalized[stuntTargets[0]])
  console.log('\nВсе топ-5 и точные значения · npm run --silent evaluate -- --json')
}
