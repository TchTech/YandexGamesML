export interface Game {
  id: string
  title: string
  description: string
  genres: string[]
  launchUrl: string
  imageUrl?: string
}

export interface Feedback {
  gameId: string
  value: 1 | -1
}

export interface RankingProfile {
  preferredGenres: string[]
  feedback: Feedback[]
}

export interface RankedGame {
  game: Game
  score: number
  components: { preference: number; feedbackGenre: number; content: number }
}

// Fixed before evaluation. Components are already weighted and sum to score.
const weights = { preference: 1, feedbackGenre: 0.7, content: 0.3 } as const

type Features = { genres: Set<string>; words: Map<string, number> }

function jaccard(a: Set<string>, b: Set<string>): number {
  let common = 0
  for (const key of a) if (b.has(key)) common++
  return common ? common / (a.size + b.size - common) : 0
}

function textFeatures(catalog: Game[]): Map<string, Features> {
  const tokens = catalog.map(game =>
    game.description.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [],
  )
  const documentFrequency = new Map<string, number>()
  for (const words of tokens) {
    for (const word of new Set(words)) {
      documentFrequency.set(word, (documentFrequency.get(word) ?? 0) + 1)
    }
  }

  return new Map(catalog.map((game, index) => {
    const counts = new Map<string, number>()
    for (const word of tokens[index]) counts.set(word, (counts.get(word) ?? 0) + 1)
    const vector = new Map<string, number>()
    for (const [word, count] of counts) {
      const idf = Math.log((1 + catalog.length) / (1 + documentFrequency.get(word)!)) + 1
      vector.set(word, (1 + Math.log(count)) * idf)
    }
    const norm = Math.sqrt([...vector.values()].reduce((sum, value) => sum + value ** 2, 0))
    if (norm) for (const [word, value] of vector) vector.set(word, value / norm)
    return [game.id, { genres: new Set(game.genres), words: vector }]
  }))
}

function cosine(a: Map<string, number>, b: Map<string, number>): number {
  let score = 0
  for (const [word, value] of a) score += value * (b.get(word) ?? 0)
  return score
}

export function rankGames(
  catalog: Game[],
  profile: RankingProfile,
  seenIds: string[] = [],
): RankedGame[] {
  const preferred = new Set(profile.preferredGenres)
  const seen = new Set(seenIds)
  // A cold start needs genre overlap only. Keep the text features out of this path.
  const byId = profile.feedback.length ? textFeatures(catalog) : undefined
  const history = profile.feedback.flatMap(({ gameId, value }) => {
    // A vote implies a prior impression even when seenIds is omitted.
    seen.add(gameId)
    const item = byId?.get(gameId)
    return item ? [{ item, value }] : []
  })

  const ranked: RankedGame[] = []
  for (const game of catalog) {
    if (seen.has(game.id)) continue
    const features = byId?.get(game.id)
    const genres = features?.genres ?? new Set(game.genres)
    let feedbackGenre = 0
    let content = 0
    // Mean signed similarity keeps the feedback scale independent of history size.
    if (features) {
      for (const { item, value } of history) {
        feedbackGenre += value * jaccard(genres, item.genres) / history.length
        content += value * cosine(features.words, item.words) / history.length
      }
    }
    const components = {
      preference: weights.preference * jaccard(genres, preferred),
      feedbackGenre: weights.feedbackGenre * feedbackGenre,
      content: weights.content * content,
    }
    const score = components.preference + components.feedbackGenre + components.content
    ranked.push({ game, score, components })
  }
  // Stable Array.sort (ES2019+) preserves catalog order for equal scores.
  return ranked.sort((a, b) => b.score - a.score)
}
