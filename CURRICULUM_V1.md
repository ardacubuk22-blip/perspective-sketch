# Perspective Sketch — Curriculum v1 (for Arda's approval)

Status: **draft for approval** · 2026-12-16 · docs only, nothing on the site changed.
Companion file: `curriculum/registry-v1.json` (the same list in machine-readable form, for the app, PDFs and book).

Rules kept: nothing deleted · no architecture change on `main` before Arda approves · unrelated feature work paused · VQS, data safety and mobile first.

---

## 1. What the content review found (real steps, not titles)

I read the step text of every lesson: 21 main-app lessons, 6 kids lessons, First Stroke, and play levels 1–20.

| Finding | What it means for v1 |
|---|---|
| **The road lesson is two lessons.** Steps 1–4 teach horizon, VP and the road. Steps 5–8 teach measuring equal depth with diagonals (pole → middle line → diagonal). Play level 4 *Telegraph Road* teaches the same measuring again. | Steps 1–4 become 1.2 *The Road*. Steps 5–8 merge with level 4 into a later lesson, 2.1 *Equal steps into depth*. |
| **Box in one-point (`box1`) belongs in Unit 1.** Draft v0 put it in two-point by mistake. | It becomes 1.3 *The First Volume*. |
| **Windows already exist inside the room lesson** (steps 5–8: near edge → top and bottom guides to the VP → far edge). Play level 6 *Lantern Street* adds "find the true middle with an X". | Those steps plus the X method become 1.4 *Windows & Doors*. |
| **There is no one-point house yet.** `house` is two-point (Pro). `khouse` (kids) is the closest. Play level 8 *Gable Lane* covers sloping roofs in one-point. | 1.5 *My First House* is the one new lesson: front gable found with the X, ridge line to the VP. Part of it comes from `house` steps 2–5. |
| **No lesson teaches the horizon by itself.** Play level 1 (drag the horizon, tap the VP) and road steps 1–2 come closest. | 1.1 *The Horizon* is built from level 1, road steps 1–2 and the voice files `a-road-0/1`. |
| **Three overlapping beginner starts** (First Stroke, play level 1, road). | First Stroke becomes the 30-second *warm-up* before 1.1. It is not a separate lesson. |
| **Several lessons have no PDF:** face, tree, dog, cat, bedroom and fishcity. Play levels 1–3 have none either. | Listed in the registry as missing assets. |
| **Lesson length varies a lot.** Some lessons have 6 steps, others 16 (dog). | v1 target: **5–9 steps and 5–10 minutes** per lesson. Longer ones are split. |

---

## 2. Stable IDs and old addresses

- **ID:** `<path>.<slug>`, e.g. `op.horizon`. It never changes, even when the order changes, and is what progress, PDFs, the book and City rewards store.
- **Display number:** `1.1`, `1.2` … It is only a label and may move.
- **Paths:**
  - `op`: one-point
  - `tp`: two-point
  - `3p`: three-point
  - `cv`: curves
  - `lt`: light
  - `sc`: scale
  - `sl`: slopes
  - `cl`: curvilinear (4/5-point)
  - `ob`: objects
  - `sf`: Surface 3D
  - `kd`: kids twin
- **Target for migration (pending tests).** The main-app `lesson id` and `play/level-N/` both redirect to the new lesson and keep progress already earned (retain old records, verify covered steps per new ID and grant each reward only once).

The full old → new table is in `curriculum/registry-v1.json`. A summary:

| Old | New ID |
|---|---|
| `first-stroke/` | `op.warmup` (part of 1.1) |
| `play/` (level 1) + road steps 1–2 | `op.horizon` 1.1 |
| app `road` steps 1–4 | `op.road` 1.2 |
| app `road` steps 5–8 + `play/level-4/` | `op.depth-steps` 2.1 |
| app `box1`, kids `kgift` | `op.volume` 1.3 (`kd.volume`) |
| app `room` steps 5–8 + `play/level-6/` | `op.windows-doors` 1.4 |
| kids `khouse` + app `house` steps 2–5 (adapted) | `op.first-house` 1.5 (`kd.first-house`) |
| app `room`, `play/level-5/` | `op.room` 2.2 |
| app `street` | `op.street` 2.3 |
| app `stairs`, `play/level-11/` | `sl.stairs` 2.4 |
| app `bedroom`, `bookshelf` | `op.bedroom` 2.5, `op.bookshelf` 2.6 |
| `play/level-13/` | `op.window-rhythm` 2.7 |
| app `box2`, `house`, `cafe`; `play/level-2/`, `level-14/`, `level-8/` | Unit 3 (`tp.*`) |
| app `tower`, `birdseye`, `glass`; `play/level-3/` | Unit 4 (`3p.*`) |
| `play/level-7, 16, 17, 18` | Unit 5 (`cv.*`) |
| `play/level-9, 10, 12` | Unit 6 (`lt.*`) |
| `play/level-15/` | Unit 7 (`sc.people`) |
| `play/level-19/` | Unit 4 (`sl.hill-street`) |
| library `robot`, `cat`, `dog`, `train`, `rocket`, `treehouse`, `face`, `tree` | Path O (`ob.*`) |
| library `fishcity` | Unit 9 (`cl.fisheye-city`) |
| `play/level-20/` | Capstone `op.your-street` |

---

## 3. Unit 1 — One-point perspective (the first milestone)

**Goal of the unit:** the student can draw a small house standing on a street that runs to one vanishing point, and that house appears in their City.

Every lesson has the same seven parts. The **quality bar** (from the master plan) is: all seven exist, work on a phone, and Arda has tested them.

| Part | What it is |
|---|---|
| Watch | Short animation (≤ 60 s) of the idea, English captions |
| Voice | English narration per step (adult and kids voices) |
| Practise | Step-by-step in-app drawing, pencil-and-ruler player, check per step |
| Exercise | One "on your own" task without guides, photo upload optional |
| PDF | A4 worksheet: guided page + free page |
| Book | Matching spread in Book 1 (same picture, same words) |
| City | A visible piece added to the student's street |

**Teaching supplement for 1.1–1.5** · [Field studies, sources and print checks](curriculum/field-studies.md). Pair each guided drawing with a real object, a prediction and an independent sketch. These optional studies do not change lesson IDs or rewards.

### 1.1 The Horizon — `op.horizon` · 5 min · free
- **Idea:** the horizon is your eye height. The parallel edges of a straight, level road appear to meet at one point on it, the vanishing point (VP).
- **Steps:**
  1. Warm-up: trace two road edges (First Stroke).
  2. Find your eye level: drag the horizon (play level 1).
  3. Tap where the road edges meet: the VP.
  4. Raise a level camera and observe the fixed horizon, then tilt to move the horizon in the frame (new).
  5. Draw a light horizon and one VP on paper.
- **Exercise:** on 3 photos, draw the horizon, then the VP.
- **Animation:** the camera changes height while the horizon remains centered in a level, symmetric frame (new).
- **Voice:** reuse `a-road-0`, `a-road-1`; 3 new clips.
- **PDF:** new `horizon.pdf` (three frames: low, middle, high eye level).
- **Book:** Book 1, spread 1 (the cream A4 page with the teal horizon and orange VP that ChatGPT is making fits here).
- **City reward:** your plot appears, with the sky and the ground split at the horizon.

### 1.2 The Road — `op.road` · 6 min · free
- **Idea:** parallel lines that go away from you run to the VP.
- **Steps:**
  1. Horizon.
  2. VP.
  3. Two road edges to the VP.
  4. Centre-line dashes that get shorter.
  5. Pavement lines to the same VP.
  6. One lamp post: top and bottom guides to the VP (no measuring yet).
- **Exercise:** draw a railway track. The sleepers stay horizontal; the rails go to the VP.
- **Animation:** the road builds itself as a car drives toward the VP.
- **Voice:** reuse `a-road-0..3`; 2 new.
- **PDF:** reuse `road.pdf` page 1; replace page 2 (the measuring part moves to 2.1).
- **Book:** spread 2.
- **City reward:** the road and pavement in front of your plot.

### 1.3 The First Volume — `op.volume` · 6 min · free
- **Idea:** a flat square becomes a box when its corners run to the VP. You choose the depth.
- **Steps:** same as `box1`:
  1. Horizon and VP.
  2. Front square.
  3. Corners to the VP.
  4. Choose the depth.
  5. Ink visible edges.
  6. Shade.

  Plus one new step: draw the same box above, on and below the horizon.
- **Exercise:** three boxes, one above, one on and one below the horizon, on one page.
- **Animation:** a square pushed back in space and leaving its edges behind.
- **Voice:** reuse `a-box1-0..5`.
- **PDF:** reuse `box1.pdf`, `box1-kids.pdf`.
- **Book:** spread 3.
- **City reward:** a plain block (the body of your future house) stands on your plot.

### 1.4 Windows & Doors — `op.windows-doors` · 8 min · free
- **Idea:**
  - On the face that looks at you, shapes stay true (door).
  - On a side face, the horizontal depth edges run to the VP. Vertical edges stay upright (window).
  - The X of the diagonals finds the true middle.
- **Steps:**
  1. Start with the 1.3 box.
  2. Door on the front face.
  3. Side window, near edge (room step 6).
  4. Top and bottom guides to the VP (room step 7).
  5. Far edge (room step 8).
  6. X on the side wall, which finds the middle (level 6).
  7. Second window placed with the middle line.
- **Exercise:** a wall with two equal windows on the side face.
- **Animation:** a window slides along the side wall and shrinks as it goes.
- **Voice:** reuse `a-room-4..7`; 3 new.
- **PDF:** new `windows-doors.pdf`; part of `room.pdf` page 2.
- **Book:** spread 4.
- **City reward:** a door and windows appear on your block.

### 1.5 My First House — `op.first-house` · 9 min · free
- **Idea:** a roof is found from the front gable. The ridge runs to the VP.
- **Steps:**
  1. Box (1.3).
  2. X on the front face, which finds the centre.
  3. Raise the peak.
  4. Gable lines.
  5. Ridge line to the VP.
  6. Back of the roof.
  7. Door and window (1.4).
  8. Ink, erase the hidden lines.
  9. Shade one side.
- **Exercise:** draw your own house, with any height and any door.
- **Animation:** the box grows a roof; the ridge slides back to the VP.
- **Voice:** new (9 clips); kids version from `k-khouse`.
- **PDF:** new `first-house.pdf` plus kids twin.
- **Book:** spread 5, plus an end-of-unit page "Your street so far".
- **City reward:** **your house is finished and private by default. Adults may opt into sharing**, with the unit badge "One-point Foundations" (existing badge `u1`).

**Kids twin for every lesson:** same drawing, shorter words. It reuses `kroad`, `kgift`, `khouse`; `kd.horizon` and `kd.windows-doors` are new.

**Unit 1 test (before release):**
- Each lesson works on Arda's phone.
- One finger draws; voice and captions are in sync.
- The PDF prints on A4.
- The City piece appears and survives a reload.
- Old progress is kept.

---

## 4. Long-term map (after Unit 1 is approved and released)

| # | Unit | Lessons (existing material → stable IDs) |
|---|---|---|
| 2 | One-point spaces | `op.depth-steps` (road 5–8 + level 4) · `op.room` · `op.street` · `sl.stairs` · `op.bedroom` · `op.bookshelf` · `op.window-rhythm` (level 13) |
| 3 | Two-point | `tp.box` (box2) · `tp.atelier` (level 2) · `tp.kiosk` (level 14) · `tp.house` · `tp.gables` (level 8) · `tp.cafe` |
| 4 | Three-point and slopes | `3p.tower` · `3p.birdseye` · `3p.skyward` (level 3) · `3p.glass` · `sl.hill-street` (level 19) |
| 5 | Circles and cylinders | `cv.fountain` (7) · `cv.arcade` (16) · `cv.wheel` (17) · `cv.water-tower` (18) |
| 6 | Light, shadow, reflection | `lt.sun-court` (9) · `lt.into-sun` (10) · `lt.still-lake` (12) |
| 7 | People and scale | `sc.people` (15) |
| 8 | 3D sketching | `sf.house-3d` (Surface lesson) + new |
| 9 | **4- and 5-point (curvilinear)** | new: `cl.four-point` (curved horizon and verticals, panorama street) · `cl.five-point` (fisheye) · `cl.fisheye-city` (existing library lesson) |
| ★ | Capstone | `op.your-street` (level 20) |

**Specialised paths** (open after Unit 3, separate from the main spine):
- **O — Objects and characters:** robot, cat, dog, train, rocket, treehouse, face, tree.
- **A — Architecture:** façades, interiors, a city block.
- **U — Urban sketching:** real streets, photos to line.
- **K — Kids:** available from first entry, exempt from the Unit 3 prerequisite.
- **C — Comics and scenes:** dramatic angles, using Units 4 and 9.

Level 8 uses a sloping vanishing point vertically above the road VP. Keep its stable key as an extension exercise.

**Books:**
- Book 1 = Units 1–2 (one-point).
- Book 2 = Unit 3.
- Book 3 = Units 4–6.
- Book 4 = Units 7–9.
- Workbooks follow the same IDs.

---

## 5. What Arda needs to approve

1. The five Unit 1 lessons and their order (section 3).
2. Moving road steps 5–8 (measuring poles) to Unit 2.
3. That 1.5 *My First House* is the one new lesson.
4. The City reward for each lesson.
5. The long-term map, including 4- and 5-point in Unit 9.

After approval, the next step is to build **1.1 The Horizon** completely in a Preview (not on `main`) for a quality check, then 1.2–1.5.
