// Runs in the page next to the app: turns its live DOM into markup for the site and into patches between two moments.
window.capture = (() => {
  const blocks = { '▘': 1, '▝': 2, '▖': 4, '▗': 8, '▀': 3, '▄': 12, '▌': 5, '▐': 10, '▛': 7, '▜': 11, '▙': 13, '▟': 14, '▞': 6, '▚': 9, '█': 15 };
  const corners = [[0, 0], [1, 0], [0, 1], [1, 1]], blockRun = new RegExp(`([${Object.keys(blocks).join('')}]+)`);
  const keep = new Set(['class', 'style', 'type', 'value', 'placeholder', 'src', 'checked', 'disabled', 'hidden', 'rows', 'width', 'height']);
  const assets = {};
  let selectors = [], attributes = new Set(), classes = new Set(), previous = null;

  const assetUrl = /(?:http:\/\/127\.0\.0\.1:\d+)?\/src\/[^"')\s&]+\.svg(?:\?[^"')\s&]*)?/g;
  const withAssets = (text) => text.replace(assetUrl, (url) => assets[url] ?? url);
  const states = (selector) => selector.replace(/:focus-visible|:focus-within|:focus/g, (state) => `[data-${state.slice(1)}]`).replace(/:(hover|active)\b/g, '[data-never]');

  /** A copy of the page without what a picture of it does not need. */
  function copy(node, doc) {
    if (node.nodeType === 3) return doc.createTextNode(node.data);
    if (node.nodeType !== 1 || node.matches('head, script, style, link, iframe, .xterm-helpers, .xterm-accessibility, vite-error-overlay')) return null;
    const svg = node.namespaceURI !== 'http://www.w3.org/1999/xhtml';
    const element = doc.createElementNS(node.namespaceURI, node.localName);
    for (const { name, value } of node.attributes) if (svg ? !/^(aria-|role|id$)/.test(name) : keep.has(name) || attributes.has(name)) element.setAttribute(name, name === 'src' || name === 'style' ? withAssets(value) : value);
    if (node.id === 'root') element.id = 'root';
    if (node === document.activeElement) { element.setAttribute('data-focus', ''); if (node.matches(':focus-visible')) element.setAttribute('data-focus-visible', ''); }
    if (node.contains(document.activeElement) && document.activeElement !== document.body) element.setAttribute('data-focus-within', '');
    // A pane scales the font of a terminal another device has sized; app.css knows only the normal size.
    if (node.matches('.xterm-rows')) element.style.fontSize = getComputedStyle(node).fontSize;
    if (node.localName === 'input') { if (/checkbox|radio/.test(node.type)) element.toggleAttribute('checked', node.checked); else element.setAttribute('value', node.value); }
    if (node.scrollTop > 0) element.setAttribute('data-scroll', Math.round(node.scrollTop));
    // A canvas has no markup of its own (the editor's minimap), so its picture goes along as a background.
    if (node.localName === 'canvas' && node.width && node.height) element.style.background = `url(${node.toDataURL('image/webp')}) 0 0 / 100% 100%`;
    if (node.localName === 'textarea') { element.textContent = node.value; return element; }
    for (const child of node.childNodes) { const clone = copy(child, doc); if (clone) element.append(clone); }
    if (node.matches('.browser-viewport') && window.demo.page) element.innerHTML = window.demo.page;
    return element;
  }
  /** The accelerated terminal draws block characters edge to edge; text cannot, so a run of them becomes one shape of filled quarters. */
  function drawBlocks(root, doc) {
    for (const span of root.querySelectorAll('.xterm-rows span')) {
      if (span.children.length || !blockRun.test(span.textContent)) continue;
      span.replaceChildren(...span.textContent.split(blockRun).filter(Boolean).map((text) => {
        if (!blocks[text[0]]) return doc.createTextNode(text);
        const run = doc.createElement('i');
        run.className = 'lomi-block';
        const path = [...text].flatMap((character, x) => corners.map(([left, top], index) => (blocks[character] & (1 << index) ? `M${x * 2 + left} ${top}h1v1h-1z` : ''))).join('');
        run.innerHTML = `${text}<svg viewBox="0 0 ${text.length * 2} 2" preserveAspectRatio="none"><path d="${path}"/></svg>`;
        return run;
      }));
    }
  }
  /** html, body and #root become plain wrappers; app class names get a prefix so none meets a class of the site. */
  function rename(node, doc) {
    if (node.nodeType === 3) return node.cloneNode();
    const wrapper = node.localName === 'html' ? 'lomi-app' : node.localName === 'body' ? 'lomi-body' : node.id === 'root' ? 'lomi-root' : '';
    const element = node.localName === 'html' || node.localName === 'body' ? doc.createElement('div') : doc.createElementNS(node.namespaceURI, node.localName);
    for (const { name, value } of node.attributes) if (name !== 'class' && name !== 'id') element.setAttribute(name, value);
    const names = [...node.classList].filter((name) => name === 'lomi-block' || classes.has(name)).map((name) => (name === 'lomi-block' ? name : `a-${name.replace(/^xterm-dom-renderer-owner-\d+$/, 'xterm-owner')}`));
    if (wrapper) names.unshift(wrapper);
    if (names.length) element.setAttribute('class', names.join(' '));
    for (const child of node.childNodes) element.append(rename(child, doc));
    return element;
  }
  const same = (a, b) => a.isEqualNode(b);
  function diff(a, b, path, ops) {
    if (a.nodeType === 3) { if (a.data !== b.data) ops.push(['t', path, b.data]); return; }
    for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) ops.push(['a', path, name, null]);
    for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) ops.push(['a', path, name, value]);
    const from = [...a.childNodes], to = [...b.childNodes];
    const alike = (x, y) => x.nodeName === y.nodeName && (x.nodeType === 3 || (x.getAttribute('class') ?? '').split(' ')[0] === (y.getAttribute('class') ?? '').split(' ')[0]);
    if (from.length === to.length && from.every((node, index) => alike(node, to[index]))) { from.forEach((node, index) => { if (!same(node, to[index])) diff(node, to[index], [...path, index], ops); }); return; }
    let start = 0, end = 0;
    while (start < from.length && start < to.length && same(from[start], to[start])) start++;
    while (end < from.length - start && end < to.length - start && same(from[from.length - 1 - end], to[to.length - 1 - end])) end++;
    const middle = to.slice(start, to.length - end);
    ops.push(['s', path, start, from.length - end - start, middle.map((node) => (node.nodeType === 3 ? node.data.replace(/&/g, '&amp;').replace(/</g, '&lt;') : node.outerHTML)).join('')]);
  }
  return {
    styles(options) {
      selectors = options.selectors.map((selector, index) => ({ index, test: states(selector).replace(/::[\w-]+(\([^)]*\))?|:(before|after)\b/g, '') || '*' }));
      attributes = new Set(options.attributes); classes = new Set(options.classes);
    },
    /** The change since the last call, plus the CSS selectors that matched for the first time. */
    async snap() {
      for (const [url] of document.documentElement.outerHTML.matchAll(assetUrl)) assets[url] ??= `data:image/svg+xml,${encodeURIComponent((await (await fetch(url.split('?')[0], { headers: { accept: 'image/svg+xml' } })).text()).trim()).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%22/g, "'")}`;
      const doc = document.implementation.createHTMLDocument();
      const page = copy(document.documentElement, doc);
      drawBlocks(page, doc);
      page.normalize();
      doc.replaceChild(page, doc.documentElement);
      const matched = [];
      selectors = selectors.filter(({ index, test }) => { let hit = false; try { hit = Boolean(doc.querySelector(test)); } catch { /* not a selector of this browser */ } if (hit) matched.push(index); return !hit; });
      const next = rename(page, doc);
      const ops = [];
      if (previous) diff(previous, next, [], ops);
      const html = previous ? null : next.outerHTML;
      previous = next;
      return { html, ops, matched };
    },
    current: () => previous.outerHTML,
  };
})();
