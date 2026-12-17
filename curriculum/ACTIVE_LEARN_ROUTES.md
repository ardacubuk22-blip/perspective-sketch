# Active Learn route map · 2026-12-18

This map describes the existing implemented course and original entry points. It does not approve the draft curriculum registry or change its stable IDs. It separates active lessons from planned chapters 4–9.

- Home → Learn → next available lesson → drawing on screen or paper exercise.
- Chapter 1 (5 lessons) opens immediately; Chapter 2 (7) opens after Chapter 1; Chapter 3 (6) opens after Chapter 2. Existing Pro gates for house and café are retained, including trial behavior.
- Each unlocked lesson has its own screen and paper route. PDF links download existing files; printable lessons use the existing paper view.
- Original adult on-screen/paper guided courses remain accessible at `/?legacy-home=1`; the original practice levels stay at `/play/`. Original kids entry stays intact. No storage keys, content, points, or legacy URLs are removed or automatically migrated. Legacy completion does not automatically award new chapter credit.
- Routes are repository-relative; these are implementation links, not a declaration that the draft curriculum is complete. The old identifiers below are from `registry-v1.json`, not new aliases/redirects.

| Lesson ID | Display | Screen | Paper | Access | Previous entry reference |
|---|---|---|---|---|---|
| `op.horizon` | 1.1 The Horizon | `preview/horizon/` | `preview/horizon/Lesson-1-1.pdf` | Free | `first-stroke/`, `play/ (level 1)`, `app:road steps 1-2` |
| `op.road` | 1.2 The Road | `preview/horizon/chapter.html#road` | `preview/horizon/Lesson-1-2.pdf` | Free | `app:road steps 1-4`, `kids:kroad` |
| `op.volume` | 1.3 The First Volume | `preview/horizon/chapter.html#volume` | `preview/horizon/Lesson-1-3.pdf` | Free | `app:box1`, `kids:kgift` |
| `op.windows-doors` | 1.4 Windows & Doors | `preview/horizon/chapter.html#windows-doors` | `preview/horizon/Lesson-1-4.pdf` | Free | `app:room steps 5-8`, `play/level-6/` |
| `op.first-house` | 1.5 My First House | `preview/horizon/chapter.html#first-house` | `preview/horizon/Lesson-1-5.pdf` | Free | `kids:khouse`, `app:house steps 2-5 (adapted to one-point)` |
| `op.depth-steps` | 2.1 Equal steps into depth | `play/level-4/?from=street` | `worksheets/play-level-4.pdf` | Free | `app:road steps 5-8`, `play/level-4/` |
| `op.room` | 2.2 Your first room | `play/level-5/?from=street` | `worksheets/play-level-5.pdf` | Free | `app:room`, `play/level-5/` |
| `op.street` | 2.3 City street | `preview/horizon/spaces.html?lesson=street` | `preview/horizon/spaces.html?lesson=street&paper=1` | Free | `app:street` |
| `sl.stairs` | 2.4 Stairs in one-point | `play/level-11/?from=street` | `worksheets/play-level-11.pdf` | Free | `app:stairs`, `play/level-11/` |
| `op.bedroom` | 2.5 Cozy bedroom | `preview/horizon/spaces.html?lesson=bedroom` | `preview/horizon/spaces.html?lesson=bedroom&paper=1` | Free | `app:bedroom` |
| `op.bookshelf` | 2.6 Bookshelf with books | `preview/horizon/spaces.html?lesson=bookshelf` | `preview/horizon/spaces.html?lesson=bookshelf&paper=1` | Free | `app:bookshelf` |
| `op.window-rhythm` | 2.7 Window rhythm | `play/level-13/?from=street` | `worksheets/play-level-13.pdf` | Free | `play/level-13/` |
| `tp.box` | 3.1 Box in two-point | `preview/horizon/spaces.html?lesson=box` | `preview/horizon/spaces.html?lesson=box&paper=1` | Free | `app:box2`, `kids:kblock` |
| `tp.atelier` | 3.2 The Corner Atelier | `play/level-2/?from=street` | `preview/horizon/spaces.html?lesson=atelier&paper=1` | Free | `play/level-2/` |
| `tp.kiosk` | 3.3 The Corner Kiosk | `play/level-14/?from=street` | `worksheets/play-level-14.pdf` | Free | `play/level-14/` |
| `tp.house` | 3.4 A simple house | `preview/horizon/spaces.html?lesson=house` | `preview/horizon/spaces.html?lesson=house&paper=1` | Pro | `app:house` |
| `tp.gables` | 3.5 Gable Lane | `play/level-8/?from=street` | `worksheets/play-level-8.pdf` | Free | `play/level-8/` |
| `tp.cafe` | 3.6 Corner café | `preview/horizon/spaces.html?lesson=cafe` | `preview/horizon/spaces.html?lesson=cafe&paper=1` | Pro | `app:cafe` |

## Remaining
Chapters 4–9 are planned, not presented as playable. Review the full original curriculum for missing exercises and complete a separately tested progress mapping before deprecating or redirecting any original route. Verify paper layout on real printers and interaction on physical mobile/tablet devices.
