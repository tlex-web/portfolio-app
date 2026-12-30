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
