import { session } from "./session.ts"
import type { Card, Rank } from "./session.ts"
import "./style.css"

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = "") {
  const el = document.createElement(tag)
  el.textContent = text
  return el
}

export function mountApp<T extends Card>(root: HTMLElement, games: T[], rank: Rank<T>) {
  const state = session(games, rank, window.localStorage)
  const genres = [...new Set(games.flatMap(g => g.genres))]
  root.classList.add("gamesml")
  root.lang = "ru"

  function button(label: string, action: () => void, primary = false) {
    const b = element("button", label)
    b.type = "button"
    if (primary) b.className = "primary"
    b.onclick = () => { action(); render() }
    return b
  }

  function play(game: Card) {
    if (!/^https?:\/\//i.test(game.launchUrl) || !URL.canParse(game.launchUrl))
      return element("span", "Игра недоступна")
    const a = element("a", "Играть ↗")
    a.href = game.launchUrl
    a.target = "_blank"
    a.rel = "noopener noreferrer"
    a.onclick = () => state.launch(game.id)
    a.onauxclick = e => { if (e.button === 1) state.launch(game.id) }
    return a
  }

  let editing = false
  function render() {
    const panel = element("section")
    panel.setAttribute("aria-live", "polite")
    const header = element("header")
    header.append(element("strong", "Игры для вас"))
    root.replaceChildren(header, panel)
    if (state.onboarding || editing) {
      const selected = new Set(state.genres)
      panel.append(element("h1", "Во что любите играть?"),
        element("p", "Выберите несколько жанров или оставьте выбор пустым."))
      const options = element("div")
      for (const genre of genres) {
        const chip = element("button", genre)
        chip.type = "button"
        chip.setAttribute("aria-pressed", String(selected.has(genre)))
        chip.onclick = () => {
          if (selected.has(genre)) selected.delete(genre)
          else selected.add(genre)
          chip.setAttribute("aria-pressed", String(selected.has(genre)))
        }
        options.append(chip)
      }
      panel.append(options, button("Показать игры", () => {
        editing = false
        state.choose([...selected])
      }, true), editing ? button("Отмена", () => { editing = false })
        : button("Пропустить", () => state.choose([])))
      return
    }
    header.append(button("Изменить жанры", () => { editing = true }))
    const game = state.current
    const reset = button("Сбросить всё", () => {
      if (window.confirm("Удалить историю, оценки и сохранённые игры?")) state.reset()
    })
    if (game) {
      if (game.imageUrl) {
        const img = element("img")
        img.alt = ""
        img.onerror = () => img.remove()
        img.src = game.imageUrl
        panel.append(img)
      }
      panel.append(element("small", game.genres.join(" · ")), element("h1", game.title),
        element("p", game.description), play(game),
        button("♥ Нравится", () => state.vote(1), true),
        button("Не моё", () => state.vote(-1)))
    } else {
      panel.append(element("h1", "Вы посмотрели все игры"),
        element("p", "Загляните в сохранённые или сбросьте историю и начните заново."))
    }
    const saved = state.saved
    const list = element("aside")
    list.append(element("h2", "Сохранённые · " + saved.length))
    if (!saved.length) list.append(element("p", "Здесь появятся игры с отметкой «Нравится»."))
    for (const item of saved) {
      const row = element("div")
      row.append(element("strong", item.title), play(item))
      list.append(row)
    }
    root.append(list, reset)
  }
  render()
}
