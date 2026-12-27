---
phase: "19"
slug: "drone-loops"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
block_on: high
created: "2026-12-19"
---

# Phase 19 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.
> Built from the 8 plan-time `<threat_model>` blocks (register_authored_at_plan_time: true); no SUMMARY has a Threat Flags section, so the auditor read the phase diff instead and found no new route, header, CSP, proxy or dependency change. Verified by gsd-security-auditor at ASVS L1 on `def246f`, whose files outside `.planning/` are identical to `dd5e6eb`, the commit CI tested.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| local branch → GitHub | Pushes and dispatches publish commits and runs; 19-07's push published the loop for the first time | commits, the clip, previews, workflow runs (public repo) |
| container run → SUMMARY | A number copied from a log decides a later gate | LCP times, LCP file name |
| recording → encoder | The master comes from a camera that writes positions and device tags | video, telemetry, metadata |
| sidecar → ffmpeg | Numbers from a JSON file become a filter graph | start, duration, CRF, file stem |
| committed media → visitors | Whatever passes the guard is public for good | MP4, posters |
| local machine → git history | A committed media file is public and permanent | MP4, posters |
| planning files → public repository | Usage numbers and copy drafts are readable by anyone | dashboard numbers, copy, replies |
| visitors → hosting quota | Every play is transfer on a plan with a hard limit | 3.3 MB per play |
| registry JSON → page HTML | Editorial strings are rendered for everyone | title, description |
| server module → client bundle | The registry and the manifest must stay on the server | props only: strings and numbers |
| visitor's settings → autoplay | Motion and data preferences decide whether anything loads | reduced motion, Save-Data |
| browser media stack → component state | Promises and events arrive late and out of order | `play()` results, media events, frame callbacks |
| CI artifact → working tree | Downloaded PNGs are untrusted until compared | 70 baseline PNGs |
| two CI runs → one verdict | Numbers from different runs decide a gate | LCP and HOME-08 numbers |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-19-01 | Elevation of privilege | ci/19-01 push and dispatch | medium | mitigate | One `branch_creation` at 879571e; one dispatch (50501247882), the declared retry not used; no force push | closed |
| T-19-02 | Tampering | the cover's LCP number | medium | mitigate | Run 50501247882 ran on 879571e; its log names the cover's derivative | closed |
| T-19-03 | Information disclosure | served MP4 with telemetry, position or uuid boxes | high | mitigate | clip-args.mjs:77-81, 131-136 (one mapped stream, metadata and SEI stripped); unchanged box walker called at build-clip.mjs:192 and check-served-images.mjs:269; DJI-shaped case selftest.mjs:3044 | closed |
| T-19-04 | Tampering | sidecar values in the filter graph | medium | mitigate | zod parse build-clip.mjs:148; integers from loopShape clip-args.mjs:40-60; execFileSync with arrays, no shell; slug rule media-manifest.ts:78-81 | closed |
| T-19-05 | Tampering | a byte cap raised unnoticed | medium | mitigate | Two literals (check-served-images.mjs:97-98, media-manifest.ts:25,31) pinned equal at media-manifest.test.ts:210-219; exact-name cases selftest.mjs:3029-3035 | closed |
| T-19-06 | Information disclosure | location or device data in the committed media | high | mitigate | File and HEAD blob hash to e18517c7…a252; walker 0 violations; ExifTool 13.69 finds 0 location or device tags on the MP4 and the six posters, with a positive control | closed |
| T-19-07 | Information disclosure | master or original committed by mistake | high | mitigate | .gitignore:60; `git ls-files assets` empty; no video under assets/ in any ref's history; e76f99b holds exactly nine files; the guard scans tracked videos repo-wide | closed |
| T-19-08 | Denial of service | autoplay exhausting the hosting transfer | medium | mitigate | 3,735,552 B cap; 19-TRANSFER recomputed (14,925 plays to 50 GB); nothing loads off-screen or gated (T-19-14) | closed |
| T-19-09 | Repudiation | copy recorded as approved without a reply | medium | mitigate | Reply quoted verbatim in 19-03-SUMMARY; all five strings in the code equal the recorded JSON; the record (e36d408) predates the code (b20d3b6) | closed |
| T-19-10 | Information disclosure | usage numbers in a public planning file | low | mitigate | Told before the reply; see "T-19-10" below | closed |
| T-19-11 | Information disclosure | height, position or place name with the loop | high | mitigate | strictObject with clip, title and description only (region.ts:100-117); the caption prints the title alone; extra-key row photo-map.test.ts:453-463; coordinate-pattern search found nothing | closed |
| T-19-12 | Tampering | registry entry with a missing or wrong clip | medium | mitigate | lib/regions.ts:275-308 throws at module load; rows regions.test.ts:292-327 | closed |
| T-19-13 | Tampering | markup injected through a registry string | low | accept | React text nodes, no HTML sink; AR-19-01 | closed |
| T-19-14 | Denial of service | bytes fetched for visitors who never see the loop or save data | medium | mitigate | No src in the markup; set only when requested and in view (DroneLoop.tsx:159-162); fail() never retries (:180-183); browser rows photos-region.spec.ts:1116-1144 | closed |
| T-19-15 | Tampering | a late promise or frame overriding the last choice | medium | mitigate | Command counter DroneLoop.tsx:93-94, 138, 153-154, 164, 167, 175; rows DroneLoop.test.tsx:481, 653 | closed |
| T-19-16 | Information disclosure | registry or manifest in a client chunk | low | mitigate | client-graph.test.ts:71; search of the 21 built chunks finds no description, title, clip URL or registry fact | closed |
| T-19-17 | Tampering | re-baseline absorbing another change | medium | mitigate | Artifact of 50528153005 compared by blob id: 4 changed (Saalfelden top ×3, plate-1440), 66 identical; db0804b is the only PNG commit | closed |
| T-19-18 | Elevation of privilege | ci/19-07 push and dispatch | medium | mitigate | One creation, two plain pushes, one dispatch, no force push; every phase commit deployed as Preview only | closed |
| T-19-19 | Information disclosure | first public copy of the clip | high | mitigate | The first push carries the checked blob; local guard and ExifTool ran before the commit; CI lint printed `served-images: OK` on 98391ec and d9723fb (see note 1) | closed |
| T-19-20 | Information disclosure | another file at the tip, or a tracked recording | high | mitigate | Hash as in T-19-06; one commit touches the MP4 across all refs; guard in lint (package.json:10) and CI (ci.yml:115) | closed |
| T-19-21 | Tampering | a comparison of unlike runs | medium | mitigate | Perf spec, workflow and Playwright config identical between 879571e and dd5e6eb; same container, median of 5; both file names in the logs | closed |
| T-19-22 | Elevation of privilege | ci/19-08 push and dispatch | medium | mitigate | One `branch_creation` at dd5e6eb, one dispatch (50537751831), no force push | closed |
| T-19-23 | Tampering | a gate or failure row that never touched the loop | medium | mitigate | Call counts read back (photos-region.spec.ts:1152, 1157, 1163, 1178); aborted lists must not be empty (:1232, 1240, 1279); missing src asserted (:1138) | closed |
| T-19-SC | Tampering | npm/pip/cargo installs | low | accept | package.json and package-lock.json unchanged since dbad2d3; AR-19-02 | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

### T-19-10: closed by the orchestrator after the audit

The auditor left this low threat open, because no committed file showed that Tim was told the numbers would be public. The checkpoint message of 2026-12-19T16:20Z, which asked for them, is in the session transcript and says:

> Both go into a planning file in your **public** repository, so rounded numbers are fine.

It also offered Tim a way not to look the numbers up. Tim's reply with both numbers came four minutes later (16:24Z, quoted in 19-03-SUMMARY).

### Notes from the audit

1. **A preview goes live before CI's guard finishes** (82 s earlier on 98391ec, 53 s on d9723fb), and the push itself already publishes the file. The protection is the guard and ExifTool run before the commit; CI is a second check.
2. **GitHub shows every push under the same account**, so that Tim made and pushed `db0804b` rests on 19-07-SUMMARY and Tim's reply there.
3. **An edited montage is still in `assets/clips-original/`.** It is ignored by git, was never tracked and is Tim's file. 19-CONTEXT says it is not the drone's original.
4. **The monthly projection says little about the loop's real cost**, because the stand-in it uses (`/photos` views) read 0. The useful figure is 14,925 plays to 50 GB. 19-TRANSFER.md says so too.

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-19-01 | T-19-13 | The loop's strings are committed data rendered as React text nodes, with no HTML sink | plan-time register (19-04) | 2026-12-19 |
| AR-19-02 | T-19-SC | No package is installed in this phase; the lockfile equals the phase base | plan-time register (Phase 19 plans) | 2026-12-19 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-19 | 24 | 24 | 0 | gsd-security-auditor (ASVS L1, block_on high; 23 closed) via /gsd-secure-phase 19; T-19-10 closed by the orchestrator from the transcript |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-19
