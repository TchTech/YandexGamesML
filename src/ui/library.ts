import type { Card } from "./session.ts"
import { button, el, icon, picture } from "./elements.ts"

const pageSize = 12

export interface SavedView {
  query: string
  genre: string
  page: number
}

function normalize(text: string) {
  return text.toLocaleLowerCase("ru").replaceAll("ё", "е")
}

export function savedLibrary<T extends Card>(
  games: T[],
  view: SavedView,
  open: (game: T) => void,
  play: (game: T) => HTMLElement,
  showFeed: () => void,
) {
  const header = el("div", "library-header")
  const title = el("h1", "", "Сохранённые")
  header.append(title, el("span", "count", String(games.length)))
  if (games.length === 0) {
    const empty = el("section", "panel library-empty")
    empty.append(el("p", "muted", "Игры с отметкой «Нравится» появятся здесь."),
      button("К подборке", "primary", showFeed))
    return [header, empty]
  }

  const controls = el("div", "library-filters")
  const searchField = el("div", "library-field")
  const searchLabel = el("label", "", "Поиск")
  searchLabel.htmlFor = "saved-search"
  const search = el("input")
  search.id = "saved-search"
  search.type = "search"
  search.placeholder = "Название или описание"
  search.value = view.query
  searchField.append(searchLabel, search)

  const genreField = el("div", "library-field")
  const genreLabel = el("label", "", "Жанр")
  genreLabel.htmlFor = "saved-genre"
  const select = el("select")
  select.id = "saved-genre"
  const genres = new Set(games.flatMap(game => game.genres))
  for (const genre of ["", ...[...genres].sort((a, b) => a.localeCompare(b, "ru"))]) {
    const option = el("option", "", genre || "Все жанры")
    option.value = genre
    select.append(option)
  }
  select.value = genres.has(view.genre) ? view.genre : ""
  view.genre = select.value
  genreField.append(genreLabel, select)
  const clear = button("Сбросить фильтры", "text library-clear", () => {
    search.value = ""
    select.value = ""
    changeFilters()
    search.focus()
  })
  controls.append(searchField, genreField, clear)

  const status = el("p", "muted library-status")
  status.setAttribute("role", "status")
  const results = el("div", "library-results")
  results.tabIndex = -1
  const pagination = el("nav", "library-pagination")
  pagination.setAttribute("aria-label", "Страницы сохранённых")
  const previous = button("Назад", "subtle", () => changePage(-1))
  const next = button("Дальше", "subtle", () => changePage(1))
  const pageLabel = el("span", "muted")
  pagination.append(previous, pageLabel, next)

  const searchable = games.map(game => ({
    game, text: normalize([game.title, game.description, ...game.genres].join(" ")),
  }))

  function changeFilters() {
    view.query = search.value
    view.genre = select.value
    view.page = 0
    renderResults()
  }

  function changePage(step: number) {
    view.page += step
    renderResults()
    results.focus({ preventScroll: true })
    results.scrollIntoView({ block: "start" })
  }

  function card(game: T) {
    const tile = el("article", "panel saved-item library-card")
    tile.dataset.game = game.id
    const cover = el("div", "library-cover")
    cover.append(icon("arcade"))
    if (game.imageUrl) {
      const image = picture(game.imageUrl, "library-art")
      image.loading = "lazy"
      cover.append(image)
    }
    const body = el("div", "library-card-body")
    const heading = el("h3")
    heading.append(button(game.title, "saved-name", () => open(game)))
    const tags = el("div", "tags")
    for (const genre of game.genres) tags.append(el("span", "", genre))
    body.append(heading, tags, el("p", "library-description", game.description), play(game))
    tile.append(cover, body)
    return tile
  }

  function renderResults() {
    const words = normalize(view.query).trim().split(/\s+/u).filter(Boolean)
    const matching = searchable.filter(({ game, text }) =>
      (!view.genre || game.genres.includes(view.genre)) && words.every(word => text.includes(word)))
    const pageCount = Math.ceil(matching.length / pageSize)
    view.page = Math.max(0, Math.min(view.page, pageCount - 1))
    const start = view.page * pageSize
    const groups = new Map<string, T[]>()
    for (const { game } of matching.slice(start, start + pageSize)) {
      const genre = view.genre || game.genres[0] || "Другие игры"
      const group = groups.get(genre) ?? []
      group.push(game)
      groups.set(genre, group)
    }

    const sections: HTMLElement[] = []
    for (const [genre, group] of groups) {
      const section = el("section", "library-group")
      section.dataset.size = String(Math.min(group.length, 3))
      const grid = el("div", "library-grid")
      grid.append(...group.map(card))
      section.append(el("h2", "", genre), grid)
      sections.push(section)
    }
    results.replaceChildren(...sections)
    if (!matching.length) results.append(el("p", "panel library-empty", "По этим фильтрам ничего не найдено."))
    status.textContent = matching.length
      ? "Показано " + (start + 1) + "–" + Math.min(start + pageSize, matching.length) + " из " + matching.length
      : "Найдено 0 игр"
    pagination.hidden = pageCount <= 1
    previous.disabled = view.page === 0
    next.disabled = view.page + 1 >= pageCount
    pageLabel.textContent = (view.page + 1) + " / " + pageCount
    clear.disabled = !view.genre && !view.query
  }

  search.oninput = changeFilters
  select.onchange = changeFilters
  renderResults()
  return [header, controls, status, results, pagination]
}
