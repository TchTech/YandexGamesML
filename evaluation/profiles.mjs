import ids from './ids.json' with { type: 'json' }

function profile(name, preferredGenres, examples, positives) {
  const feedback = examples.map(([id, value]) => ({ gameId: 'test-' + id, value }))
  const heldOut = ids.filter(id => !feedback.some(f => f.gameId === id))
  const relevant = positives.map(id => 'test-' + id)
  if (!relevant.every(id => heldOut.includes(id))) throw Error('Invalid positive in ' + name)
  const labels = new Map(heldOut.map(id => [id, Number(relevant.includes(id))]))
  return { name, preferredGenres, feedback, labels }
}

export const profiles = [
  profile('No preferences', [], [], [
    '2048', 'basket-random', 'vex-3', 'drift-boss', 'minesweeper'
  ]),
  profile('Puzzle', ['Головоломки'], [['2048', 1], ['basket-random', -1]], [
    'sudoku', 'mahjongg-solitaire', 'minesweeper', 'checkers-online',
    'fireboy-and-watergirl-the-forest-temple'
  ]),
  profile('Racing', ['Гонки'], [['moto-x3m', 1], ['sudoku', -1]], [
    'drift-hunters', 'moto-x3m-pool-party', 'madalin-stunt-cars-2',
    'moto-x3m-winter', 'drift-boss'
  ])
]
