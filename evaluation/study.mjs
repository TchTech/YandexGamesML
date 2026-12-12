// Standalone Vite development page. The ordinary app never imports this module.
import catalog from "../data/catalog.json" with { type: "json" }
import { rankGames } from "../src/ranking/index.ts"
import { themeButton } from "../src/ui/theme.ts"
import { mountApp } from "../src/ui/index.ts"
import { el, button, dialog } from "../src/ui/elements.ts"

const root = document.querySelector("#app")
const limitMs = 90_000
const results = []

function screen(title, ...content) {
  const panel = el("section", "panel trial")
  const head = el("div", "row")
  head.append(el("h1", "", title), themeButton)
  panel.append(head, ...content)
  root.replaceChildren(panel)
  window.scrollTo(0, 0)
}

function intro() {
  screen("Найдите игру за 90 секунд",
    el("p", "", "Нажмите «Выбрать» на карточке или в сохранённых и подтвердите свой выбор. Можно завершить поиск без выбора."),
    el("p", "", "Проверяем два порядка показа. Случайный вариант, время, код игры и клик запуска останутся только на этой странице до обновления. Профиль игрока не используется."),
    button("Начать", "primary", start, "arrow"))
}

function start() {
  const group = crypto.getRandomValues(new Uint8Array(1))[0] < 128 ? "catalog" : "personal"
  const fixed = (games, _profile, seen) => games.filter(g => !seen.includes(g.id)).map(game => ({ game }))
  const dispose = mountApp(root, catalog, group === "personal" ? rankGames : fixed,
    { select, stop: () => finish(null) })
  const startTime = performance.now()
  const timer = setTimeout(() => finish(null), limitMs)
  let done = false
  function select(game) {
    const actions = el("div", "actions")
    const box = dialog("Вы хотите сыграть в эту игру?", el("h3", "", game.title), actions)
    actions.append(button("Да, выбираю", "primary", () => finish(game)),
      button("Вернуться", "subtle", () => box.close()))
  }
  function finish(game) {
    if (done) return
    done = true
    clearTimeout(timer)
    const elapsed = performance.now() - startTime
    if (elapsed >= limitMs) game = null
    document.querySelector("dialog[open]")?.close()
    dispose()
    const result = { group, elapsedMs: Math.round(Math.min(elapsed, limitMs)), gameId: game?.id ?? null, launch: false }
    results.push(result)
    const actions = el("div", "actions")
    if (game) {
      const link = el("a", "primary", "Играть")
      link.href = game.launchUrl
      link.target = "_blank"
      link.rel = "noopener noreferrer"
      link.onclick = () => { result.launch = true }
      link.onauxclick = e => { if (e.button === 1) result.launch = true }
      actions.append(link)
    }
    actions.append(button("Следующий участник", "subtle", intro), button("Результаты", "text", report))
    screen(game ? "Выбрана игра " + game.title : "Поиск завершён без выбора",
      el("p", "", "Прошло " + (result.elapsedMs / 1000).toFixed(1) + " с. Спасибо за участие!"), actions)
  }
}

function report() {
  const list = el("ul")
  for (const [key, name] of [["catalog", "Каталог"], ["personal", "Персональная выдача"]]) {
    const group = results.filter(r => r.group === key)
    if (!group.length) {
      list.append(el("li", "", name + " — пока нет участников."))
      continue
    }
    const times = group.filter(r => r.gameId).map(r => r.elapsedMs).sort((a,b) => a - b)
    const n = times.length
    const median = n ? ((times[Math.floor((n - 1) / 2)] + times[Math.floor(n / 2)]) / 2000).toFixed(1) + " с" : "нет данных"
    list.append(el("li", "", name + " — выбрали " + n + " из " + group.length +
      " (" + (100 * n / group.length).toFixed(1) + "%), без выбора " + (group.length - n) +
      ". Медиана среди выбравших — " + median + ". Перешли в игру " + group.filter(r => r.launch).length + "."))
  }
  const download = el("a", "subtle", "Скачать JSON")
  download.href = "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ limitMs, results }, null, 2))
  download.download = "choice-study.json"
  const actions = el("div", "actions")
  actions.append(button("Следующий участник", "primary", intro), download)
  screen("Результаты этой вкладки", list, el("p", "muted", "Один участник — одна попытка. После перезагрузки результаты удалятся."), actions)
}
intro()
