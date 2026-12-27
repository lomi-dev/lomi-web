/**
 * Redraws the wordmark as a grid of small squircles, the shape of the Signal over its "i".
 * They rest in dark grey, brighten around the pointer and pass one quiet wave when they enter
 * the view. Without a script, or with forced colours, the plain SVG stays.
 */
export function initSignalMark(root: HTMLElement): void {
  const svg = root.querySelector('svg');
  if (!svg || matchMedia('(forced-colors: active)').matches) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const columns = 65; // makes every stem five cells wide
  const image = new Image();
  image.onload = () => {
    const rows = Math.round(columns * image.height / image.width);
    const probe = document.createElement('canvas');
    probe.width = columns * 8; probe.height = rows * 8;
    const ink = probe.getContext('2d', { willReadFrequently: true });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!ink || !context) return;
    ink.drawImage(image, 0, 0, probe.width, probe.height);
    const { data } = ink.getImageData(0, 0, probe.width, probe.height);
    const cells: { x: number; y: number; signal: boolean; glow: number }[] = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
      let alpha = 0, green = 0, blue = 0;
      for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) {
        const at = ((y * 8 + v) * probe.width + x * 8 + u) * 4;
        alpha += data[at + 3]; green += data[at + 1]; blue += data[at + 2];
      }
      if (alpha > 32 * 255) cells.push({ x, y, signal: green - blue > alpha * .4, glow: 0 });
    }

    let cell = 0, frame = 0, wave = Infinity, last = 0;
    let pointer: { x: number; y: number } | null = null;
    const draw = () => {
      const ratio = canvas.width / (columns * cell);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, columns * cell, rows * cell);
      const size = cell * .7, offset = (cell - size) / 2;
      for (const { x, y, signal, glow } of cells) {
        const grey = 42 + glow * 203;
        context.fillStyle = signal ? '#b9f500' : `rgb(${grey} ${grey} ${grey})`;
        context.beginPath();
        context.roundRect(x * cell + offset, y * cell + offset, size, size, size * .3);
        context.fill();
      }
    };
    const tick = (now: number) => {
      const step = Math.min(now - last, 50); last = now;
      wave += step * .05;
      let busy = wave < columns + 14;
      for (const c of cells) {
        const near = pointer ? Math.max(0, 1 - Math.hypot(c.x + .5 - pointer.x, c.y + .5 - pointer.y) / 9) : 0;
        const crest = Math.max(0, 1 - Math.abs(c.x + c.y * .35 - wave) / 7) * .55;
        const goal = Math.max(near ** 1.4, crest);
        c.glow += (goal - c.glow) * Math.min(1, step / (goal > c.glow ? 70 : 420));
        if (Math.abs(goal - c.glow) > .004) busy = true;
      }
      draw();
      frame = busy ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };
    const resize = () => {
      if (!root.clientWidth) return;
      cell = root.clientWidth / columns;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(columns * cell * ratio); canvas.height = Math.round(rows * cell * ratio);
      canvas.style.width = `${columns * cell}px`; canvas.style.height = `${rows * cell}px`;
      draw();
    };
    root.append(canvas);
    new ResizeObserver(resize).observe(root);
    resize();
    root.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch' || still.matches) return;
      const box = canvas.getBoundingClientRect();
      pointer = { x: (event.clientX - box.left) / cell, y: (event.clientY - box.top) / cell };
      wake();
    });
    root.addEventListener('pointerleave', () => { pointer = null; wake(); });
    if (still.matches) return;
    new IntersectionObserver(([entry], observer) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      wave = -10; wake();
    }, { threshold: .6 }).observe(root);
  };
  const source = svg.cloneNode(true) as SVGElement;
  source.setAttribute('style', 'color:#fff');
  // An SVG image without a size has none in Firefox.
  const [, , width, height] = svg.getAttribute('viewBox')!.split(' ');
  source.setAttribute('width', width); source.setAttribute('height', height);
  image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(source))}`;
}
