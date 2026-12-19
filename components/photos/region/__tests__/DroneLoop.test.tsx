/**
 * The drone loop's island (19-05; VIDEO-01, D-06, D-07, D-08; 19-UI-SPEC
 * Contracts 1 and 2). The rows are the approved state table and transitions:
 * the slot starts in S0 (server), the loop plays once enough of it is in view,
 * a press stops it for the page view, and behind a gate it waits for a press.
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
let motionListeners: Set<() => void>;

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

const mount = () => render(<DroneLoop {...PROPS} />);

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
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  restore.push(() => {
    const calls = consoleError.mock.calls;
    consoleError.mockRestore();
    expect(calls).toEqual([]);
  });
});

afterEach(() => {
  // The last one asserts, so every restore runs first.
  const [last, ...others] = restore.reverse();
  others.forEach((undo) => undo());
  last();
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
