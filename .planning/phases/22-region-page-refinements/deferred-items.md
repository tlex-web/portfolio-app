## Deferred Items

- Lint warning in the lightbox: `react-hooks/exhaustive-deps` on `openedSlug.current`
  status: open
  **What:** `components/photos/LightboxDialog.tsx` line 283 reads the ref in an effect's cleanup function. The warning came with 22-01 and does not fail `npm run lint`.
  **Found in:** 22-02, outside its scope. A later plan that edits the file can decide whether to keep the late read on purpose, with a comment, or to change it.
- Saalfelden's altitude labels are too wide for a contact-sheet tile on a phone
  status: open
  **What:** the altitude in a tile never wraps (22-UI-SPEC Contract 3 "Tile"). The UI-SPEC names `ground 880 m` as the longest ground form, but both of Saalfelden's photos also have an approximate position, so their labels read `ground 820 m approx.` and `ground 880 m approx.`. Each needs 168 px. A tile has 131 px at a 320 px window and 159 px at 375 px, so the label would run out of its tile.
  **Reach:** no page shows it today. Saalfelden has 2 photos and no sheet, and Zermatt's longest label (`2,760 m approx.`) fits at 320 px. It would show once Saalfelden has 6 photos, or if Phase 23 puts such a tile into a column narrower than 168 px.
  **Found in:** 22-06 Task 3. The live-regions row of `lib/__tests__/region-layout.test.ts` turns red when Saalfelden gets a new photo. The likely fix is a break before `approx.`, which changes an approved line of the UI-SPEC.
- Next's route announcer may read the region's name after a layout switch
  status: accepted as a known limit (Tim, 2026-12-30: "yes accept the announcement")
  **What:** a soft navigation within one page takes the `<title>` out in one commit and puts it back about 2 to 4 ms later. Next's announcer (`role="alert"`, in a shadow root) runs between the two, finds no title and reads the h1 instead. On Zermatt the first switch gave "Zermatt, Switzerland" beside the count line; later switches gave that, the full title or nothing.
  **Reach:** every soft navigation within one page. The filters on `/roadmap` already do it on the live site ("Roadmap" on the first press). The count line itself changes once per switch, which `photos-region.spec.ts` checks.
  **Why not fixed:** metadata that is not streamed (what Next gives to `htmlLimitedBots`) behaves the same, so no setting helps. A cure needs client code, which 22-07 forbids for the switch, or a change in Next.
  **Found in:** 22-07 Task 2. Its check with a screen reader decides how much it disturbs. Also in `.planning/WINDOWS.md` as entry 9.
- A camera name in the sequence is wider than a window under 360 px
  status: fixed in 6d8cbfd (Tim, 2026-12-30: "fix the camera name"); 8cdc67c stops the side effect on names that fit (22-REVIEW WR-01)
  **What:** `SequenceFigure` keeps every EXIF part on one line. "Samsung Galaxy S23 Ultra Rear Wide Camera" (Zermatt) ends at 360 px, so at 320 px the sequence scrolls 40 px sideways. 22-UI-SPEC "Accessibility" says that at 400 % zoom (320 px) nothing does.
  **Reach:** live since Phase 18, on Zermatt's sequence only. The contact sheet and the other two regions fit at 320 px.
  **Found in:** 22-07 Task 2, outside its files. The switch's row at 320 px names this one exception and fails on any other. The likely fix is to let a part wrap when it is wider than the line; check the region baselines with it.
- The photo viewer also scrolls sideways in a window of 320 px
  status: fixed in 24f206c (Tim, 2026-12-30: "yes, fix the photo viewer too"), and 8cdc67c stops the side effect on dates and names that fit (22-REVIEW WR-01); 100 B of client JS; ExifStrip.tsx is a client file beyond the four the phase had named
  **What:** on the photo page the same camera name is 40 px too wide at 320 px (matterhorn-wrapped-in-cloud). On three more Zermatt photos the date in the strip (" · 6 September 2021, 10:48") runs 7 px over.
  **Reach:** live since Phase 10. At 360 px only the camera name still leaves the usable width, by 10 px of scrollbar gutter.
  **Why not fixed with the caption:** the strip (ExifStrip) is part of the client bundle and not among the client files this phase may change. The likely fix is a few bytes in ExifStrip.
  **Found in:** the camera name fix after 22-09.
- "No view transition on a layout switch" has no counter-check in Firefox and WebKit
  status: resolved
  **Fixed in:** e8df14e, before the code review. Both switch rows passed with the new line in Firefox and WebKit in the closing run 52855993003 on dec7c41.
  **What:** the two switch rows in `photos-region.spec.ts` compare the number of `startViewTransition` calls before and after a switch. The recorder in `e2e/helpers/view-transitions.ts` stays at 0 where a browser lacks the API, and the rows that show it counting (the morph rows) run in Chromium only. So the rows would also pass in an engine without the API.
  **Reach:** a gap in the test, not a defect on the site. The focus, history and scroll checks of the same rows don't depend on it. For WebKit, 22-RESEARCH Finding 1 observed a switch on a local build. For Firefox nothing else exists.
  **Found in:** 22-12, whose engine run was green. The likely fix is one line in `gotoSwitch`: expect `'startViewTransition' in document` to be true. If it goes in before 22-13, the closing run proves it without an extra run.
- "Show all photographs" drops the keyboard focus to the body
  status: open, for the first region with filters (22-REVIEW IN-01; Tim, 2026-12-30: "record the info findings")
  **What:** the link stands in the box that its own press removes (`EmptySheet` in `SheetFilters.tsx`). After the press nothing has the focus, so a keyboard visitor starts again at the top of the page. Seen in Jest; the soft navigation was not run in a browser.
  **Reach:** no live page. It takes a region with filters and a typed URL whose two filters never meet.
  **Found in:** the code review; 22-10-SUMMARY had named it as untested. The likely fix without client code is to drop the link and point to the filter row, whose "All" choices stay on the page. Otherwise a small client handler moves the focus to the h2.
- A filter change that leaves the same number of photos is not announced
  status: open, for the first region with filters (22-REVIEW IN-02; Tim, 2026-12-30: "record the info findings")
  **What:** the count line is the status element, and its text holds the number but not the filter. From one choice with 2 photos to another with 2, the text stays the same, so a screen reader hears nothing (`CountLine` in `RegionSequence.tsx`). Seen in Jest: the element does not change.
  **Reach:** no live page. The pressed link still states its new `aria-current`.
  **Found in:** the code review. The likely fix adds the chosen labels to the part for screen readers. That adds words to approved copy, so it needs Tim's yes.
- After a camera name of 33 characters or more, the separator would start the next line at 320 px
  status: open (22-REVIEW IN-03, second pass; recorded by the orchestrator, Tim has not been asked)
  **What:** below 375 px the `exif-names` rule in `app/globals.css` makes each name a box. After a camera name that fills the line, the ` ·` before the lens wraps to the next line, which the comment in `ExifStrip.tsx` rules out. No test checks this line.
  **Reach:** no photo today. The longest camera name has 20 characters, and the one name that breaks (the S23's) is a lens and stands last. It came with 8cdc67c.
  **Found in:** the second review pass, before 22-13. The likely fix is in 22-REVIEW: only the last name of the line becomes a box. It was tried in a blank Chromium page only.
- Two security assertions of this phase have no test
  status: open, for Phase 23 (22-VALIDATION "Gaps of the Validation"; Tim has not been asked)
  **What:** nothing fails if `markOf` in `components/photos/LightboxDialog.tsx` stops escaping the slug (22-01-03, T-22-01), or if production code starts to import the made-up photos from `e2e/helpers/region-injection.ts` (22-10-01, T-22-29).
  **Reach:** none today, both hold in the code.
  **Why not added:** a changed test makes the closing run 52855993003 stale, and another one needs Tim. Phase 23 works on the lightbox and has its own closing run.
  **Found in:** the validation audit after 22-13.
- With a larger browser text size the header row leaves the first screen
  status: open, for Phase 23 or an earlier fix (22-UI-REVIEW, Spacing; Tim has not been asked)
  **What:** `--nav-h` is `64px` (`app/globals.css:53`), but the nav is `h-16`, which is rem (`components/site/SiteNav.tsx:187`) and grows with the visitor's text size. The reserve for the header picture then comes out too small. Measured on Saalfelden, bottom edge of the Pause button: at 20 px text it ends 3 px inside the window (less than the 4 px focus ring); at 24 px it ends 9 px below a window of 1440 x 900 or 1440 x 800 and 37 px below one of 1024 x 768.
  **Reach:** visitors who raised the browser's default text size to 24 px or more. At 16 px, the size every criterion of this phase is measured at, all windows have 15 px of air. Before Phase 22 the row ended at 933 px in a window of 1440 x 800 already at 16 px. The mismatch of the two units is older than this phase.
  **Likely fix:** `--nav-h: 4rem`, tried by injecting the rule into the finished build. Nothing moves at 16 px. At 20 px the row has 19 px of air again. At 24 px it fits at 1440 x 900 (877), but still not at 1440 x 800 (805) or 1024 x 768 (805), where the 24rem floor decides. The token is site-wide (rail, scroll margin, mobile menu), so all browser rows have to run after it.
  **Found in:** the UI audit after 22-13, measured again by the orchestrator.
- Two opinions of the UI audit on approved drawing rules
  status: open, a matter of taste for Tim (22-UI-REVIEW, Visuals and Typography)
  **What:** the resting mark of an approximate position on the small map is very faint (Zermatt, photo 4), and a tile caption that wraps ends its first line on a "·". Both follow the approved UI-SPEC exactly, so a change needs his yes and new pictures.
