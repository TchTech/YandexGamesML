import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import catalog from '../../data/catalog.json' with { type: 'json' }
import { rankGames } from './index.ts'

const empty = { preferredGenres: [], feedback: [] }
const games = [
  { ...catalog[0], id: 'z', genres: ['Спорт'], description: 'Теннис' },
  { ...catalog[0], id: 'a', genres: ['Гонки'], description: 'Дрифт' },
  { ...catalog[0], id: 'seed', genres: ['Гонки'], description: 'Дрифт' },
]

test('test catalog has unique IDs, public HTTPS URLs and local covers', () => {
  assert.ok(catalog.length >= 30)
  for (const key of ['id', 'launchUrl']) {
    assert.equal(new Set(catalog.map(game => game[key])).size, catalog.length)
  }
  for (const game of catalog) {
    assert.match(game.id, /^test-[a-z0-9-]+$/)
    assert.equal(game.imageUrl, `/covers/${game.id}.webp`)
    const cover = readFileSync(new URL(`../../public${game.imageUrl}`, import.meta.url))
    assert.equal(cover.toString('ascii', 0, 4), 'RIFF', game.imageUrl)
    assert.equal(cover.toString('ascii', 8, 12), 'WEBP', game.imageUrl)
    assert.equal(cover.readUInt32LE(4) + 8, cover.length, game.imageUrl)
    assert.ok(Array.isArray(game.genres) && new Set(game.genres).size >= 2)
    for (const field of [game.title, game.description, ...game.genres]) {
      assert.ok(typeof field === 'string' && field.trim())
    }
    const url = new URL(game.launchUrl)
    assert.equal(url.protocol, 'https:')
    assert.ok(url.hostname.includes('.') && url.pathname.length > 1)
  }
})

test('ties retain catalog order across calls', () => {
  const first = rankGames(games, empty)
  assert.deepEqual(first.map(row => row.game.id), ['z', 'a', 'seed'])
  assert.deepEqual(rankGames(games, empty), first)
})

test('genre preference promotes matching games', () => {
  const [top] = rankGames(games, { ...empty, preferredGenres: ['Гонки'] })
  assert.equal(top.game.id, 'a')
  assert.equal(top.score, 1)
})

test('seen games are excluded even at exhaustion', () => {
  assert.deepEqual(rankGames(games, empty, ['a', 'z']).map(row => row.game.id), ['seed'])
  assert.deepEqual(rankGames(games, empty, games.map(game => game.id)), [])
})

test('feedback excludes rated games even with missing or partial impression history', () => {
  const profile = {
    preferredGenres: ['Головоломки'],
    feedback: [{ gameId: 'test-2048', value: 1 }, { gameId: 'test-basket-random', value: -1 }],
  }
  const ranked = rankGames(catalog, profile)
  assert.equal(ranked[0].game.id, 'test-mines')
  assert.deepEqual(ranked, rankGames(catalog, profile, ['test-2048', 'test-basket-random']))
  const skipped = ['test-mines']
  assert.deepEqual(rankGames(catalog, profile, skipped), ranked.slice(1))
  assert.deepEqual(skipped, ['test-mines'])
})

for (const value of [1, -1]) {
  test(`feedback ${value} from a seen game changes both components`, () => {
    const feedback = [{ gameId: 'seed', value }]
    const rows = rankGames(games, { ...empty, feedback }, ['seed'])
    const match = rows[value === 1 ? 0 : 1]
    assert.equal(match.game.id, 'a')
    assert.equal(match.score, value)
    assert.deepEqual(match.components, {
      preference: 0, feedbackGenre: value * 0.7, content: value * 0.3,
    })
  })
}

test('description overlap breaks a genre tie', () => {
  const sample = games.map(game => ({ ...game, genres: ['Аркады'] }))
  const feedback = [{ gameId: 'seed', value: 1 }]
  const [top] = rankGames(sample, { ...empty, feedback }, ['seed'])
  assert.equal(top.game.id, 'a')
  assert.equal(top.components.content, 0.3)
})

test('TF-IDF gives rarer description terms more weight', () => {
  const sample = [
    { ...games[0], id: 'source', genres: ['Аркады'], description: 'theoretical common' },
    { ...games[0], id: 'common', genres: ['Аркады'], description: 'common' },
    { ...games[0], id: 'rare', genres: ['Аркады'], description: 'theoretical' },
    { ...games[0], id: 'other', genres: ['Аркады'], description: 'common' },
  ]
  const feedback = [{ gameId: 'source', value: 1 }]
  const ranked = rankGames(sample, { ...empty, feedback }, ['source', 'other'])
  assert.deepEqual(ranked.map(row => row.game.id), ['rare', 'common'])
})
