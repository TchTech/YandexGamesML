const icons = {
  race: '<path d="M3 15v4m18-4v4M3 17h18v-5l-3-2-2-4H8l-2 4-3 2ZM6 10h12m-12 4h2m8 0h2"/>',
  puzzle: '<path d="M4 4h6a2 2 0 1 1 4 0h6v6a2 2 0 1 0 0 4v6h-6a2 2 0 1 0-4 0H4v-6a2 2 0 1 0 0-4Z"/>',
  sport: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6a9 9 0 0 1 0 12.8m12.8-12.8a9 9 0 0 0 0 12.8"/>',
  arcade: '<path d="M7 7h10a4 4 0 0 1 4 3l1 5a3 3 0 0 1-5 3l-2-2H9l-2 2a3 3 0 0 1-5-3l1-5a4 4 0 0 1 4-3Zm0 3v4m-2-2h4m7 0h.01m3 1h.01"/>',
  strategy: '<path d="M6 21h12M8 18h8l-1-6H9Zm0-9a4 4 0 1 1 8 0Zm4-6V2m-2 2h4"/>',
  logic: '<path d="M9 18h6m-5 3h4M9 15a5 5 0 1 1 6 0v3H9Z"/>',
  platform: '<path d="M3 20h6v-5h6v-5h6M4 10l5-5m-5 0h5v5"/>',
  defense: '<path d="M12 3 4 6v5c0 5 3 8 8 10 5-2 8-5 8-10V6Zm-3 9 2 2 4-4"/>',
  simulation: '<path d="M3 17a9 9 0 1 1 18 0ZM12 14l4-4M6 14h.01M12 8h.01m6 6h.01"/>',
  board: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 8h.01m4 4h.01m4 4h.01M8 16h.01m8-8h.01" stroke-width="3"/>',
  person: '<circle cx="12" cy="8" r="3" fill="currentColor" stroke="none"/><path d="M5 20v-1a7 7 0 0 1 14 0v1Z" fill="currentColor" stroke="none"/>',
  moon: '<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9a2.8 2.8 0 1 1 4.1 2.5c-1.1.6-1.4 1-1.4 2M12 17h.01"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  cross: '<path d="m6 6 12 12M6 18 18 6"/>',
  tick: '<path d="m4 12 5 5L20 6"/>',
  heart: '<path d="M20.5 5.7a5.4 5.4 0 0 0-7.7 0l-.8.8-.8-.8a5.4 5.4 0 0 0-7.7 7.6l8.5 8 8.5-8a5.4 5.4 0 0 0 0-7.6Z"/>',
  play: '<path fill="currentColor" d="M7 4.5c0-1 .9-1.4 1.7-.9l11.1 7.5c.7.5.7 1.3 0 1.8L8.7 20.4c-.8.5-1.7.1-1.7-.9Z"/>',
  out: '<path d="M6 18 18 6M7 6h11v11"/>',
  reset: '<path d="M3 11a9 9 0 1 1 2.2 7M3 5v6h6"/>',
  spark: '<path d="M10 4c1.5 6 2 7 8 8.5-6 1.5-6.5 2.5-8 8.5-1.5-6-2-7-8-8.5C8 11 8.5 10 10 4Z"/><path d="M19 2v6m-3-3h6"/>',
  bars: '<path d="M5 19v-5m7 5V5m7 14v-9" stroke-width="3.5"/>',
} as const
export type Icon = keyof typeof icons

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = "") {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (text) node.textContent = text
  return node
}

export function icon(name: Icon) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
  const attrs = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
    "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-width": "2",
    "aria-hidden": "true", class: "icon icon--" + name }
  for (const [k,v] of Object.entries(attrs)) svg.setAttribute(k, v)
  svg.innerHTML = icons[name] // static paths only
  return svg
}

export function button(text: string, cls: string, act: () => void, glyph?: Icon) {
  const b = el("button", cls)
  b.type = "button"
  if (glyph) b.append(icon(glyph))
  if (text) b.append(el("span", "", text))
  b.onclick = act
  return b
}

export function picture(src: string, cls: string) {
  const img = el("img", cls)
  img.alt = ""
  img.onerror = () => img.remove()
  img.src = src
  return img
}

export function dialog(title: string, ...content: HTMLElement[]) {
  const box = el("dialog")
  box.setAttribute("aria-labelledby", "dialog-title")
  const head = el("div", "row")
  const heading = el("h2", "", title)
  heading.id = "dialog-title"
  const close = button("", "icon-button", () => box.close(), "cross")
  close.setAttribute("aria-label", "Закрыть")
  head.append(heading, close)
  box.append(head, ...content)
  box.onclick = e => {
    const rect = box.getBoundingClientRect()
    if (e.target === box && (e.clientX < rect.left || e.clientX > rect.right
      || e.clientY < rect.top || e.clientY > rect.bottom)) box.close()
  }
  box.onclose = () => box.remove()
  document.body.append(box)
  box.showModal()
  return box
}

export function swipe(area: HTMLElement, vote: (value: 1 | -1) => void) {
  let start: { x: number; y: number; id: number } | undefined
  area.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) { start = undefined; return }
    start = { x: e.clientX, y: e.clientY, id: e.pointerId }
    area.setPointerCapture(e.pointerId)
  }
  area.onpointercancel = () => { start = undefined }
  area.onpointerup = e => {
    if (start?.id !== e.pointerId) return
    const dx = e.clientX - start.x, dy = e.clientY - start.y
    start = undefined
    if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.6) vote(dx > 0 ? 1 : -1)
  }
}
