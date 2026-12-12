# MVP requirements

## User stories and acceptance

| ID | User story | Acceptance |
|---|---|---|
| US1 New player | I can skip setup and see a useful game card. | Skip, puzzle, and racing profiles each show title, description, genres, launch, and one impression. |
| US2 Player | My feedback changes what I see. | Positive and negative input changes a deterministic unseen ranking; saved games reflect positive feedback once. |
| US3 Returning player | I can resume after reload or a game launch. | The unanswered game returns without a duplicate impression. Launch opens a new tab and records its game ID. |
| US4 Player | I can change genres or reset. | Changed genres apply to the next unseen game while history remains. Confirmed reset clears profile and event log. |
| US5 Jury | I can inspect why a game appeared and reproduce evaluation. | UI explanation matches score components; CLI prints profile-level Precision@5, mean, time, and trace. |

## Functional requirements

FR01 Optional onboarding and guest profile. FR02 one game card at a time. FR03
signed feedback. FR04 deterministic personalized ranking. FR05 exclude seen
games until exhaustion. FR06 saved list from positive feedback. FR07 external
launch and event. FR08 restore unanswered card. FR09 edit genres. FR10 full
profile reset. FR11 explicit exhaustion. FR12 explain ranking inputs. FR13
local event log. FR14 reproducible baseline comparison.

## Non-functional requirements

NFR01 Local demo runs without paid APIs. NFR02 deterministic for equal inputs.
NFR03 profile survives reload when browser storage is available. NFR04 core
flow works with keyboard and buttons, with swipe as an additional input.
NFR05 Russian UI, responsive layout, and reduced-motion support. NFR06
evaluation labels remain inside the evaluator. NFR07 publish measured
environment and actual results. Numeric performance targets are pending
measurement and owner review.

## C4 boundary

```mermaid
flowchart LR
 Player --> Web[Browser app]
 Web <--> Local[(localStorage)]
 Catalog[JSON catalog] --> Web
 Web --> Game[External game]
 Jury --> CLI[Node evaluation CLI]
 Catalog --> CLI
 Labels[Held-out labels] --> CLI
 CLI --> Jury
```

The browser and CLI use the same pure ranker. The MVP has no backend or
telemetry from external games. A future embedded product may add adapters
behind the catalog and event boundaries after a new decision.
