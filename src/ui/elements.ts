const icons = {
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
  layers: '<path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
  spark: '<path d="M10 4c1.5 6 2 7 8 8.5-6 1.5-6.5 2.5-8 8.5-1.5-6-2-7-8-8.5C8 11 8.5 10 10 4Z"/><path d="M19 2v6m-3-3h6"/>',
  bars: '<path d="M5 19v-5m7 5V5m7 14v-9" stroke-width="3.5"/>',
  sliders: '<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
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
    "aria-hidden": "true", class: "icon " + name }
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
