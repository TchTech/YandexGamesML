# Demo interface · 2026-12-12

The owner accepted the proposed improvements in this session and delegated execution choices to the coordinator, prioritizing the hackathon rubric and then usability and efficiency. The approved local scope in decision 0001 is unchanged. This is a review of a concrete presentation within that scope. No numeric architecture scorecard was used. No brand tokens are attributed to Yandex.

## Design review

Two independent read-only reviews covered the same flows, controls, breakpoints and rubric. The sources below were checked on 2026-12-12. Estimates assume finished artwork and are planning estimates, not measurements.

- Card review (3–5 h). A single 16:9 cover, text, controls and explanation alongside a short profile and saves keeps the result of feedback visible. Possible failure modes are an offscreen launch and a long list stealing focus. Check reflow at 320 and 360 CSS px and provide simple button alternatives to all gestures. [Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) and [Pointer gestures](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html).
- Full-bleed review (4–7 h). A full-screen cover with overlaid controls, separate profile and saves tabs gives the image more space. It crops landscape art on phones, needs backgrounds behind text for [contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and adds [tab keyboard semantics](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/). The reviewer preferred a visible saved count and adjacent list on desktop too.
- Decision — use the card and adjacent list. High confidence about the control and keyboard requirements, moderate confidence about usability until observed with players. Keep the existing ranking model. Approval basis is delegated implementation discretion in the current request, following decision 0001. No broader architecture change is authorized.

## Screens and checks

First visit: product mark and help, selectable genre buttons and skip, original mascot. On a narrow viewport shorten the illustration and keep the buttons in the normal flow. Repeat visit: directly restore the unanswered card. Desktop: cover / title / genres / description / choice controls on the left, interests and saved links on the right. Mobile: stack these regions, shortcut to saved games. End of catalog: keep saves and reset reachable. Reset requires confirmation.

Use system fonts, dark ink, neutral light lavender surface, violet primary and colored illustrations. The source of exact tokens is src/ui/style.css. Give focus a visible ring, use text and icons for state, target at least 44 px for interactive elements and honor reduced motion. Verify 320 and 360 px widths, keyboard and touch, long titles, missing artwork and blocked storage. Choice maps to the 25 usability points, restore and recovery to the 25 repeat-visit points, and the score trace to ranking.

## Dispatch and integration

Base d7bcdffe2840099f0b4a9cca351c655e96ccb9cb matched the fetched origin/main and git ls-remote. Orca and gh were unavailable. Separate Codex Git worktrees implement the runbook isolation. Each task reports its commit, changed paths, checks and limitations. No direct main pushes.

- Catalog (7 min target) owns data/catalog.json and src/ranking/. Verify public destinations and image paths, preserve order, features and weights.
- Browser session (7 min target) owns src/profile/, src/ui/session.ts, its tests and REPLAY.md. Verify v1 restore, no duplicate impression, genre change and error handling.
- QA (10 min target) owns evaluation/. Freeze new labels before scoring. Compare four variants, keep the original three, verify disjoint candidates and document replay.
- Integration coordinator owns remaining UI rendering, visuals in public/, root files, docs, shared contract and final checks in the demo worktree. Accept each task after tests, build, evaluator and browser replay. The automated replay does not substitute for the owner's final live rehearsal.
