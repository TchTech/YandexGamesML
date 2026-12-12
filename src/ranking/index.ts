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

// Binary bag of words. Ignore short function words and count each token once.
function features(game: Game) {
  return {
    genres: new Set(game.genres),
    words: new Set(game.description.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []),
  }
}

function jaccard(a: Set<string>, b: Set<string>): number {
  let common = 0
  for (const key of a) if (b.has(key)) common++
  return common ? common / (a.size + b.size - common) : 0
}

export function rankGames(
  catalog: Game[],
  profile: RankingProfile,
  seenIds: string[] = [],
): RankedGame[] {
  const preferred = new Set(profile.preferredGenres)
  const seen = new Set(seenIds)
  const byId = new Map(catalog.map(game => [game.id, features(game)]))
  const history = profile.feedback.flatMap(({ gameId, value }) => {
    const item = byId.get(gameId)
    return item ? [{ item, value }] : []
  })

  const ranked: RankedGame[] = []
  for (const game of catalog) {
    if (seen.has(game.id)) continue
    const { genres, words } = byId.get(game.id)!
    let feedbackGenre = 0
    let content = 0
    // Mean signed similarity keeps the feedback scale independent of history size.
    for (const { item, value } of history) {
      feedbackGenre += value * jaccard(genres, item.genres) / history.length
      content += value * jaccard(words, item.words) / history.length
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
