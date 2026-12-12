import catalog from '../data/catalog.json' with { type: 'json' }
import { rankGames } from '../src/ranking/index.ts'
import { profiles } from './profiles.mjs'
import { evaluate } from './metrics.mjs'

const results = profiles.map(p => evaluate(catalog, rankGames, p))
const mean = key => results.reduce((sum, r) => sum + r[key], 0) / results.length
const { preferredGenres, feedback } = profiles[1]
function trace(entries) {
  const seen = feedback.map(f => f.gameId)
  const ranked = rankGames(catalog, { preferredGenres, feedback: entries }, seen)
  const index = ranked.findIndex(r => r.game.id === 'test-sudoku')
  const { game, ...details } = ranked[index]
  return { id: game.id, position: index + 1, ...details }
}
console.log(JSON.stringify({
  precisionAt5: results,
  mean: { baseline: mean('baseline'), personalized: mean('personalized'), ms: mean('ms') },
  puzzleTrace: { feedback, before: trace([]), after: trace(feedback) }
}, null, 2))
