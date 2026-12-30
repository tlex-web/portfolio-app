## Deferred Items

- Lint warning in the lightbox: `react-hooks/exhaustive-deps` on `openedSlug.current`
  status: open
  **What:** `components/photos/LightboxDialog.tsx` line 283 reads the ref in an effect's cleanup function. The warning came with 22-01 and does not fail `npm run lint`.
  **Found in:** 22-02, outside its scope. A later plan that edits the file can decide whether to keep the late read on purpose, with a comment, or to change it.
