import { fresh } from "../profile/index.ts"
import type { Card, Rank, session } from "./session.ts"
import { el, icon, dialog } from "./elements.ts"

type Session<T extends Card> = ReturnType<typeof session<T>>

// The active card is already logged as shown. Include it in both orders.
export function orderComparison<T extends Card>(games: T[], rank: Rank<T>, state: Session<T>) {
  const current = state.current
  if (!current) return
  const seen = state.previousIds
  const candidates = games.filter(game => !seen.includes(game.id))
  const profile = { ...fresh(), preferredGenres: state.genres, feedback: state.feedback }
  const baseline = candidates.findIndex(game => game.id === current.id) + 1
  const personal = rank(games, profile, seen).findIndex(row => row.game.id === current.id) + 1
  if (!baseline || !personal) return
  return { baseline, personal, total: candidates.length }
}

// Keep the candidate set fixed. Only remove the latest vote, never the game exclusion.
export function positionChange<T extends Card>(games: T[], rank: Rank<T>, state: Session<T>) {
  const vote = state.feedback.at(-1)
  const current = state.current
  const last = state.events.filter(event => event.type !== "launch").at(-2)
  if (!vote || last?.type !== "feedback" || !current) return
  const profile = { ...fresh(), preferredGenres: state.genres, feedback: state.feedback.slice(0, -1) }
  const before = rank(games, profile, state.previousIds).findIndex(r => r.game.id === current.id)
  const rated = state.gameById(vote.gameId)
  if (before < 0 || !rated) return
  return { before: before + 1, rated, value: vote.value }
}

export function explain<T extends Card>(games: T[], rank: Rank<T>, state: Session<T>) {
  const game = state.current, parts = state.explanation
  if (!game || !parts) return
  const body = el("div", "explanation")
  body.append(el("h3", "", game.title))
  const genres = game.genres.filter(g => state.genres.includes(g))
  if (genres.length) body.append(el("p", "", "Из выбранных вами жанров здесь есть " +
    genres.map(g => "«" + g + "»").join(" и ") + "."))
  if (!state.feedback.length && !genres.length) {
    body.append(el("p", "", state.genres.length
      ? "Среди оставшихся игр нет совпадений с выбранными жанрами. Показываем первую по порядку каталога."
      : "Пока нет предпочтений и оценок, поэтому игры идут по порядку каталога. Первый ответ поможет настроить подборку."))
  }
  const order = orderComparison(games, rank, state)
  if (order && (state.feedback.length || state.genres.length)) {
    body.append(el("p", "", `В порядке каталога игра занимает ${order.baseline}-е место из ${order.total}. В вашей подборке — ${order.personal}-е из ${order.total}.`))
  }
  const change = positionChange(games, rank, state)
  if (change && order?.personal === 1) {
    const { before, rated, value } = change
    const overlap = game.genres.filter(g => rated.genres.includes(g))
    const after = before === 1 ? "игра осталась на первом месте." :
      "игра поднялась с " + before + "-го места на первое."
    body.append(el("p", "", "После ответа «" + (value === 1 ? "Нравится" : "Не моё") +
      "» на " + rated.title + " " + after))
    if (overlap.length) body.append(el("p", "", "Общие жанры — " + overlap.join(", ") + "."))
  }
  if (state.feedback.length)
    body.append(el("p", "", "Сходство с понравившимися играми добавляет баллы, а с отклонёнными вычитает их. Учитываем все ваши ответы."))
  const summary = el("div", "scores")
  function line(label: string, value: number) {
    const row = el("div", "row")
    row.append(el("span", "", label), el("b", "", value.toFixed(3).replace(".", ",")))
    summary.append(row)
  }
  line("Выбранные жанры", parts.preference)
  line("Сходство жанров по ответам", parts.feedbackGenre)
  line("Сходство описаний по ответам", parts.content)
  line("Итоговый балл", parts.preference + parts.feedbackGenre + parts.content)
  body.append(summary, el("p", "muted note", "Показываем игру с наибольшим баллом среди непросмотренных. При равенстве решает порядок каталога."))
  dialog("Почему эта игра?", body)
}

export function interests<T extends Card>(state: Session<T>, edit: HTMLButtonElement) {
  const panel = el("section", "panel interests")
  const head = el("div", "row")
  const title = el("h2")
  title.append(icon("bars"), "Интересы")
  head.append(title, edit)
  panel.append(head)
  const genres = el("div", "tags")
  for (const g of state.genres) genres.append(el("span", "", g))
  if (genres.childNodes.length) panel.append(genres)
  const signals = new Map<string, number>()
  for (const vote of state.feedback) {
    const game = state.gameById(vote.gameId)
    for (const genre of game?.genres ?? []) signals.set(genre, (signals.get(genre) ?? 0) + vote.value)
  }
  const sorted = [...signals].filter(([,n]) => n !== 0).sort((a,b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3)
  if (!sorted.length) {
    panel.append(el("p", "muted", state.feedback.length
      ? "Пока ни один жанр не перевесил. Продолжайте оценивать игры."
      : "Здесь появятся любимые жанры по вашим оценкам."))
    return panel
  }
  const max = Math.abs(sorted[0][1])
  for (const [genre, n] of sorted) {
    const bar = el("div", "bar" + (n < 0 ? " negative" : ""))
    const rail = el("div", "rail"), fill = el("div")
    fill.style.width = Math.abs(n) / max * 100 + "%"
    rail.append(fill)
    bar.append(el("span", "", genre), rail, el("b", "", (n > 0 ? "+" : "") + n))
    panel.append(bar)
  }
  panel.append(el("small", "muted", "Лайки минус отказы по жанрам"))
  return panel
}
