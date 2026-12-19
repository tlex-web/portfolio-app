/**
 * The drone loop's island (19-05; VIDEO-01, D-06, D-07, D-08; 19-UI-SPEC
 * Contracts 1 and 2). The rows are the approved state table and transitions:
 * the slot starts in S0 (server), the loop plays once enough of it is in view,
 * a press stops it for the page view, and behind a gate it waits for a press.
 * A refused play() gates the page view, a failure doesn't; both speak only after
 * a press, and a result of an older command changes nothing.
 *
 * jsdom plays no media, so the element's play, pause, paused, src, currentTime
 * and requestVideoFrameCallback are replaced here for each test and restored
 * afterwards. Nothing below asserts that a film plays (D-22): play() returns a
 * promise the row settles, and the row presents the first frame itself.
 *
 * The button is read through its wrapper, so a row sees the glyph and the name
 * of the one button whatever state it is in.
 */
import { act, fireEvent, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import DroneLoop, { type DroneLoopProps } from '../DroneLoop';

/** Tim's approved strings (19-03-SUMMARY, "Approved copy (JSON)"). */
const PLAY = 'Play drone flight';
const PAUSE = 'Pause drone flight';
const FAILED = "Couldn't play the drone flight. Press Play to try again.";

const SRC = '/media/flight.0123456789.mp4';
const PROPS: DroneLoopProps = {
  src: SRC,
  width: 1280,
  height: 720,
  title: 'A flight title',
  description: 'What the flight shows.',
  // eslint-disable-next-line @next/next/no-img-element -- stands in for the server-rendered poster
  children: <img src="/media/poster.webp" alt="" />,
};

/* ---- The fake media element ---- */

type PendingPlay = { resolve: () => void; reject: (reason: DOMException) => void };

let plays: PendingPlay[];
let frames: (() => void)[];
let sources: string[];
let paused: boolean;
let time: number;
let play: jest.Mock;
let pause: jest.Mock;
let restore: (() => void)[];

/** Replaces one prototype property for the running test; afterEach puts the original back. */
function stub(proto: object, name: string, descriptor: PropertyDescriptor) {
  const original = Object.getOwnPropertyDescriptor(proto, name);
  Object.defineProperty(proto, name, { configurable: true, ...descriptor });
  restore.push(() => {
    if (original) Object.defineProperty(proto, name, original);
    else delete (proto as Record<string, unknown>)[name];
  });
}

function installMedia() {
  plays = [];
  frames = [];
  sources = [];
  paused = true;
  time = 0;
  play = jest.fn(() => {
    paused = false;
    return new Promise<void>((resolve, reject) => plays.push({ resolve, reject }));
  });
  pause = jest.fn(function (this: HTMLMediaElement) {
    if (paused) return;
    paused = true;
    this.dispatchEvent(new Event('pause'));
  });
  const media = HTMLMediaElement.prototype;
  stub(media, 'play', { value: play, writable: true });
  stub(media, 'pause', { value: pause, writable: true });
  stub(media, 'paused', { get: () => paused });
  stub(media, 'currentTime', {
    get: () => time,
    set: (value: number) => {
      time = value;
    },
  });
  stub(media, 'src', {
    get(this: HTMLMediaElement) {
      return this.getAttribute('src') ?? '';
    },
    set(this: HTMLMediaElement, value: string) {
      sources.push(value);
      this.setAttribute('src', value);
    },
  });
  stub(HTMLVideoElement.prototype, 'requestVideoFrameCallback', {
    value: (callback: () => void) => frames.push(callback),
    writable: true,
  });
}

/* ---- The browser around it ---- */

type ObserverRecord = {
  callback: IntersectionObserverCallback;
  options?: IntersectionObserverInit;
  targets: Element[];
  disconnected: boolean;
};
let observers: ObserverRecord[];

class CapturingIntersectionObserver {
  record: ObserverRecord;
  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.record = { callback, options, targets: [], disconnected: false };
    observers.push(this.record);
  }
  observe(target: Element) {
    this.record.targets.push(target);
  }
  unobserve() {}
  disconnect() {
    this.record.disconnected = true;
  }
  takeRecords() {
    return [];
  }
}

const entry = (intersectionRatio: number) =>
  ({ intersectionRatio, isIntersecting: intersectionRatio > 0 }) as IntersectionObserverEntry;

/** Reports how much of the box is in view, after an older entry that says the opposite. */
function report(ratio: number) {
  act(() => {
    for (const o of observers.filter((o) => !o.disconnected)) {
      o.callback([entry(ratio > 0 ? 0 : 1), entry(ratio)], {} as IntersectionObserver);
    }
  });
}

let reduced: boolean;
let motionListeners: Set<(event: { matches: boolean }) => void>;

function installMatchMedia() {
  reduced = false;
  motionListeners = new Set();
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    get matches() {
      return reduced && query === '(prefers-reduced-motion: reduce)';
    },
    media: query,
    addEventListener: (_type: string, listener: () => void) => motionListeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => motionListeners.delete(listener),
  })) as unknown as typeof window.matchMedia;
  restore.push(() => {
    window.matchMedia = original;
  });
}

/** The visitor switches the operating system's setting while the page is open. */
function setReduced(on: boolean) {
  act(() => {
    reduced = on;
    motionListeners.forEach((listener) => listener({ matches: on }));
  });
}

function setHidden(hidden: boolean) {
  stub(document, 'hidden', { get: () => hidden });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

function setSaveData() {
  stub(navigator, 'connection', { value: { saveData: true } });
}

/* ---- Reading and pressing ---- */

const video = () => document.querySelector('video')!;
const button = () => document.querySelector<HTMLButtonElement>('[data-header-control] button')!;
const name = () => button()?.getAttribute('aria-label');
const press = () => fireEvent.click(button());
const opacity = () => [...video().classList].filter((c) => c.startsWith('opacity-')).join(' ');
/** The browser presents the first frame of the newest play command. */
const presentFrame = (callback = frames[frames.length - 1]) => act(() => callback?.());

/** The browser rejects a play() promise, the newest one unless the row names an older one. */
const rejectPlay = (reason: string, index = plays.length - 1) =>
  act(async () => plays[index].reject(new DOMException('', reason)));
const status = () => document.querySelector('[data-loop-status]');
const leaveAndReturn = () => {
  report(0);
  report(1);
};

const mount = () => render(<DroneLoop {...PROPS} />);

let consoleError: jest.Spied<typeof console.error>;

beforeEach(() => {
  restore = [];
  observers = [];
  installMedia();
  installMatchMedia();
  const OriginalIO = window.IntersectionObserver;
  window.IntersectionObserver =
    CapturingIntersectionObserver as unknown as typeof IntersectionObserver;
  restore.push(() => {
    window.IntersectionObserver = OriginalIO;
  });
  consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  // Newest first, so a property stubbed twice ends as it began.
  restore.reverse().forEach((undo) => undo());
  const { calls } = consoleError.mock;
  consoleError.mockRestore();
  expect(calls).toEqual([]);
});

describe('DroneLoop: server state and first request (S0, S2)', () => {
  it('server render: no button, no src, a control that is not aria-hidden, title and description', () => {
    const root = document.createElement('div');
    root.innerHTML = renderToString(<DroneLoop {...PROPS} />);
    expect(root.querySelector('button')).toBeNull();
    expect(root.querySelector('video')).not.toHaveAttribute('src');
    const control = root.querySelector('[data-header-control]')!;
    expect(control).not.toHaveAttribute('aria-hidden');
    expect(control.childNodes).toHaveLength(0);
    expect(root.querySelector('#flight-title')).toHaveTextContent(PROPS.title);
    expect(root.querySelector('#flight-description')).toHaveTextContent(PROPS.description);
  });

  it('not gated, before the observer reports: Pause, no src and no play()', () => {
    mount();
    expect(name()).toBe(PAUSE);
    expect(video()).not.toHaveAttribute('src');
    expect(play).not.toHaveBeenCalled();
  });

  it('thresholds 0 and 0.26: 0.2 coming from outside does nothing, 0.3 sets src and plays once', () => {
    mount();
    expect(observers).toHaveLength(1);
    expect(observers[0].targets).toEqual([video()]);
    expect(observers[0].options?.threshold).toEqual([0, 0.26]);
    report(0);
    report(0.2);
    expect(sources).toEqual([]);
    expect(play).not.toHaveBeenCalled();
    report(0.3);
    expect(sources).toEqual([SRC]);
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('the video stays transparent until its first frame, or a timeupdate without that callback', () => {
    const view = mount();
    report(0.3);
    expect(opacity()).toBe('opacity-0');
    presentFrame();
    expect(opacity()).toBe('opacity-100');
    view.unmount();

    delete (HTMLVideoElement.prototype as Partial<HTMLVideoElement>).requestVideoFrameCallback;
    mount();
    report(0.3);
    // Setting a source resets the clock and fires one too, before any frame.
    fireEvent.timeUpdate(video());
    expect(opacity()).toBe('opacity-0');
    time = 0.2;
    fireEvent.timeUpdate(video());
    expect(opacity()).toBe('opacity-100');
  });
});

describe('DroneLoop: the button and the view (S3, S4, S5)', () => {
  it('a press on Pause pauses, shows Play and keeps the frame', () => {
    mount();
    report(0.3);
    presentFrame();
    pause.mockClear();
    press();
    expect(pause).toHaveBeenCalled();
    expect(name()).toBe(PLAY);
    expect(opacity()).toBe('opacity-100');
    expect(sources).toEqual([SRC]);
  });

  it('out of view pauses under the same name, 0.2 changes nothing, a return plays the same src', () => {
    mount();
    report(0.3);
    pause.mockClear();
    report(0.2);
    expect(pause).not.toHaveBeenCalled();
    report(0);
    expect(pause).toHaveBeenCalled();
    expect(name()).toBe(PAUSE);
    report(0.3);
    expect(play).toHaveBeenCalledTimes(2);
    expect(sources).toEqual([SRC]);
  });

  it("after a visitor's pause, leaving and returning does not play", () => {
    mount();
    report(0.3);
    expect(name()).toBe(PAUSE);
    press();
    report(0);
    report(1);
    expect(play).toHaveBeenCalledTimes(1);
    expect(name()).toBe(PLAY);
  });

  it.each([
    ['reduced motion', () => (reduced = true)],
    ['Save-Data', setSaveData],
  ])('%s at mount: Play and nothing loads in view; one press loads and plays', (_gate, turnOn) => {
    turnOn();
    mount();
    expect(name()).toBe(PLAY);
    report(1);
    expect(name()).toBe(PLAY);
    expect(video()).not.toHaveAttribute('src');
    expect(play).not.toHaveBeenCalled();
    press();
    expect(sources).toEqual([SRC]);
    expect(play).toHaveBeenCalledTimes(1);
    expect(name()).toBe(PAUSE);
  });

  it('one plain button for its whole life: type button, no aria-pressed, no title', () => {
    mount();
    const before = button();
    expect(before).not.toBeNull();
    press();
    expect(button()).toBe(before);
    expect(before).toHaveAttribute('type', 'button');
    expect(before).not.toHaveAttribute('aria-pressed');
    expect(before).not.toHaveAttribute('title');
    expect(document.querySelectorAll('button')).toHaveLength(1);
  });
});

describe('DroneLoop: a refused play() (S2 to S1)', () => {
  it('NotAllowedError without a press: Play in silence, no retry, and the page view is gated', async () => {
    mount();
    report(1);
    await rejectPlay('NotAllowedError');
    expect(name()).toBe(PLAY);
    expect(status()).toHaveTextContent(/^$/);
    leaveAndReturn();
    expect(play).toHaveBeenCalledTimes(1);
    press();
    expect(sources).toEqual([SRC, SRC]);
    expect(play).toHaveBeenCalledTimes(2);
    expect(name()).toBe(PAUSE);
    report(0);
    expect(name()).toBe(PLAY);
  });

  it('NotAllowedError after a press: the line speaks, the next press empties it and loads afresh', async () => {
    mount();
    report(1);
    press();
    press();
    await rejectPlay('NotAllowedError');
    expect(name()).toBe(PLAY);
    expect(status()?.textContent).toBe(FAILED);
    press();
    expect(status()?.textContent).toBe('');
    expect(sources).toEqual([SRC, SRC]);
    expect(play).toHaveBeenCalledTimes(3);
    report(0);
    expect(name()).toBe(PLAY);
  });

  it('a refusal after a frame was shown goes back to the poster, as any other gate', async () => {
    mount();
    report(1);
    presentFrame();
    press();
    press();
    await rejectPlay('NotAllowedError');
    expect(name()).toBe(PLAY);
    expect(opacity()).toBe('opacity-0');
  });

  it('AbortError is no refusal: the name stays and the next return plays', async () => {
    mount();
    report(1);
    await rejectPlay('AbortError');
    expect(name()).toBe(PAUSE);
    report(0);
    expect(name()).toBe(PAUSE);
    report(1);
    expect(play).toHaveBeenCalledTimes(2);
    expect(sources).toEqual([SRC]);
  });
});

describe('DroneLoop: a failure (S6)', () => {
  it('NotSupportedError without a press: Play over the poster in silence, no retry, nothing gated', async () => {
    mount();
    report(1);
    await rejectPlay('NotSupportedError');
    expect(name()).toBe(PLAY);
    expect(opacity()).toBe('opacity-0');
    expect(status()).toHaveTextContent(/^$/);
    leaveAndReturn();
    expect(play).toHaveBeenCalledTimes(1);
    press();
    expect(sources).toEqual([SRC, SRC]);
    expect(play).toHaveBeenCalledTimes(2);
    report(0);
    expect(name()).toBe(PAUSE);
    report(1);
    expect(play).toHaveBeenCalledTimes(3);
  });

  it('NotSupportedError after a press: the line speaks, the next press loads afresh, nothing gated', async () => {
    mount();
    report(1);
    press();
    press();
    await rejectPlay('NotSupportedError');
    expect(name()).toBe(PLAY);
    expect(status()?.textContent).toBe(FAILED);
    press();
    expect(status()?.textContent).toBe('');
    expect(sources).toEqual([SRC, SRC]);
    expect(play).toHaveBeenCalledTimes(3);
    report(0);
    expect(name()).toBe(PAUSE);
  });

  it.each([
    ['the error event first', true],
    ['the rejection first', false],
  ])('the error event and the rejection of one play() are one failure: %s', async (_o, first) => {
    mount();
    report(1);
    press();
    press();
    expect(status()).not.toBeNull();
    const changes: MutationRecord[] = [];
    const watcher = new MutationObserver((records) => changes.push(...records));
    watcher.observe(status()!, { childList: true, characterData: true, subtree: true });
    if (first) fireEvent.error(video());
    await rejectPlay('NotSupportedError');
    if (!first) fireEvent.error(video());
    expect(status()?.textContent).toBe(FAILED);
    changes.push(...watcher.takeRecords());
    watcher.disconnect();
    expect(changes).toHaveLength(1);
    expect(sources).toEqual([SRC]);
    press();
    expect(sources).toEqual([SRC, SRC]);
    expect(play).toHaveBeenCalledTimes(3);
    expect(status()?.textContent).toBe('');
  });

  it("Chromium's own pause inside a failure does not silence the line", async () => {
    mount();
    report(1);
    press();
    press();
    stub(HTMLMediaElement.prototype, 'error', { get: () => ({ code: 4 }) });
    // As logged there: error, rejection and pause come together, before React renders.
    await act(async () => {
      video().dispatchEvent(new Event('error'));
      plays[1].reject(new DOMException('', 'NotSupportedError'));
      paused = true;
      video().dispatchEvent(new Event('pause'));
    });
    expect(name()).toBe(PLAY);
    expect(status()?.textContent).toBe(FAILED);
  });

  it('a rejection or a first frame of an older command changes nothing after a newer press', async () => {
    mount();
    report(1);
    press();
    press();
    await rejectPlay('NotAllowedError', 0);
    presentFrame(frames[0]);
    expect(name()).toBe(PAUSE);
    expect(opacity()).toBe('opacity-0');
    press();
    press();
    await rejectPlay('NotSupportedError', 1);
    expect(name()).toBe(PAUSE);
    expect(status()).toHaveTextContent(/^$/);
    press();
    presentFrame(frames[2]);
    expect(name()).toBe(PLAY);
    expect(opacity()).toBe('opacity-0');
    expect(sources).toEqual([SRC]);
  });

  it('the error event without a press: Play in silence, no retry on scroll, a shown frame stays', () => {
    mount();
    report(1);
    presentFrame();
    fireEvent.error(video());
    expect(name()).toBe(PLAY);
    expect(status()).toHaveTextContent(/^$/);
    expect(opacity()).toBe('opacity-100');
    leaveAndReturn();
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('a failure after a press: the next press empties the line, hides the old frame and loads afresh', () => {
    mount();
    report(1);
    presentFrame();
    press();
    press();
    fireEvent.error(video());
    expect(status()?.textContent).toBe(FAILED);
    expect(opacity()).toBe('opacity-100');
    press();
    expect(status()?.textContent).toBe('');
    expect(opacity()).toBe('opacity-0');
    expect(sources).toEqual([SRC, SRC]);
    expect(play).toHaveBeenCalledTimes(3);
  });

  it('the line is one polite, atomic, hidden status after the caption row, empty from the server on', () => {
    const root = document.createElement('div');
    root.innerHTML = renderToString(<DroneLoop {...PROPS} />);
    const line = root.querySelector('[data-header-caption] + [data-loop-status]')!;
    expect(line).toHaveAttribute('role', 'status');
    expect(line).toHaveAttribute('aria-live', 'polite');
    expect(line).toHaveAttribute('aria-atomic', 'true');
    expect(line).toHaveClass('sr-only', { exact: true });
    expect(line.textContent).toBe('');
  });

  it('the line keeps its words under a gate until the next press, whatever scrolls by', () => {
    reduced = true;
    mount();
    report(1);
    press();
    fireEvent.error(video());
    leaveAndReturn();
    expect(name()).toBe(PLAY);
    expect(status()?.textContent).toBe(FAILED);
    expect(play).toHaveBeenCalledTimes(1);
  });
});

describe('DroneLoop: live settings, gates and the tab (P4, P5, S5)', () => {
  it('reduced motion switched on while playing: the poster, time 0, Play, and the focus stays', () => {
    mount();
    report(1);
    presentFrame();
    button().focus();
    time = 3;
    pause.mockClear();
    setReduced(true);
    expect(pause).toHaveBeenCalled();
    expect(time).toBe(0);
    expect(opacity()).toBe('opacity-0');
    expect(name()).toBe(PLAY);
    expect(document.activeElement).toBe(button());
  });

  it.each([
    ['on and off while playing', 1],
    ['on and off before anything was in view', 0],
  ])('reduced motion switched %s: Play, and nothing starts', (_case, ratio) => {
    mount();
    report(ratio);
    play.mockClear();
    setReduced(true);
    setReduced(false);
    expect(name()).toBe(PLAY);
    leaveAndReturn();
    expect(name()).toBe(PLAY);
    expect(play).not.toHaveBeenCalled();
  });

  it('reduced motion on at mount and then switched off: Play, and nothing starts', () => {
    reduced = true;
    mount();
    setReduced(false);
    report(1);
    expect(name()).toBe(PLAY);
    expect(play).not.toHaveBeenCalled();
  });

  it('a hidden tab pauses and resumes without a gate; with one it ends in Play', () => {
    const view = mount();
    report(1);
    setHidden(true);
    expect(paused).toBe(true);
    expect(name()).toBe(PAUSE);
    setHidden(false);
    expect(play).toHaveBeenCalledTimes(2);
    view.unmount();

    reduced = true;
    mount();
    report(1);
    press();
    expect(play).toHaveBeenCalledTimes(3);
    setHidden(true);
    expect(paused).toBe(true);
    expect(name()).toBe(PLAY);
    setHidden(false);
    expect(play).toHaveBeenCalledTimes(3);
    expect(name()).toBe(PLAY);
  });

  it("a hidden tab: the browser's own pause is not the visitor's, so the film resumes on return", () => {
    mount();
    report(1);
    presentFrame();
    setHidden(true);
    // Chromium also pauses a silent film of a hidden tab by itself.
    act(() => {
      paused = true;
      video().dispatchEvent(new Event('pause'));
    });
    expect(name()).toBe(PAUSE);
    setHidden(false);
    expect(play).toHaveBeenCalledTimes(2);
    expect(paused).toBe(false);
    expect(name()).toBe(PAUSE);
    expect(sources).toEqual([SRC]);
  });

  it('under a gate, a pressed loop that leaves view ends in Play and waits for another press', () => {
    reduced = true;
    mount();
    report(1);
    press();
    presentFrame();
    report(0);
    expect(paused).toBe(true);
    expect(name()).toBe(PLAY);
    expect(opacity()).toBe('opacity-100');
    report(1);
    expect(play).toHaveBeenCalledTimes(1);
    press();
    expect(play).toHaveBeenCalledTimes(2);
    expect(sources).toEqual([SRC]);
  });

  it('under a gate, a press made out of view survives the sliver on the way back', () => {
    reduced = true;
    mount();
    report(0);
    press();
    report(0.1);
    expect(name()).toBe(PAUSE);
    report(0.3);
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('a pause nobody here asked for shows Play, in silence', () => {
    mount();
    report(1);
    act(() => video().pause());
    expect(name()).toBe(PLAY);
    expect(status()).toHaveTextContent(/^$/);
  });

  it('five presses in a row end in the state of the fifth', () => {
    const view = mount();
    report(1);
    const before = button();
    for (let i = 0; i < 5; i += 1) press();
    expect(name()).toBe(PLAY);
    expect(paused).toBe(true);
    expect(button()).toBe(before);
    expect(sources).toEqual([SRC]);
    view.unmount();

    reduced = true;
    mount();
    report(1);
    for (let i = 0; i < 5; i += 1) press();
    expect(name()).toBe(PAUSE);
    expect(paused).toBe(false);
    expect(sources).toEqual([SRC, SRC]);
  });

  it('a press with a tenth of the box in view, after it was fully out, plays', () => {
    mount();
    report(0);
    report(0.1);
    press();
    expect(play).not.toHaveBeenCalled();
    press();
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('unmount: observer, media query and tab listeners go, and a late rejection changes nothing', async () => {
    const added = jest.spyOn(document, 'addEventListener');
    const removed = jest.spyOn(document, 'removeEventListener');
    const ofTab = (spy: { mock: { calls: unknown[][] } }) =>
      spy.mock.calls
        .filter(([type]) => type === 'visibilitychange')
        .map(([, listener]) => listener);
    const view = mount();
    report(1);
    expect(motionListeners.size).toBe(1);
    view.unmount();
    expect(observers.map((o) => o.disconnected)).toEqual([true]);
    expect(motionListeners.size).toBe(0);
    expect(ofTab(added)).toHaveLength(1);
    expect(ofTab(removed)).toEqual(ofTab(added));
    added.mockRestore();
    removed.mockRestore();
    // afterEach asserts that nothing was logged.
    await rejectPlay('NotAllowedError');
    presentFrame();
  });
});
