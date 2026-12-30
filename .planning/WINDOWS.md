---
schema_version: 1
open_count: 0
waived_count: 3
fixed_count: 6
total_count: 9
last_updated: 2026-12-30T18:43:07.783Z
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | 09 | stub | components/home/terrain/TerrainCanvas.tsx |  | TerrainCanvas renders no scene until 09-08 adds the terrain mesh as children (intentional, plan-stated) | fixed |  | 2026-10-25T01:10:40.435Z | 2026-10-25T01:29:53.825Z |
| 2 | 10 | stub | components/photos/PhotoViewer.tsx |  | Viewer chrome groups data-chrome-left/right are empty (only the page's 'All photographs' link from 768 px) until 10-05 (Close), 10-06 (stepping, counter) and 10-10/10-11 (Zoom, Hide labels) fill them; the 56 px bar shows blank meanwhile (intentional, plan-stated) | fixed |  | 2026-10-26T11:09:20.392Z | 2026-10-26T15:26:25.274Z |
| 3 | 10 | unrun-verify | e2e/photos-sweep.spec.ts |  | 10-12 E5 composite: the Tab-wrap leg was not run in local WebKit (CSP upgrade-insecure-requests blocks localhost hydration, 10 deferred item); Chromium and Firefox pass, Tim's real-Safari UAT covers it | waived | Linux WebKit in CI already runs the Tab and Shift+Tab steps on every push. The row only stood in for a local WebKit run that was blocked at the time. I accept that macOS Safari's default of skipping links and buttons on Tab stays untested. | 2026-10-26T15:49:04.457Z | 2026-12-27T01:06:38.143Z |
| 4 | 11 | stub | app/(site)/projects/[slug]/page.tsx |  | Demo section has its h2 but no intro paragraph; Tim-approved intro copy (D-16) lands in 11-09 | fixed |  | 2026-11-01T15:23:59.475Z | 2026-11-01T21:48:41.157Z |
| 5 | 11 | stub | components/projects/DemoTerminal.tsx |  | No D-04 risk badge in the terminal body and no grade sentence in the sr-only text yet; 11-03 adds both | waived | void: D-04 retired by D-24; the D-26 note line replaces the badge (11-03) | 2026-11-01T15:23:59.895Z | 2026-11-01T20:27:49.330Z |
| 6 | 11 | stub | components/projects/CaseStudy.tsx |  | CaseStudy slots problem, pipeline, safety/privacy, metrics, stack, next-steps return null until 11-11 and 11-13 add renderers (data already complete) | fixed |  | 2026-11-01T21:13:56.063Z | 2026-11-01T22:25:38.526Z |
| 7 | 11 | stub | components/projects/sections/Demo.tsx |  | Demo returns null for coin-flip until its clip and renderer land in 11-15/11-16 | fixed |  | 2026-11-01T21:13:56.571Z | 2026-11-02T02:24:34.868Z |
| 8 | 21 | unrun-verify | e2e/not-found.spec.ts |  | 21-08 Task 2: the three-engine run of the known-slug test ran in Chromium only; firefox-1589 and webkit-2413 of Playwright 1.66.1 are not installed on this machine. 21-09 Task 1 runs all three engines in CI | fixed |  | 2026-12-27T18:39:57.280Z | 2026-12-27T19:12:38.072Z |
| 9 | 22 | unmet-truth | components/photos/region/RegionSequence.tsx |  | 22-07 truth 'heard once, from the count line': the count line speaks once per switch, but Next's own route announcer may also read the page's h1 ('Zermatt, Switzerland'), as it already does on /roadmap; a cure needs client code or a Next fix (22 deferred-items.md) | waived | Tim, 2026-12-30: "yes accept the announcement". Known limit: Next's own route announcer may read the page's h1 after a soft navigation within one page, as it does on /roadmap; the count line itself speaks once per switch. A cure needs extra client code or a change in Next. | 2026-12-30T18:06:07.442Z | 2026-12-30T18:43:07.783Z |

````json
[
  {
    "id": 1,
    "kind": "stub",
    "phase": "09",
    "file": "components/home/terrain/TerrainCanvas.tsx",
    "line": null,
    "description": "TerrainCanvas renders no scene until 09-08 adds the terrain mesh as children (intentional, plan-stated)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-25T01:10:40.435Z",
    "resolved_at": "2026-10-25T01:29:53.825Z",
    "milestone": "v2.0"
  },
  {
    "id": 2,
    "kind": "stub",
    "phase": "10",
    "file": "components/photos/PhotoViewer.tsx",
    "line": null,
    "description": "Viewer chrome groups data-chrome-left/right are empty (only the page's 'All photographs' link from 768 px) until 10-05 (Close), 10-06 (stepping, counter) and 10-10/10-11 (Zoom, Hide labels) fill them; the 56 px bar shows blank meanwhile (intentional, plan-stated)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-26T11:09:20.392Z",
    "resolved_at": "2026-10-26T15:26:25.274Z",
    "milestone": "v2.0"
  },
  {
    "id": 3,
    "kind": "unrun-verify",
    "phase": "10",
    "file": "e2e/photos-sweep.spec.ts",
    "line": null,
    "description": "10-12 E5 composite: the Tab-wrap leg was not run in local WebKit (CSP upgrade-insecure-requests blocks localhost hydration, 10 deferred item); Chromium and Firefox pass, Tim's real-Safari UAT covers it",
    "status": "waived",
    "reason": "Linux WebKit in CI already runs the Tab and Shift+Tab steps on every push. The row only stood in for a local WebKit run that was blocked at the time. I accept that macOS Safari's default of skipping links and buttons on Tab stays untested.",
    "recorded_at": "2026-10-26T15:49:04.457Z",
    "resolved_at": "2026-12-27T01:06:38.143Z",
    "milestone": "v2.0"
  },
  {
    "id": 4,
    "kind": "stub",
    "phase": "11",
    "file": "app/(site)/projects/[slug]/page.tsx",
    "line": null,
    "description": "Demo section has its h2 but no intro paragraph; Tim-approved intro copy (D-16) lands in 11-09",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-11-01T15:23:59.475Z",
    "resolved_at": "2026-11-01T21:48:41.157Z",
    "milestone": "v2.0"
  },
  {
    "id": 5,
    "kind": "stub",
    "phase": "11",
    "file": "components/projects/DemoTerminal.tsx",
    "line": null,
    "description": "No D-04 risk badge in the terminal body and no grade sentence in the sr-only text yet; 11-03 adds both",
    "status": "waived",
    "reason": "void: D-04 retired by D-24; the D-26 note line replaces the badge (11-03)",
    "recorded_at": "2026-11-01T15:23:59.895Z",
    "resolved_at": "2026-11-01T20:27:49.330Z",
    "milestone": "v2.0"
  },
  {
    "id": 6,
    "kind": "stub",
    "phase": "11",
    "file": "components/projects/CaseStudy.tsx",
    "line": null,
    "description": "CaseStudy slots problem, pipeline, safety/privacy, metrics, stack, next-steps return null until 11-11 and 11-13 add renderers (data already complete)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-11-01T21:13:56.063Z",
    "resolved_at": "2026-11-01T22:25:38.526Z",
    "milestone": "v2.0"
  },
  {
    "id": 7,
    "kind": "stub",
    "phase": "11",
    "file": "components/projects/sections/Demo.tsx",
    "line": null,
    "description": "Demo returns null for coin-flip until its clip and renderer land in 11-15/11-16",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-11-01T21:13:56.571Z",
    "resolved_at": "2026-11-02T02:24:34.868Z",
    "milestone": "v2.0"
  },
  {
    "id": 8,
    "kind": "unrun-verify",
    "phase": "21",
    "file": "e2e/not-found.spec.ts",
    "line": null,
    "description": "21-08 Task 2: the three-engine run of the known-slug test ran in Chromium only; firefox-1589 and webkit-2413 of Playwright 1.66.1 are not installed on this machine. 21-09 Task 1 runs all three engines in CI",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-27T18:39:57.280Z",
    "resolved_at": "2026-12-27T19:12:38.072Z",
    "milestone": "v2.2"
  },
  {
    "id": 9,
    "kind": "unmet-truth",
    "phase": "22",
    "file": "components/photos/region/RegionSequence.tsx",
    "line": null,
    "description": "22-07 truth 'heard once, from the count line': the count line speaks once per switch, but Next's own route announcer may also read the page's h1 ('Zermatt, Switzerland'), as it already does on /roadmap; a cure needs client code or a Next fix (22 deferred-items.md)",
    "status": "waived",
    "reason": "Tim, 2026-12-30: \"yes accept the announcement\". Known limit: Next's own route announcer may read the page's h1 after a soft navigation within one page, as it does on /roadmap; the count line itself speaks once per switch. A cure needs extra client code or a change in Next.",
    "recorded_at": "2026-12-30T18:06:07.442Z",
    "resolved_at": "2026-12-30T18:43:07.783Z",
    "milestone": "v2.2"
  }
]
````
