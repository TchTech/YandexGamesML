import { button, icon } from "./elements.ts"

const key = "gamesml.theme.v1"
const system = window.matchMedia("(prefers-color-scheme: dark)")

function readTheme() {
  try {
    const value = localStorage.getItem(key)
    if (value === "light" || value === "dark") return value
  } catch {
    // Browser settings may block storage. The switch still works in this tab.
  }
}

let choice = readTheme()
export const themeButton = button("", "icon-button theme", () => {
  choice = isDark() ? "light" : "dark"
  applyTheme()
  try { localStorage.setItem(key, choice) } catch { /* Keep the in-memory choice. */ }
})

function isDark() {
  return choice ? choice === "dark" : system.matches
}

function applyTheme() {
  const dark = isDark()
  document.documentElement.style.colorScheme = dark ? "dark" : "light"
  themeButton.title = dark ? "Включить светлую тему" : "Включить тёмную тему"
  themeButton.setAttribute("aria-label", themeButton.title)
  themeButton.replaceChildren(icon(dark ? "sun" : "moon"))
}

system.addEventListener("change", applyTheme)
applyTheme()
