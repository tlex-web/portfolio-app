# Phase 19: Drone Loops - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-26
**Phase:** 19-drone-loops
**Areas discussed:** Clip source and timing, Poster and playback, Encoding and budget, Text alternative and caption, Process (branch, CI approval, UI-SPEC)

Tim selected all four proposed gray areas, then the three process questions. He picked the Recommended option on all 19 questions and added no free-text notes.

---

## Clip source and timing

**Which region pages get a drone loop in Phase 19?**

| Option | Description | Selected |
|--------|-------------|----------|
| Saalfelden only (Recommended) | One loop meets VIDEO-01. Zermatt and Ortler keep their cover; the data allows one optional loop per region | ✓ |
| Saalfelden plus another | Only with Zermatt or Ortler footage; each clip needs its own master, encode, text alternative and baselines | |

**How close to the region must the flight be?**

| Option | Description | Selected |
|--------|-------------|----------|
| Shows terrain on the plate (Recommended) | The flight shows ground inside the 12 km Saalfelden plate; no take-off position stored or shown | ✓ |
| Anywhere near the region | Any footage within about 50 km; the text alternative names what it shows | |

**When will the graded master be in `assets/clips-original/`?**

| Option | Description | Selected |
|--------|-------------|----------|
| Before research (Recommended) | Research encodes it and fixes the budget and projection from real bytes; planning waits for the file | ✓ |
| At an execution checkpoint | Plan now with a human-action stop; placeholder numbers replaced later | |

**What will the master be?**

| Option | Description | Selected |
|--------|-------------|----------|
| Graded SDR Rec.709 export (Recommended) | ProRes or high-bitrate H.264; the pipeline never tone-maps | ✓ |
| DJI original, Normal profile | Encode the original directly if it was shot in the Normal profile | |

---

## Poster and playback

**What does the slot show before (and instead of) playback?**

| Option | Description | Selected |
|--------|-------------|----------|
| A frame from the clip (Recommended) | build-clip.mjs takes the poster from the encoded clip; no jump at play; becomes Saalfelden's LCP; research picks one file or a responsive picture | ✓ |
| The region's cover photo | Keeps today's LCP image and size set; visible cut to the clip's first frame | |

**When does the loop play?**

| Option | Description | Selected |
|--------|-------------|----------|
| Autoplay while in view (Recommended) | Plays muted while on screen, pauses off-screen, resumes unless paused; no bytes until about to play | ✓ |
| Autoplay on load, always looping | Simpler; keeps decoding off-screen | |
| Click to play only | Poster plus Play, like DemoClip | |

**Under reduced motion, Save-Data or blocked autoplay, what happens?**

| Option | Description | Selected |
|--------|-------------|----------|
| Poster plus a Play button (Recommended) | Never starts on its own; bytes load only on press | ✓ |
| Poster only | No control, the video never loads | |

**What does the pause control look like?**

| Option | Description | Selected |
|--------|-------------|----------|
| Icon-only 44 px toggle (Recommended) | Fills the reserved spot; Pause/Play glyph, accessible name, aria-pressed state, focus ring off the video | ✓ |
| Icon plus a text label | Clearer, but wider than 44 px; caption may wrap at 375 | |
| Native video controls | Browser bar over the video; breaks "nothing over the video" | |

**Notes:** the chosen option's description named both swapped accessible names and an aria-pressed state. ARIA practice uses one or the other, so CONTEXT D-08 hands the choice to the UI-SPEC addendum.

---

## Encoding and budget

**What width(s) does the loop ship at?**

| Option | Description | Selected |
|--------|-------------|----------|
| Research encodes both, you pick (Recommended) | 1280 and 1920 encodes with bytes; Tim picks by eye; budget from the picked file | ✓ |
| 1280 wide, one file | The research's ambient-loop size; one file and one budget | |
| 1920 plus a phone rendition | Sharp on retina desktop plus a ~960 phone file; two encodes and budgets | |

**Which codec(s)?**

| Option | Description | Selected |
|--------|-------------|----------|
| H.264 only (Recommended) | Universal; installed libx264; guard already handles it | ✓ |
| AV1 first, H.264 fallback | About half the bytes; needs the Gyan full ffmpeg and an av01 guard rule | |

**How is the loop seam handled?**

| Option | Description | Selected |
|--------|-------------|----------|
| Baked crossfade (Recommended) | ffmpeg blends the last ~0.5–1 s into the opening; no client JS; poster outside the blend | ✓ |
| Hard cut | Visible jump each loop | |
| Boomerang (forward, then reverse) | Seamless but a reversed flight reads as artificial | |

**What does the written transfer projection use?**

| Option | Description | Selected |
|--------|-------------|----------|
| Your Vercel usage plus headroom (Recommended) | Tim reads 30-day Fast Data Transfer and Saalfelden views; bytes × views × 10; plays to reach half the limit | ✓ |
| Assumed traffic only | A stated assumption and the same headroom count | |

---

## Text alternative and caption

**Where does the flight's text alternative live?**

| Option | Description | Selected |
|--------|-------------|----------|
| Linked, visually hidden (Recommended) | 1–2 sentences tied by aria-describedby; slot layout unchanged | ✓ |
| Visible under the slot | A paragraph like DemoClip's figcaption; pushes facts and plate down on Saalfelden | |

**What does the caption row's left side print for the clip?**

| Option | Description | Selected |
|--------|-------------|----------|
| Flight title only (Recommended) | A short title; no height or position from telemetry | ✓ |
| Title · 'aerial loop' | Adds a kind label | |
| Title · approx. ground height | A coarse ground height Tim supplies | |

**Does the region page add VideoObject JSON-LD?**

| Option | Description | Selected |
|--------|-------------|----------|
| No VideoObject (Recommended) | Header atmosphere, not main content; JSON-LD unchanged | ✓ |
| Add VideoObject | Could surface in video search; may be flagged as not main content | |

**Who writes the flight title and description?**

| Option | Description | Selected |
|--------|-------------|----------|
| Claude drafts, you approve (Recommended) | Drafted from frames; approved word for word at one copy checkpoint | ✓ |
| I write them | Tim supplies both | |

---

## Process

**Which branch does Phase 19 work on?**

| Option | Description | Selected |
|--------|-------------|----------|
| New branch from Phase 18 tip (Recommended) | `gsd/phase-19-drone-loops` from `e0baa31`, local, no upstream | ✓ |
| Stay on the Phase 18 branch | Phase 18 and 19 share one branch | |

**What push approval covers Phase 19's CI branches?**

| Option | Description | Selected |
|--------|-------------|----------|
| ci/19-* plus declared dispatches (Recommended) | Same as 18 D-23 | ✓ |
| ci/19-* without dispatches | Phases 15–17 shape | |
| Ask each time | No standing approval | |

**Does the pause control get a short UI-SPEC addendum before planning?**

| Option | Description | Selected |
|--------|-------------|----------|
| Short addendum (Recommended) | `/gsd-ui-phase 19` with ui-ux-pro-max for the toggle, its states, focus, contrast, the Play fallback and the poster | ✓ |
| No addendum | Planner takes values from 18-UI-SPEC and CONTEXT | |

---

## Claude's Discretion

- Budget mechanism: per-kind cap or per-clip `maxBytes` with a reason (never a global raise)
- Generalising `WIDTH = 512` and `CLIP_IDS` without moving the coin-flip clip's bytes
- How a region references its loop, so loop-less regions keep today's HeaderSlot markup
- One poster file vs a responsive picture under the video (research, against the region LCP)
- In-view threshold and source attachment
- Whether a pause lasts beyond the page view
- An optional total-size guard on `public/media/`
- Clip id and file naming

## Deferred Ideas

- AV1 rendition; phone rendition; loops for Zermatt and Ortler; Zürich, Airolo and Vättis footage (no region); VideoObject JSON-LD; a telemetry flight path on the plate; VIDEO-F1 and VIDEO-F2 (already deferred)
