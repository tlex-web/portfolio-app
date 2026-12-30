'use client';

import { createContext, useContext, useLayoutEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { cssEscape } from '@/lib/photos/css-escape';
import { slugFromPath } from '@/lib/photos/stepping';

/**
 * The lightbox shell (LBOX-01, LBOX-03; 10-UI-SPEC "Photo Viewer", Surfaces
 * and Focus; 10-RESEARCH Spike Results and Pattern 4). The intercepted
 * `@modal/(.)[slug]` route wraps the modal PhotoViewer in this native
 * `<dialog>`, opened with showModal(): the spike's choice over an overlay
 * with `inert`, because the top layer makes the nav, footer, skip link and
 * gallery inert natively, needs no z-index token and carries modal semantics.
 *
 * - Open: showModal() in a layout effect, only when the dialog is not open
 *   yet (StrictMode runs effects twice), and focus moves to Close photo. The
 *   photo it opened with is kept by its slug, never as the element that had
 *   focus: Safari does not focus a clicked link, so that element can be the
 *   list item around it or body (22 D-19). The page behind is scroll-locked
 *   with `overflow: hidden` on `<html>`; the stable scrollbar gutter stays, so
 *   the header box does not move (G3).
 * - Keys: a document keydown listener, so a press is seen wherever focus is
 *   inside the dialog. Escape is handled on keydown with preventDefault: the
 *   registered layers run newest first and the first that returns true
 *   consumes the press; when none does, the lightbox closes. `cancel` is always
 *   prevented, because from the third consecutive Escape it is no longer
 *   cancelable and the dialog would close natively while the URL still names
 *   the photo (10-RESEARCH Pitfall 5). `close` re-syncs the URL if that ever
 *   happens (router.back() only while the URL still names a photo). Tab and
 *   Shift+Tab wrap between the first and last tabbable control (WebKit and,
 *   for the last control, Chromium otherwise let focus leave the dialog).
 * - Close: router.back() only, once (a second press while the history step is
 *   in flight would go back past the gallery). The popstate never starts a view
 *   transition (spike), so nothing waits for a close animation.
 * - Focus return (UI-SPEC "Return on close", Tim 2026-10-26): after unmount,
 *   in a microtask (once the gallery is no longer inert), focus goes to
 *   `[data-photo-id="{slug shown at close}"]` in the still-mounted view, else
 *   to the mark of the photo that was opened (a filtered contact sheet can hide
 *   the one shown, 22 D-19), else to the main h1. The mark and its ring are
 *   then scrolled fully into view below the nav, again after the browser's
 *   scroll restoration (restoreFocus, LBOX-08).
 *   Before going back, close() records the URL's slug as the one shown, so
 *   focus finds that photo's mark even when usePathname has not caught up
 *   with the last replaceState step.
 * - Photo paths are read with slugFromPath (lib/photos/stepping.ts), the one
 *   photo-path parser (17 D-24): a region path or a malformed escape is not a
 *   photo, so on /photos/regions/<id> the dialog never treats the URL as one.
 * - The slug shown: the pathname's on mount, then whatever the viewer reports
 *   through setShown() on every step, never usePathname, which can lag a
 *   replaceState step. A close that does not go through close() (browser
 *   Back: the toolbar, Alt+←, a mouse back button, the Android back gesture)
 *   returns focus to that slug's mark too (10-REVIEW WR-01).
 * - Context: useLightbox() returns `{ close, registerEscape, setShown }`
 *   inside the dialog and null outside, so PhotoViewer knows its surface
 *   (10-10 zoom and 10-11 callouts register their Escape layers here).
 * - No loading.tsx in the slot (Pitfall 4). jsdom has no showModal, so
 *   jest.setup.js stubs it (Pitfall 11); behaviour is tested in Playwright.
 */

export type LightboxApi = {
  /** Close the lightbox through the router (history Back). */
  close(): void;
  /** Register an Escape layer; returns its unregister function. */
  registerEscape(handler: () => boolean): () => void;
  /** Record the photo now shown (PhotoViewer calls it on every step). */
  setShown(slug: string): void;
};

const LightboxContext = createContext<LightboxApi | null>(null);

/** The lightbox API inside the dialog; null on the full photo page. */
export function useLightbox(): LightboxApi | null {
  return useContext(LightboxContext);
}

const TABBABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * The dialog's tabbable controls in DOM order, skipping hidden ones: display: none per tier
 * (no boxes), and visibility: hidden, which keeps its boxes but takes no focus. The gutter
 * labels are hidden that way until their first measure, which React defers while the open's
 * view transition starts. Counting them would leave the browser no next control after Close
 * and let Tab out of the dialog.
 */
function tabbables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (el) =>
      el.tabIndex >= 0 &&
      el.getClientRects().length > 0 &&
      getComputedStyle(el).visibility === 'visible'
  );
}

/** The global focus ring: a 2 px outline at a 2 px offset (app/globals.css :focus-visible). */
const RING_PX = 4;

/**
 * The sticky nav's height in CSS px, whatever unit `--nav-h` is written in: a hidden,
 * absolutely positioned probe sized `var(--nav-h)` is measured and removed in the same call,
 * so the browser resolves rem or calc() for us (a parse of the raw value assumed px). A
 * missing variable leaves the probe at height auto, which is 0. The probe sits in body
 * rather than a query of the nav's own box, because SiteNav renders two header elements.
 */
function navHeightPx(): number {
  const probe = document.createElement('div');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText =
    'position:absolute;top:0;left:0;width:0;visibility:hidden;pointer-events:none;height:var(--nav-h)';
  document.body.appendChild(probe);
  const height = probe.getBoundingClientRect().height;
  probe.remove();
  return height;
}

/**
 * Scroll the window as little as needed, instantly, so `el` and its focus ring sit fully
 * inside the viewport below the sticky nav (`--nav-h`); no move when they already do
 * (LBOX-08, D-09). A trigger taller than the room below the nav is top-aligned, its ring just
 * below the nav. Window only, never scrollIntoView: that also scrolls scrollable ancestors,
 * and the map plates sit inside the sheet's overflow-hidden box (14-RESEARCH Pitfall 2).
 * The target scroll position is rounded outward to a whole pixel: Chromium snaps the window's
 * scroll position, and a request for 348.375 px landed on 348, leaving the ring 0.375 px
 * under the viewport edge (Grid at 1366 x 650).
 * The nav height comes from navHeightPx, which resolves `--nav-h` in any unit (rem, calc()),
 * not just px (14-REVIEW IN-01). The viewport bottom is documentElement.clientHeight, which
 * excludes a horizontal scrollbar, unlike the window's inner height (14-REVIEW IN-02).
 */
export function revealTrigger(el: HTMLElement): void {
  const navH = navHeightPx();
  const rect = el.getBoundingClientRect();
  const top = rect.top - RING_PX;
  const bottom = rect.bottom + RING_PX;
  const y = window.scrollY;
  const viewH = document.documentElement.clientHeight;
  let target = y;
  if (top < navH) target = Math.floor(y + top - navH);
  else if (bottom > viewH) {
    target = Math.min(Math.ceil(y + bottom - viewH), Math.floor(y + top - navH));
  }
  const delta = target - y;
  if (delta !== 0) window.scrollBy({ top: delta, behavior: 'instant' });
}

/** A photo's mark in the mounted view, the link that opens it; null without one. */
function markOf(slug: string | null): HTMLElement | null {
  return slug ? document.querySelector<HTMLElement>(`[data-photo-id="${cssEscape(slug)}"]`) : null;
}

/**
 * Return focus after the lightbox closes (UI-SPEC "Return on close"): the
 * shown photo's mark in the mounted view, else the mark of the photo that was
 * opened (22 D-19), else the main h1. Both are found by slug, so the element
 * that had focus at open time plays no part and body never receives the focus.
 * The slugs only ever come from the pathname of a known photo route, and they
 * are escaped for the selector (T-10-12, T-22-01).
 *
 * The mark, whichever photo's it is, is revealed twice (LBOX-08; 14-RESEARCH,
 * D-08 diagnosis). Every close is a history traversal: router.back() for Escape and 'Close photo', the browser
 * itself for Back. The app router leaves history.scrollRestoration at 'auto', so
 * after this microtask the browser's same-document scroll restoration puts the
 * window back at the gallery entry's saved position (where it was at open time,
 * since the page was scroll-locked) and undoes a reveal made here. So the reveal
 * runs once now and again in the next animation frame, after the restoration and
 * before paint, only while the mark still has focus; never on scroll events or
 * timers, so it cannot fight the visitor's own scrolling. The old
 * scrollIntoView({ block: 'nearest' }) also left the ring's bottom 4 px under the
 * viewport edge: the ring clearance lives in revealTrigger (RING_PX), not in a
 * scroll-margin utility (UI-SPEC P4, resolved to the restore code).
 */
export function restoreFocus(shown: string | null, opened: string | null): void {
  const mark = markOf(shown) ?? markOf(opened);
  if (mark) {
    mark.focus({ preventScroll: true });
    revealTrigger(mark);
    requestAnimationFrame(() => {
      if (document.activeElement === mark) revealTrigger(mark);
    });
    return;
  }
  const heading = document.querySelector<HTMLElement>('main h1');
  if (heading) {
    if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
    heading.focus();
  }
}

export default function LightboxDialog({
  children,
  labelledBy,
}: {
  children: ReactNode;
  labelledBy: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const escapeLayers = useRef<Array<() => boolean>>([]);
  const closing = useRef(false);
  // The slug shown: the route's on mount, then each step's (setShown).
  const shownSlug = useRef<string | null>(slugFromPath(pathname));
  // The slug opened: the route's on mount; no step changes it (22 D-19).
  const openedSlug = useRef<string | null>(slugFromPath(pathname));

  const api = useMemo<LightboxApi>(
    () => ({
      close: () => {
        if (closing.current) return;
        closing.current = true;
        // The URL is the latest truth: usePathname can lag a replaceState step
        // that ran while a view transition held React's commits back.
        const slug = slugFromPath(window.location.pathname);
        if (slug) shownSlug.current = slug;
        router.back();
      },
      registerEscape: (handler) => {
        escapeLayers.current.push(handler);
        return () => {
          escapeLayers.current = escapeLayers.current.filter((h) => h !== handler);
        };
      },
      setShown: (slug) => {
        shownSlug.current = slug;
      },
    }),
    [router]
  );

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // Shown (again): a close from an earlier showing must not swallow this one's, in case
    // the instance outlives a back step (10-REVIEW IN-10).
    closing.current = false;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLElement>('[aria-label="Close photo"]')?.focus();

    const html = document.documentElement;
    const previousOverflow = html.style.overflow;
    html.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        const layers = [...escapeLayers.current].reverse();
        if (!layers.some((handler) => handler())) api.close();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = tabbables(dialog);
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      const active = document.activeElement;
      const inside = active instanceof Node && dialog.contains(active);
      if (event.shiftKey && (!inside || active === firstItem)) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && (!inside || active === lastItem)) {
        event.preventDefault();
        firstItem.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      html.style.overflow = previousOverflow;
      queueMicrotask(() => {
        // StrictMode's simulated unmount keeps the dialog in the document.
        if (dialog.isConnected) return;
        restoreFocus(shownSlug.current, openedSlug.current);
      });
    };
  }, [api]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-gallery p-0 text-ink backdrop:bg-gallery"
      onCancel={(event) => event.preventDefault()}
      onClose={() => {
        if (slugFromPath(window.location.pathname) !== null) api.close();
      }}
    >
      <LightboxContext.Provider value={api}>{children}</LightboxContext.Provider>
    </dialog>
  );
}
