import { session } from "./session.ts"
import type { Card, Rank } from "./session.ts"
import { button, dialog, el, icon, picture, swipe } from "./elements.ts"
import type { Icon } from "./elements.ts"
import { explain, interests } from "./explain.ts"
import { savedLibrary } from "./library.ts"
import type { SavedView } from "./library.ts"
import { themeButton } from "./theme.ts"
import "./style.css"

const genreIcons = new Map<string, Icon>([
  ["Гонки", "race"], ["Головоломки", "puzzle"], ["Спорт", "sport"],
  ["Аркады", "arcade"], ["Стратегии", "strategy"], ["Логика", "logic"],
  ["Платформеры", "platform"], ["Защита", "defense"], ["Симуляторы", "simulation"],
  ["Настольные", "board"],
])

function help(gameCount: number) {
  const tips = el("div", "tips")
  for (const [title, text] of [
    ["Выберите жанры или пропустите", "Без предпочтений начнём по порядку каталога. Жанры можно изменить в любой момент."],
    ["Оцените игру", "«Нравится» сохранит игру и поднимет похожие. «Не моё» отодвинет их. Можно провести по обложке вправо или влево либо нажать → или ←."],
    ["Загляните в подборку", "В разделе «Почему эта игра?» видно, как ваши ответы меняют порядок рекомендаций."],
    ["Запустите игру", "Ссылка откроется в новой вкладке. Для игры понадобится интернет. Вернувшись, вы продолжите с той же карточки."],
  ]) tips.append(el("h3", "", title), el("p", "", text))
  tips.append(el("p", "muted note", `Тестовый каталог · ${gameCount} игр. Обложки — иллюстрации. Профиль хранится в этом браузере.`))
  dialog("Как это работает", tips)
}

function storage() {
  try { return window.localStorage } catch { return null }
}

export function mountApp<T extends Card>(
  root: HTMLElement, games: T[], rank: Rank<T>,
  study?: { select: (game: T) => void; stop: () => void },
) {
  // A moderated trial always starts fresh and must never touch a player's profile.
  const state = session(games, rank, study ? null : storage())
  const availableGenres = new Set(games.flatMap(game => game.genres))
  const genres = [
    ...[...genreIcons.keys()].filter(genre => availableGenres.delete(genre)),
    ...[...availableGenres].sort((a, b) => a.localeCompare(b, "ru")),
  ]
  const alert = el("div", "storage-warning", "Память браузера недоступна. После обновления страницы изменения могут потеряться.")
  alert.setAttribute("role", "status")
  const live = el("div", "sr")
  live.setAttribute("role", "status")
  document.body.append(live)
  type Screen = "home" | "feed" | "saved" | "profile"
  let screen: Screen = state.onboarding ? "home" : "feed"
  let details: T | undefined
  const savedView: SavedView = { query: "", genre: "", page: 0 }

  function navigate(next: Screen) {
    details = undefined
    screen = next
    render(true)
  }

  function openGame(game: T) {
    details = game
    render(true)
  }

  function chooser(editing: boolean) {
    const form = el("div", "chooser")
    if (!editing) {
      const title = el("h1", "welcome-title", "Во что сыграть дальше?")
      form.append(title, el("p", "subtitle", study ? "Выберите любимые жанры или пропустите этот шаг." : "Выберите жанры, чтобы начать подбор. Игры будут появляться по одной."))
    }
    const selected = new Set(state.genres)
    const group = el("div", "genres")
    group.setAttribute("role", "group")
    group.setAttribute("aria-label", "Любимые жанры")
    for (const genre of genres) {
      const chip = button(genre, "genre", () => {
        if (selected.has(genre)) selected.delete(genre)
        else selected.add(genre)
        chip.setAttribute("aria-pressed", String(selected.has(genre)))
      })
      const glyph = genreIcons.get(genre) ?? "arcade"
      chip.dataset.genreIcon = glyph
      const badge = el("span", "genre-icon")
      badge.append(icon(glyph))
      chip.prepend(badge)
      const check = icon("tick")
      check.classList.add("genre-check")
      chip.append(check)
      chip.setAttribute("aria-pressed", String(selected.has(genre)))
      group.append(chip)
    }
    const actions = el("div", "actions")
    function apply(values: string[]) {
      state.choose(values)
      navigate("feed")
    }
    const submit = button(editing ? "Применить" : "Подобрать игры", editing ? "subtle apply-genres" : "primary", () => apply([...selected]))
    submit.append(icon(editing ? "tick" : "arrow"))
    actions.append(submit)
    if (screen === "home" && !state.onboarding) actions.append(button("К подборке", "subtle", () => navigate("feed")))
    else if (!editing) actions.append(button("Пропустить", "subtle", () => apply([])))
    form.append(group, actions)
    return form
  }

  function reset() {
    const actions = el("div", "actions")
    const box = dialog("Сбросить всё?", el("p", "", "Жанры, оценки, сохранённые игры и история показов и переходов будут удалены из этого профиля."), actions)
    actions.append(button("Отмена", "subtle", () => box.close()),
      button("Сбросить всё", "danger", () => {
        box.close()
        state.reset()
        Object.assign(savedView, { query: "", genre: "", page: 0 })
        navigate("home")
      }))
  }

  function play(game: T, small = false) {
    if (!URL.canParse(game.launchUrl) || new URL(game.launchUrl).protocol !== "https:")
      return el("span", "muted", "Игра недоступна")
    if (study) {
      const pick = button(small ? "" : "Выбрать", small ? "icon-button mini" : "primary launch",
        () => study.select(game), "tick")
      pick.setAttribute("aria-label", "Выбрать " + game.title)
      return pick
    }
    const link = el("a", small ? "icon-button mini" : "primary launch")
    link.href = game.launchUrl
    link.target = "_blank"
    link.rel = "noopener noreferrer"
    link.setAttribute("aria-label", "Играть в " + game.title + " в новой вкладке")
    link.append(icon("play"))
    if (!small) link.append("Играть", icon("out"))
    function record() {
      state.launch(game.id)
      alert.hidden = state.persistent
    }
    link.onclick = record
    link.onauxclick = e => { if (e.button === 1) record() }
    return link
  }

  function saves(saved: T[]) {
    const panel = el("section", "panel saves")
    const title = el("h2", "saved-title")
    title.append(icon("heart"), "Сохранённые", el("span", "count", String(saved.length)))
    panel.append(title)
    if (!saved.length) panel.append(el("p", "muted", "Нажмите «Нравится», чтобы вернуться к игре позже."))
    const list = el("div", "list")
    for (const game of study ? saved : saved.slice(0, 4)) {
      const row = el("div", "saved-item")
      if (game.imageUrl) row.append(picture(game.imageUrl, "thumbnail"))
      const name = study ? el("strong", "", game.title) : button(game.title, "saved-name", () => openGame(game))
      row.append(name, play(game, true))
      list.append(row)
    }
    panel.append(list)
    if (!study && saved.length > 4)
      panel.append(button("Все сохранённые", "text", () => navigate("saved")))
    return panel
  }

  function vote(value: 1 | -1) {
    if (!state.current) return
    const focus = document.activeElement?.matches(".card :focus-visible") || document.activeElement?.matches(".card h1")
    const liked = state.current.title
    state.vote(value)
    render()
    if (focus) root.querySelector<HTMLButtonElement>(value === 1 ? ".like" : ".dislike")?.focus({ preventScroll: true })
    live.textContent = (value === 1 ? "В сохранённых — " + liked + ". " : "") +
      (state.current?.title ?? "Вы посмотрели все игры")
  }

  function card(hasSaved: boolean) {
    const panel = el("section", "panel card")
    const game = state.current
    if (!game) {
      panel.classList.add("finished")
      panel.append(el("h1", "", "Вы посмотрели все игры"),
        el("p", "muted", study ? "Можно выбрать игру из сохранённых или завершить поиск." :
          hasSaved ? "Играйте в сохранённые или начните подбор заново." :
            "Сбросьте историю, чтобы начать новую подборку."), study ?
          button("Завершить без выбора", "subtle", study.stop) : button("Начать заново", "primary", reset, "reset"))
      return panel
    }
    panel.dataset.game = game.id
    const cover = el("div", "cover")
    if (game.imageUrl) {
      const img = picture(game.imageUrl, "artwork")
      img.draggable = false
      cover.append(img)
    }
    const counter = el("span", "progress")
    counter.textContent = state.shownCount + " из " + games.length
    cover.append(counter)
    swipe(cover, vote)
    const info = el("div", "info")
    const tags = el("div", "tags")
    for (const genre of game.genres) tags.append(el("span", "", genre))
    const row = el("div", "row metadata")
    row.append(tags)
    if (!study) {
      const links = el("div", "card-links")
      links.append(button("Об игре", "text", () => openGame(game)),
        button("Почему эта игра?", "text why", () => explain(games, rank, state), "spark"))
      row.append(links)
    }
    const controls = el("div", "controls")
    const no = button("Не моё", "vote dislike", () => vote(-1), "cross")
    const yes = button("Нравится", "vote like", () => vote(1), "heart")
    no.setAttribute("aria-keyshortcuts", "ArrowLeft")
    yes.setAttribute("aria-keyshortcuts", "ArrowRight")
    controls.append(play(game), no, yes)
    info.append(el("h1", "", game.title), row, el("p", "description", game.description), controls)
    panel.append(cover, info)
    return panel
  }

  function gamePage(game: T) {
    const panel = el("article", "panel game-detail")
    const back = button("Назад", "text detail-back", () => navigate(screen))
    const tags = el("div", "tags")
    for (const genre of game.genres) tags.append(el("span", "", genre))
    panel.append(back, el("h1", "", game.title), tags)
    if (game.imageUrl) panel.append(picture(game.imageUrl, "detail-art"))
    panel.append(el("p", "description", game.description), play(game))
    return panel
  }

  function profilePage(savedCount: number) {
    const summary = el("section", "panel profile-summary")
    const identity = el("div", "profile-identity")
    const portrait = el("span", "avatar-disc")
    portrait.append(icon("person"))
    const label = el("div")
    label.append(el("h1", "", "Профиль"), el("p", "muted", "Гость · Данные в этом браузере"))
    identity.append(portrait, label)
    summary.append(identity)
    const totals = el("dl", "profile-totals")
    const launches = state.events.filter(event => event.type === "launch").length
    for (const [label, amount] of [
      ["Показы", state.shownCount], ["Оценки", state.feedback.length],
      ["Сохранённые", savedCount], ["Переходы в игры", launches],
    ] as const) {
      const item = el("div")
      item.append(el("dt", "", label), el("dd", "", String(amount)))
      totals.append(item)
    }
    const genres = el("div", "tags")
    for (const genre of state.genres) genres.append(el("span", "", genre))
    summary.append(totals, el("h2", "", "Выбранные жанры"))
    summary.append(genres.childElementCount ? genres : el("p", "muted", "Жанры не выбраны."))
    const panel = el("div", "profile-content")
    panel.append(summary, interests(state), button("Сбросить всё", "text reset-link", reset, "reset"))
    return panel
  }

  function render(focus = false) {
    const saved = state.saved
    const header = el("header")
    const masthead = el("div", "row masthead")
    const brand = study ? el("div", "brand", "Игронавт")
      : button("Игронавт", "brand", () => navigate("home"))
    if (!study) brand.setAttribute("aria-label", "Игронавт, на главную")
    const tools = el("div", "tools")
    if (study) tools.append(button("Завершить без выбора", "text", study.stop))
    else {
      const about = button("Как это работает", "text help", () => help(games.length), "help")
      about.setAttribute("aria-label", "Как это работает")
      tools.append(about)
    }
    if (!study) {
      const profile = button("", "profile-entry", () => navigate("profile"))
      profile.setAttribute("aria-label", "Профиль")
      profile.title = "Профиль"
      if (screen === "profile") profile.setAttribute("aria-current", "page")
      const avatar = el("span", "avatar-disc")
      avatar.append(icon("person"))
      profile.append(avatar)
      tools.append(themeButton, profile)
    }
    masthead.append(brand)
    header.append(masthead)
    if (!study && !state.onboarding) {
      const nav = el("nav", "navigation")
      nav.setAttribute("aria-label", "Разделы")
      const sections = [
        ["home", "Главная"], ["feed", "Подборка"], ["saved", "Сохранённые"],
      ] as const
      for (const [section, label] of sections) {
        const item = button(label, "nav-item", () => navigate(section))
        if (section === screen && !details) item.setAttribute("aria-current", "page")
        nav.append(item)
      }
      masthead.append(nav)
    }
    masthead.append(tools)
    const page = el("main")
    if (details) {
      page.className = "game-page"
      page.append(gamePage(details))
    } else if (screen === "home") {
      page.className = "welcome panel"
      page.append(chooser(false))
    } else if (screen === "saved") {
      page.className = "saved-page"
      page.append(...savedLibrary(saved, savedView, openGame, play, () => navigate("feed")))
    } else if (screen === "profile") {
      page.className = "profile-page"
      page.append(profilePage(saved.length))
    } else {
      page.className = "feed"
      const filters = el("section", "panel filters")
      filters.append(el("h2", "", "Жанры"), chooser(true))
      const side = el("aside")
      side.append(filters, saves(saved))
      page.append(card(saved.length > 0), side)
    }
    alert.hidden = Boolean(study) || state.persistent
    root.replaceChildren(header, alert, page)
    if (focus || (!state.current && !state.onboarding)) {
      const h1 = root.querySelector("h1")!
      h1.tabIndex = -1
      h1.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
  }

  function onKey(e: KeyboardEvent) {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || screen !== "feed" || details || !state.current
      || document.querySelector("dialog[open]") || document.activeElement?.closest("aside, header") || e.defaultPrevented) return
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
    e.preventDefault()
    vote(e.key === "ArrowRight" ? 1 : -1)
  }
  document.addEventListener("keydown", onKey)
  render()
  return () => {
    document.removeEventListener("keydown", onKey)
    live.remove()
  }
}
