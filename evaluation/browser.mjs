// Acceptance replay against the built app. No local browser profile is reused.
import assert from "node:assert/strict"
import { chromium } from "playwright-core"
import { preview, createServer } from "vite"
import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import catalog from "../data/catalog.json" with { type: "json" }

const online = process.argv.includes("--online")
const cases = [
  ["", ["moto-x3m", "moto-x3m-spooky-land", "madalin-stunt-cars-2", "2048", "mines"]],
  ["Головоломки", ["2048", "mines", "solo", "fireboy-and-watergirl-the-forest-temple", "fireboy-and-watergirl-5-elements"]],
  ["Гонки", ["moto-x3m", "moto-x3m-spooky-land", "madalin-stunt-cars-2", "drift-boss", "moto-x3m-pool-party"]],
]
const errors = []
const server = await preview({ preview: { host: "127.0.0.1", port: 0, open: false } })
const url = "http://127.0.0.1:" + server.httpServer.address().port
let browser

async function open(width = 1366, height = 768) {
  const page = await browser.newPage({ viewport: { width, height }, locale: "ru-RU", reducedMotion: "reduce" })
  page.on("pageerror", e => errors.push(e.message))
  page.setDefaultTimeout(6000)
  return page
}

async function replay(genre, expected) {
  const page = await open()
  const profile = () => page.evaluate(() => JSON.parse(localStorage.getItem("gamesml.profile.v1")))
  const current = () => page.locator("[data-game]").getAttribute("data-game")
  const checkReload = async () => {
    const snapshot = await profile()
    await page.reload()
    await page.locator(".card").waitFor()
    assert.deepEqual(await profile(), snapshot, "Reload changed the profile")
    if (snapshot.currentId) assert.equal(await current(), snapshot.currentId)
    else await page.locator(".finished").waitFor()
  }
  await page.goto(url)
  await page.locator(".welcome").waitFor()
  const start = await page.evaluate(() => performance.now())
  if (genre) await page.getByRole("button", { name: genre, exact: true }).click()
  await page.locator(genre ? ".chooser .primary" : ".chooser .subtle").click()
  await page.locator(".launch").waitFor()
  const elapsed = Math.round(await page.evaluate(() => performance.now()) - start)
  assert.equal((await profile()).events.length, 1)
  await checkReload()
  for (const [i, vote] of ["like", "dislike", "dislike", "like"].entries()) {
    assert.equal(await current(), "test-" + expected[i])
    await page.locator("." + vote).click()
    if (genre === "Головоломки" && i === 0) {
      await page.locator(".why").click()
      assert.match(await page.locator(".explanation").innerText(), /с 3-го места на первое/)
      assert.equal(await page.locator(".scores b").last().innerText(), "1,291")
      await page.keyboard.press("Escape")
    }
  }
  const firstFive = (await profile()).shownIds
  assert.deepEqual(firstFive, expected.map(name => "test-" + name))
  assert.equal(await page.locator(".saved-item").count(), 2)
  const target = catalog.find(g => g.id === firstFive[0])
  const link = page.locator(".saved-item a").last()
  assert.equal(await link.getAttribute("href"), target.launchUrl)
  if (!online) {
    // Offline mode verifies the outbound navigation and log, not the destination.
    await page.context().route(target.launchUrl, route => route.fulfill({ contentType: "text/html", body: "<title>offline check</title>" }))
  }
  await link.focus()
  await page.keyboard.press("ArrowRight")
  assert.deepEqual((await profile()).shownIds, firstFive, "Arrow key rated a game from the saved list")
  const [popup] = await Promise.all([page.waitForEvent("popup", { timeout: 25000 }), link.click()])
  await popup.waitForURL(/^https:\/\//, { waitUntil: "domcontentloaded", timeout: 25000 })
  assert.equal(new URL(popup.url()).pathname, new URL(target.launchUrl).pathname)
  assert.equal(new URL(popup.url()).origin, new URL(target.launchUrl).origin)
  const title = await popup.title()
  if (online) assert.match(title, target.title === "2048" ? /2048/i : /moto x3m/i)
  await popup.close()
  await page.bringToFront()
  const logged = (await profile()).events.at(-1)
  assert.equal(logged.type, "launch")
  assert.equal(logged.gameId, firstFive[0])
  await checkReload()
  assert.equal(await page.locator(".saved-item").count(), 2)
  await page.locator(".change").click()
  await page.getByRole("button", { name: "Логика", exact: true }).click()
  await page.locator("dialog .primary").click()
  assert.deepEqual((await profile()).preferredGenres, [...(genre ? [genre] : []), "Логика"])
  assert.equal((await profile()).shownIds.length, 6)
  assert.deepEqual((await profile()).feedback.map(f => f.value), [1, -1, -1, 1])
  await checkReload()
  for (let i = 5; i < catalog.length; i++) await page.keyboard.press("ArrowLeft")
  await checkReload()
  const { events, shownIds } = await profile()
  assert.deepEqual(shownIds.slice().sort(), catalog.map(g => g.id).sort())
  assert.deepEqual(events.filter(e => e.type === "impression").map(e => e.gameId), shownIds)
  assert.equal(events.filter(e => e.type === "feedback").length, catalog.length - 1)
  assert.equal(events.filter(e => e.type === "launch").length, 1)
  assert.ok(events.every(e => shownIds.includes(e.gameId) && new Date(e.timestamp).toISOString() === e.timestamp))
  await page.locator(".reset-link").click()
  await page.locator("dialog .subtle").click()
  assert.deepEqual((await profile()).events, events)
  await page.locator(".reset-link").click()
  await page.locator("dialog .danger").click()
  assert.equal(await profile(), null)
  await page.locator(".chooser .subtle").click()
  assert.equal(await current(), catalog[0].id)
  assert.equal((await profile()).events.length, 1)
  console.log(genre || "Пропуск", elapsed + " мс", firstFive.join(" "), title, "OK")
  await page.close()
}

async function sharedProfile() {
  const context = await browser.newContext({ locale: "ru-RU", reducedMotion: "reduce" })
  context.setDefaultTimeout(6000)
  context.on("weberror", e => errors.push(e.error().message))
  const page = await context.newPage()
  await page.goto(url)
  await page.locator(".chooser .subtle").press("Enter")
  const other = await context.newPage()
  await other.goto(url)
  await other.locator(".why").click()
  await other.getByRole("dialog").waitFor()

  // Held Enter reaches the newly focused vote button on the next card.
  await page.locator(".like").focus()
  for (let i = 0; i < 3; i++) await page.keyboard.down("Enter")
  await page.keyboard.up("Enter")
  await other.getByRole("dialog").waitFor({ state: "hidden" })
  await other.locator(".saved-item").waitFor()
  const profile = await page.evaluate(() => JSON.parse(localStorage.getItem("gamesml.profile.v1")))
  assert.deepEqual(profile.feedback.map(f => f.gameId), [catalog[0].id])
  assert.equal(profile.shownIds.length, 2)
  assert.equal(await other.locator("[data-game]").getAttribute("data-game"), profile.currentId)

  await page.locator(".change").click()
  await other.locator(".reset-link").click()
  await other.locator("dialog .danger").click()
  await page.locator(".welcome").waitFor()
  assert.equal(await page.getByRole("dialog").count(), 0)
  assert.equal(await page.evaluate(() => localStorage.getItem("gamesml.profile.v1")), null)
  await context.close()
  console.log("Held Enter, shared progress and reset across tabs OK")
}

async function quotaFailure() {
  const page = await open()
  await page.goto(url)
  await page.locator(".chooser .subtle").click()
  await page.evaluate(() => {
    localStorage.setItem("other", "keep")
    Storage.prototype.setItem = () => { throw new DOMException("Full", "QuotaExceededError") }
  })
  await page.keyboard.press("ArrowRight")
  await page.locator(".storage-warning").waitFor()
  assert.equal(await page.locator(".saved-item strong").innerText(), catalog[0].title)
  await page.keyboard.press("ArrowLeft")
  assert.equal(await page.locator(".progress").innerText(), "3 из " + catalog.length)

  // Reset must still remove the last persisted snapshot after writes fail.
  await page.locator(".reset-link").click()
  await page.locator("dialog .danger").click()
  await page.reload()
  await page.locator(".welcome").waitFor()
  assert.equal(await page.evaluate(() => localStorage.getItem("gamesml.profile.v1")), null)
  assert.equal(await page.evaluate(() => localStorage.getItem("other")), "keep")
  await page.close()
  console.log("Quota failure, in-memory feedback and reset after reload OK")
}

async function themes() {
  const page = await open()
  const scheme = () => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)
  const profile = () => page.evaluate(() => localStorage.getItem("gamesml.profile.v1"))
  const toggle = page.locator("header .theme")
  await page.emulateMedia({ colorScheme: "dark" })
  await page.goto(url)
  assert.equal(await scheme(), "dark")
  await page.emulateMedia({ colorScheme: "light" })
  await page.getByRole("button", { name: "Включить тёмную тему" }).click()
  assert.equal(await scheme(), "dark")
  assert.equal(await profile(), null)
  await page.locator(".chooser .subtle").click()
  await page.locator(".like").click()
  const before = await profile()
  await page.reload()
  assert.equal(await scheme(), "dark")
  await toggle.focus()
  await page.keyboard.press("Enter")
  assert.equal(await scheme(), "light")
  assert.equal(await profile(), before)
  await page.emulateMedia({ colorScheme: "dark" })
  await page.locator(".reset-link").click()
  await page.locator("dialog .danger").click()
  await page.reload()
  assert.equal(await scheme(), "light")
  assert.equal(await profile(), null)
  await page.close()

  const blocked = await open()
  await blocked.emulateMedia({ colorScheme: "light" })
  await blocked.addInitScript(() => Object.defineProperty(window, "localStorage", {
    get() { throw new DOMException("Blocked", "SecurityError") }
  }))
  await blocked.goto(url)
  await blocked.locator(".theme").click()
  await blocked.locator(".chooser .subtle").click()
  assert.equal(await blocked.evaluate(() => document.documentElement.style.colorScheme), "dark")
  await blocked.locator(".storage-warning").waitFor()
  await blocked.close()
  console.log("System and manual themes, reload, keyboard, reset and blocked storage OK")
}

async function smallScreen(width) {
  const page = await open(width, 740)
  await page.goto(url)
  async function checkLayout() {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.deepEqual(await page.locator("button:visible, a:visible").evaluateAll(nodes =>
      nodes.filter(node => node.offsetHeight < 44 || node.offsetWidth < 44).map(node => node.textContent)), [])
  }
  await checkLayout()
  await page.locator(".theme").click()
  await checkLayout()
  await page.locator(".chooser .subtle").click()
  await checkLayout()
  const initial = await page.locator("h1").innerText()
  const box = await page.locator(".cover").boundingBox()
  const x = box.x + 45, y = box.y + 55
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 10, y + 80)
  await page.mouse.up()
  assert.equal(await page.locator("h1").innerText(), initial)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 135, y + 10)
  await page.mouse.up()
  assert.equal(await page.locator(".saved-item strong").innerText(), initial)
  await page.locator(".change").click()
  await checkLayout()
  await page.keyboard.press("Escape")
  await page.locator(".why").click()
  await checkLayout()
  await page.close()
}

// The moderated study is served only by Vite dev. Simulate both assignments,
// cancellation, expiry and export without creating any participant records.
async function study() {
  const dev = await createServer({ server: { host: "127.0.0.1", port: 0, hmr: false, watch: null } })
  try {
    await dev.listen()
    const page = await open(360, 740)
    await page.clock.install()
    await page.goto("http://127.0.0.1:" + dev.httpServer.address().port + "/evaluation/study.html")
    await page.evaluate(() => {
      localStorage.setItem("gamesml.profile.v1", "untouched")
      let first = true
      crypto.getRandomValues = values => {
        values[0] = first ? 0 : 255
        first = false
        return values
      }
    })
    const click = name => page.getByRole("button", { name, exact: true }).click()
    for (const name of ["Moto X3M", "2048"]) {
      await click("Начать")
      await click("Головоломки")
      await click("Подобрать игры")
      assert.equal(await page.locator("h1").innerText(), name)
      await click("Нравится")
      await click("Выбрать " + name)
      await click("Вернуться")
      await click("Выбрать " + name)
      await click("Да, выбираю")
      await click("Следующий участник")
    }
    await click("Начать")
    await click("Завершить без выбора")
    await click("Следующий участник")
    await click("Начать")
    await click("Пропустить")
    await page.locator(".launch").click()
    await page.clock.fastForward(92000)
    await click("Результаты")
    const [download] = await Promise.all([page.waitForEvent("download"), page.locator("[download]").click()])
    const { results } = JSON.parse(await readFile(await download.path(), "utf8"))
    assert.deepEqual(results.map(r => [r.group, r.gameId, r.launch]), [
      ["catalog", "test-moto-x3m", false], ["personal", "test-2048", false],
      ["personal", null, false], ["personal", null, false],
    ])
    assert.equal(results[3].elapsedMs, 90000)
    assert.equal(await page.evaluate(() => localStorage.getItem("gamesml.profile.v1")), "untouched")
    await page.close()
    console.log("Study arms, timeout, cancellation, export and isolation OK")
  } finally {
    await dev.close()
  }
}

try {
  const executablePath = process.env.CHROME_PATH || (process.platform === "linux" &&
    ["/opt/google/chrome/chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(existsSync))
  browser = await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" })
  console.log(executablePath || "Chrome", browser.version(), online ? "Real destinations" : "Offline navigation stubs")
  for (const args of cases) await replay(...args)
  await sharedProfile()
  await quotaFailure()
  await themes()
  for (const width of [320, 360, 390, 768]) await smallScreen(width)
  const page = await open()
  await page.goto(url)
  const covers = await page.evaluate(async urls => Promise.all(urls.map(async src => {
    const img = new Image()
    img.src = src
    await img.decode()
    return img.naturalWidth > 0
  })), catalog.map(g => g.imageUrl))
  assert.ok(covers.every(Boolean))
  await study()
  assert.deepEqual(errors, [])
  console.log("Mobile layout, gestures and " + covers.length + " covers OK")
} finally {
  await browser?.close()
  await server.close()
}
