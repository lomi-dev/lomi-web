import { applyOps, type Recording } from './app-window';

const recordings = new Map<string, Promise<Recording>>();
/** Loads a recorded window once; a failed load is tried again next time. */
export function loadRecording(src: string): Promise<Recording> {
  let recording = recordings.get(src);
  if (!recording) {
    recording = fetch(src).then((response) => { if (!response.ok) throw new Error(`${response.status} ${src}`); return response.json(); });
    recordings.set(src, recording);
    recording.catch(() => recordings.delete(src));
  }
  return recording;
}

/**
 * Plays a scene once: the recorded app window inside it, plus elements on the same clock.
 * `data-at` (ms) shows an element, `data-until` hides it again, `data-type` types its text.
 * The scene runs only while visible; its button pauses and replays it. A `scene:open` event
 * with a recording's address shows another window.
 */
export function initScene(root: HTMLElement): void {
  const button = root.querySelector<HTMLButtonElement>('[data-scene-toggle]');
  const view = root.querySelector<HTMLElement>('[data-recording-src]');
  const still = !root.hasAttribute('data-scene-ready');
  if (still) button?.remove();

  const speed = 26; // ms per typed character
  const cues = still ? [] : [...root.querySelectorAll<HTMLElement>('[data-at]')].map((element) => {
    const text = element.dataset.type === undefined ? '' : element.textContent ?? '';
    if (text) element.innerHTML = '<span></span><span class="type-rest"></span>';
    return { element, text, at: Number(element.dataset.at), until: Number(element.dataset.until ?? Infinity) };
  });
  const cueEnd = Math.max(0, ...cues.map((cue) => (cue.until < Infinity ? cue.until : cue.at) + cue.text.length * speed));
  let recording: Recording | undefined, next = 0, end = Infinity;
  let time = 0, last = 0, frame = 0, visible = false, paused = false;

  const paint = () => {
    while (recording && next < recording.frames.length && recording.frames[next][0] <= time) applyOps(view!.firstElementChild!, recording.frames[next++][1]);
    for (const { element, text, at, until } of cues) {
      element.toggleAttribute('data-on', time >= at && time < until);
      if (!text) continue;
      const count = Math.min(text.length, Math.max(0, Math.floor((time - at) / speed)));
      if (element.firstElementChild!.textContent!.length === count) continue;
      element.firstElementChild!.textContent = text.slice(0, count);
      element.lastElementChild!.textContent = text.slice(count);
    }
  };
  const label = () => {
    const state = time >= end ? 'replay' : paused ? 'play' : 'pause';
    if (!button || button.dataset.state === state) return;
    button.dataset.state = state;
    button.setAttribute('aria-label', { replay: 'Replay the demo', play: 'Play the demo', pause: 'Pause the demo' }[state]);
  };
  const tick = (now: number) => {
    time += Math.min(now - last, 100) * 1.3;
    last = now;
    paint(); label();
    frame = visible && !paused && time < end ? requestAnimationFrame(tick) : 0;
  };
  const run = () => { label(); if (!frame && recording && visible && !paused && time < end) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  const restart = () => {
    time = still ? Infinity : 0; next = 0; paused = false;
    view!.innerHTML = recording!.first;
    paint(); run();
  };
  let wanted = '';
  const open = async (src: string) => {
    wanted = src;
    try {
      const loaded = await loadRecording(src);
      if (wanted !== src) return;
      recording = loaded;
      end = Math.max(cueEnd, loaded.frames.at(-1)?.[0] ?? 0) + 400;
      root.setAttribute('data-scene-playing', '');
      restart();
    } catch {
      // The server sent the finished window, so it stays.
      root.removeAttribute('data-scene-ready');
      button?.remove();
    }
  };

  root.addEventListener('scene:open', (event) => void open((event as CustomEvent<string>).detail));
  button?.addEventListener('click', () => {
    if (time >= end) { restart(); return; }
    paused = !paused;
    run();
  });
  if (still) return;
  cues.filter((cue) => cue.text).forEach((cue) => { cue.element.lastElementChild!.textContent = cue.text; });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }, { threshold: .2 }).observe(root);
  // Load shortly before the window scrolls into view.
  const near = new IntersectionObserver(([entry]) => { if (entry.isIntersecting && !wanted) { near.disconnect(); void open(view!.dataset.recordingSrc!); } }, { rootMargin: '600px' });
  near.observe(root);
}
