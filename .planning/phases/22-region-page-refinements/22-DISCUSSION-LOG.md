# Phase 22: Region Page Refinements - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md; this log preserves the alternatives considered.

**Date:** 2026-12-30
**Phase:** 22-region-page-refinements
**Areas discussed:** Header picture on low windows, Mini plate beside the photos, Contact sheet and its switch, Tag filters and the lightbox

Tim selected all four areas offered. The recommended option was picked every time, with no free text.

---

## Header picture on low windows

### Which region pages get the size limit?

| Option | Description | Selected |
|--------|-------------|----------|
| All region pages (Recommended) | All three pages look the same, and a later loop fits without another change; Zermatt and Ortler also get smaller headers on low windows | ✓ |
| Only pages with a drone loop | Only Saalfelden changes; region pages would differ, and the success criterion would be missed as written | |

### How should the smaller picture sit in the page column?

| Option | Description | Selected |
|--------|-------------|----------|
| Centred, row matches it (Recommended) | Picture and caption row centred and equally wide; the Pause button stays at the picture's corner | ✓ |
| Full-width black band | The black box keeps the full width and only gets lower; the button sits far from the film | |
| Left-aligned with the text | Lines up with the heading, free space on the right | |

**User's choice:** "All region pages (Recommended)" and "Centred, row matches it (Recommended)", then "Next area".
**Notes:** The minimum size on very low windows was left to the UI-SPEC.

---

## Mini plate beside the photos

### Where should it sit?

| Option | Description | Selected |
|--------|-------------|----------|
| On top of the rail, about 160 px (Recommended) | One sticky column, from 768 px up; the largest photos lose up to 64 px of width on tall windows | ✓ |
| On top of the rail, 96 px | Photos unchanged, but two of Zermatt's spots end up about 7 px apart | |
| In the free page margin | Photos and rail unchanged, but only on windows about 1440 px wide or more | |

### What should it show?

| Option | Description | Selected |
|--------|-------------|----------|
| Contour lines and all spots (Recommended) | Muted dots, dashed when approximate, the current one larger in the accent colour, no numbers | ✓ |
| Contour lines and only the current spot | Calmer, but the other photos' places are lost | |
| With relief shading as well | Richer, but muddier at this size and one more picture to load | |

### Should its spots be clickable?

| Option | Description | Selected |
|--------|-------------|----------|
| No, display only (Recommended) | Like the rail; the big map and its list already jump to every photo | ✓ |
| Yes, with the mouse only | Close spots are hard to hit and far below 44 px | |

### How does the mark change?

| Option | Description | Selected |
|--------|-------------|----------|
| Highlight switches in place (Recommended) | Old spot fades, new one lights up; instant under reduced motion | ✓ |
| Marker glides across the map | Livelier, but suggests a route nobody walked | |

**User's choice:** the recommended option in all four, then "Next area".
**Notes:** The question also stated that the map gives way and the rail stays when the window is too low for both.

---

## Contact sheet and its switch

### Which regions get the switch?

| Option | Description | Selected |
|--------|-------------|----------|
| From 6 photos on (Recommended) | Today only Zermatt; other regions get it once they have 6 photos | ✓ |
| Every region | Same control everywhere; Ortler and Saalfelden would show two tiles | |
| From 4 photos on | Same result today, sooner for the next region | |

### How should the tiles be laid out?

| Option | Description | Selected |
|--------|-------------|----------|
| Equal-width columns (Recommended) | Calm, captions line up, order easy to follow; the panorama is lower | ✓ |
| Equal-height rows | Like strips of film; tile widths vary and a last row with one photo looks odd | |

### What should stand under each tile?

| Option | Description | Selected |
|--------|-------------|----------|
| Number, title and altitude (Recommended) | The number is the one on the big map | ✓ |
| Number and altitude only | Always one line, but the title needs a click | |
| Nothing visible | Quietest, but the altitude order can't be seen | |

**User's choice:** the recommended option in all three.
**Notes:** Shown as defaults without objection: the switch in the "Photographs" heading row, rail and mini plate hidden in the sheet, a tile opens the lightbox and closing returns to it, map links jump to tiles.

---

## Tag filters and the lightbox

### Which rule decides that a filter appears?

| Option | Description | Selected |
|--------|-------------|----------|
| Strict: nothing shows today (Recommended) | From 8 photos on, and at least two values with 2 or more photos each; ships hidden and tested | ✓ |
| Loose: Zermatt shows Year now | As soon as two values differ; the requirement would have to be reworded | |

### Which tags can become a filter?

| Option | Description | Selected |
|--------|-------------|----------|
| Year and season (Recommended) | From the photo data, at most one of each per photo | ✓ |
| Year, season and subject | More interesting, but the hand-written tags need a clean-up first | |

### In which view do they appear?

| Option | Description | Selected |
|--------|-------------|----------|
| Only in the contact sheet (Recommended) | The sequence stays the complete climb | ✓ |
| In both views | Rail, mini plate and counters would have to follow the filter | |

### Which photos do the lightbox arrows step through?

| Option | Description | Selected |
|--------|-------------|----------|
| The whole region (Recommended) | Same photos and count everywhere; closing on a hidden photo returns to the opened tile | ✓ |
| Only the filtered photos | Needs client code, and a reloaded link loses the filter | |

**User's choice:** the recommended option in all four.

---

## Pushes for the phase

| Option | Description | Selected |
|--------|-------------|----------|
| Branches, draft PR, planned runs (Recommended) | `ci/22-*` branches, the phase branch with one draft pull request and CI re-runs, and each baseline or full-suite run a plan names in advance | ✓ |
| Only ci/22-* branches and planned runs | Ask before pushing the phase branch and opening the pull request | |
| Ask me every time | Nothing without a question | |

**Notes:** The question excluded force pushes, pushes to `main`, merging, committing baseline screenshots and starting anything on `main`.

---

## Claude's Discretion

Tim chose "I'm ready for context" with the open visual details going to the UI-SPEC, which needs Tim's approval. They are listed in CONTEXT.md under "Claude's Discretion".

## Deferred Ideas

- Subject tags as filters
- A lightbox that follows the active filter
