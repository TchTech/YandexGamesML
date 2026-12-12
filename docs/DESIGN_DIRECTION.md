# Visual direction proposal

**Status: Yandex Games-inspired visual direction approved 2026-12-12.**
Specific tokens, layouts, and animation remain subject to design review.

## Reference research

Reviewed the public [Yandex Games catalog](https://yandex.com/games/) and
[Yandex Games developer documentation](https://yandex.com/dev/games/doc/en/)
on 2026-12-12. The public catalog presents a multilingual game-discovery
experience with image-led game cards, titles, ratings/labels, and grouped
recommendations. The developer documentation describes browser games that
play without downloads.

These are product observations, not a published Yandex Games design system.
Do not describe the proposed tokens below as official Yandex brand colors,
fonts, or components. Use the references to inform discovery patterns; do not
copy logos, artwork, or proprietary assets.

## Proposed experience

- Put one large, playable-looking game card at the center of the decision flow.
  Keep the title, concise description, genre chips, and launch action easy to
  scan; use a 16:9 image when catalog artwork exists.
- Keep one clear primary action, visible positive/negative feedback, a compact
  saved-games area, and a persistent but quiet genre/reset control.
- Use a playful, colorful accent over a calm neutral surface. Let the game art
  supply most of the color; avoid a rainbow of competing controls.
- Start mobile-first at 360 CSS px, then expand the card and saved list for
  desktop. Avoid horizontal overflow.

## Provisional token draft

These values are a starting point for the owner/design review, not a claim about
Yandex's official palette.

| Token | Draft value | Purpose |
| --- | --- | --- |
| `--ink` | `#171821` | Main text |
| `--surface` | `#FFFFFF` | Card and dialog surface |
| `--canvas` | `#F5F5F8` | Page background |
| `--accent` | `#6558E8` | Main action and selected state |
| `--accent-strong` | `#4E42C5` | Hover/focus contrast |
| `--highlight` | `#FFE36E` | Small playful emphasis, not long text |
| `--success` | `#167D4A` | Positive state |
| `--danger` | `#B42332` | Negative/destructive state |
| `--radius-card` | `24px` | Main game card |
| `--radius-control` | `14px` | Buttons and chips |
| `--space-unit` | `4px` | Spacing scale base |

Before approval, validate contrast for text and control states against WCAG AA;
adjust values rather than using color alone to communicate meaning.

## Typography

Use a system-first stack for offline reliability:
`system-ui, "Segoe UI", Arial, sans-serif`. Keep Russian text readable at 16px
body size, use a small number of weights, and avoid condensed display faces.
Only adopt a Yandex-provided font after confirming its license, loading method,
and offline packaging; no runtime font CDN is proposed.

## Motion and interaction

- Use short 160–220ms transitions for feedback, selection, and card changes.
- Keep card motion subtle (small vertical shift/fade); never delay the next
  recommendation for a decorative animation.
- Respect `prefers-reduced-motion` by removing movement and nonessential fades.
- Make focus, pressed, selected, loading, empty, exhaustion, and reset states
  explicit; support keyboard navigation and 44px minimum touch targets.
- Do not make swipe the only way to rate a game.

## UI/UX handoff

Before frontend implementation, the UI/UX designer should provide:

1. A clean first-visit flow and a repeat-visit flow, including exhaustion/reset.
2. Mobile and desktop wireframes for the card, onboarding, saved list, and
   empty/exhausted states.
3. Approved token values, type scale, spacing, and motion/reduced-motion rules.
4. Keyboard, contrast, screen-reader, and responsive acceptance checks.
5. A short mapping from each screen/interaction to the applicable rubric item.

## Sources

- [Yandex Games public catalog](https://yandex.com/games/)
- [Yandex Games developer documentation](https://yandex.com/dev/games/doc/en/)
