import ids from './ids.json' with { type: 'json' }

function profile(name, preferredGenres, examples, positives) {
  const feedback = examples.map(([id, value]) => ({ gameId: 'test-' + id, value }))
  const heldOut = ids.filter(id => !feedback.some(f => f.gameId === id))
  const relevant = positives.map(id => 'test-' + id)
  if (!relevant.every(id => heldOut.includes(id))) throw Error('Invalid positive in ' + name)
  const labels = new Map(heldOut.map(id => [id, Number(relevant.includes(id))]))
  return { name, preferredGenres, feedback, labels }
}

export const originalProfiles = [
  profile('No preferences', [], [], [
    '2048', 'basket-random', 'solo', 'drift-boss', 'mines'
  ]),
  profile('Puzzle', ['Головоломки'], [['2048', 1], ['basket-random', -1]], [
    'solo', 'mines', 'mahjongg-solitaire',
    'fireboy-and-watergirl-the-forest-temple', 'fireboy-and-watergirl-5-elements'
  ]),
  profile('Racing', ['Гонки'], [['moto-x3m', 1], ['basket-random', -1]], [
    'drift-hunters', 'moto-x3m-pool-party', 'madalin-stunt-cars-2',
    'moto-x3m-spooky-land', 'drift-boss'
  ])
]

// Manual labels and selection rules are fixed in FIXTURES.md before scoring.
export const additionalProfiles = [
  profile('Tower defense', [], [['bloons-tower-defense', 1], ['ovo', -1]], [
    'cursed-treasure-2', 'bloons-tower-defense-4', 'cursed-treasure',
    'bloons-tower-defense-3', 'tower-defense'
  ]),
  profile('Sports without motors', ['Спорт'], [
    ['basketball-stars-2019', 1], ['moto-x3m', -1]
  ], [
    'basket-random', 'soccer-random', 'basketbros', 'boxing-random', 'volley-random'
  ]),
  profile('Logic and drift', ['Логика', 'Гонки'], [
    ['2048', 1], ['drift-hunters', 1], ['moto-x3m', -1]
  ], [
    'mahjongg-solitaire', 'solo', 'mines', 'drift-boss', 'pegs'
  ])
]

export const profiles = [...originalProfiles, ...additionalProfiles]
