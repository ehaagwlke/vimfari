/* Vimium Lite — content script.
 * Plain IIFE, no modules, no dependencies. All UI is injected with inline styles only.
 * A single capture-phase keydown listener on window drives normal mode, link hints and find mode.
 */
(() => {
  'use strict';

  const api = typeof browser !== 'undefined' ? browser : chrome;

  const Z_MAX = 2147483647;            // top-most z-index for every injected element
  const HINT_CHARS = 'sadfjklewcmpgh'; // alphabet used for link hint codes
  const SEQ_TIMEOUT = 800;             // ms window for buffering a multi-key sequence
  const TOAST_MS = 1200;               // toast auto-remove delay
  const HINT_SELECTOR =
    'a[href], button, input:not([type="hidden"]), select, textarea, ' +
    'summary, [role="button"], [role="link"], [role="menuitem"], ' +
    '[role="menuitemcheckbox"], [role="menuitemradio"], [role="tab"], ' +
    '[role="option"], [role="treeitem"], [onclick], [tabindex]:not([tabindex="-1"])';

  // ------------------------------------------------------------------ state --
  // Keymap index: exact sequence -> action id, plus proper prefixes of every
  // sequence. Defaults are active from the start, the stored keymap replaces
  // them as soon as Vimfari.load() resolves.
  let lookup = Vimfari.buildLookup(Vimfari.defaultBindings());
  let buffer = '';      // keys typed so far in a multi-key sequence
  let bufferAt = 0;     // timestamp of the last buffered key
  let lastQuery = '';   // last find query, reused by n / N
  let hintMode = null;  // { newTab, overlay, hints: [{code, el, label}], typed }
  let findBar = null;   // container of the find input (null when closed)
  let findInput = null; // the find <input> itself
  let toastEl = null;
  let toastTimer = 0;

  // ---------------------------------------------------------------- helpers --
  /** Send a tab command to the background service worker. */
  function sendTab(action, extra) {
    try { api.runtime.sendMessage(Object.assign({ type: 'tab', action }, extra || {})); }
    catch (err) { /* extension context may be gone; ignore */ }
  }

  /** Reopen the most recently closed tab; the background answers { ok } and we toast when none is left. */
  function restoreTab() {
    try {
      const p = api.runtime.sendMessage({ type: 'tab', action: 'restore' });
      if (p && typeof p.then === 'function') p.then((r) => { if (r && r.ok === false) showToast('No closed tabs'); }, () => {});
    } catch (err) { /* extension context may be gone; ignore */ }
  }

  /** True for elements that should swallow normal-mode keys. */
  function isEditable(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
  }

  // -------------------------------------------------------------- scrolling --
  // Single page apps usually put html/body at height:100%; overflow:hidden and scroll an
  // inner element, so window.scrollBy/window.scrollTo (which only drive the viewport
  // scroller) have no effect there. Resolve the real scroll container on every keypress,
  // because SPAs mount and swap containers while the page stays loaded.

  /** True when an overflow value makes an element a scroll container. */
  function isScrollOverflow(v) { return v === 'auto' || v === 'scroll' || v === 'overlay'; }

  /** True when el is an in-flow element that has vertical scroll range left. */
  function isScrollableEl(el) {
    if (!el || el.nodeType !== 1 || el === document.documentElement) return false;
    const cs = window.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    if (!isScrollOverflow(cs.overflowY)) return false;
    return el.scrollHeight - el.clientHeight > 1;
  }

  /** True when el is scrollable and covers enough of the viewport to be the page scroller. */
  function isPageScroller(el) {
    if (!isScrollableEl(el)) return false;
    const r = el.getBoundingClientRect();
    const visibleH = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
    const visibleW = Math.min(r.right, window.innerWidth) - Math.max(r.left, 0);
    return visibleH >= window.innerHeight * 0.3 && visibleW >= window.innerWidth * 0.2;
  }

  /**
   * The scrolling target: the document while it still has scroll range, otherwise an inner
   * scroll container - the one under the viewport center, else the largest visible one.
   * Returns null when the page has nothing left to scroll.
   */
  function scrollTarget() {
    const root = document.scrollingElement || document.documentElement;
    if (root && root.scrollHeight - root.clientHeight > 1) return { el: null };

    const vw = window.innerWidth, vh = window.innerHeight;
    let node = document.elementFromPoint(vw / 2, vh / 2);
    while (node && node !== document.documentElement) {
      if (isPageScroller(node)) return { el: node };
      node = node.parentElement;
    }

    let best = null, bestArea = 0;
    for (const el of document.querySelectorAll('body *')) {
      if (!isPageScroller(el)) continue;
      const r = el.getBoundingClientRect();
      const area = Math.min(r.width, vw) * Math.min(r.height, vh);
      if (area > bestArea) { best = el; bestArea = area; }
    }
    return best ? { el: best } : null;
  }

  /** Visible height of the current scrolling target, used for half page steps. */
  function scrollTargetHeight(target) {
    return target && target.el ? target.el.clientHeight : window.innerHeight;
  }

  /** Instant (non-smooth) scrolling, overriding any CSS scroll-behavior. */
  function scrollByInstant(dy) {
    const target = scrollTarget();
    if (!target) return;
    if (!target.el) {
      try { window.scrollBy({ left: 0, top: dy, behavior: 'instant' }); }
      catch (err) { window.scrollBy(0, dy); }
      return;
    }
    try { target.el.scrollBy({ left: 0, top: dy, behavior: 'instant' }); }
    catch (err) { target.el.scrollTop += dy; }
  }

  /** Jump to the top or the bottom of whatever currently scrolls. */
  function scrollToEdge(edge) {
    const target = scrollTarget();
    if (!target) return;
    const top = edge === 'bottom' ? (target.el ? target.el.scrollHeight : document.documentElement.scrollHeight) : 0;
    if (!target.el) {
      try { window.scrollTo({ left: window.scrollX, top, behavior: 'instant' }); }
      catch (err) { window.scrollTo(window.scrollX, top); }
      return;
    }
    const y = edge === 'bottom' ? top - target.el.scrollTop : -target.el.scrollTop;
    try { target.el.scrollBy({ left: 0, top: y, behavior: 'instant' }); }
    catch (err) { target.el.scrollTop = top; }
  }

  /** Scroll by a fraction of the visible page height (positive = down). */
  function scrollByPage(fraction) {
    scrollByInstant(fraction * scrollTargetHeight(scrollTarget()));
  }

  /** Small transient toast at the bottom center; auto-removes after TOAST_MS. */
  function showToast(text) {
    if (toastEl) toastEl.remove();
    clearTimeout(toastTimer);
    const t = document.createElement('div');
    t.textContent = text;
    t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:' + Z_MAX + ';background:#222;color:#fff;font:13px/1.4 monospace;padding:6px 12px;border-radius:4px;box-shadow:0 2px 8px rgba(0,0,0,0.35);pointer-events:none;white-space:nowrap;';
    (document.body || document.documentElement).appendChild(t);
    toastEl = t;
    toastTimer = setTimeout(() => { if (toastEl === t) toastEl = null; t.remove(); }, TOAST_MS);
  }

  // --------------------------------------------------------------- copy URL --
  function copyUrl() {
    const url = location.href;
    const done = () => showToast('URL copied');
    // Fallback: hidden textarea + document.execCommand('copy').
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;padding:0;border:0;margin:0;';
        (document.body || document.documentElement).appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, url.length);
        document.execCommand('copy');
        ta.remove();
      } catch (err) { /* nothing else we can do */ }
      done();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, fallback);
    } else fallback();
  }

  // ------------------------------------------------------------- find mode --
  function closeFindBar() {
    if (findBar) findBar.remove();
    findBar = null; findInput = null;
  }

  function openFindBar() {
    if (findBar) { findInput.focus(); findInput.select(); return; }

    const bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:' + Z_MAX + ';display:flex;align-items:center;gap:6px;background:#1e1e1e;color:#fff;font:13px/1.4 monospace;padding:6px 8px;border-radius:4px;box-shadow:0 2px 10px rgba(0,0,0,0.4);';

    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = 'Find in page';
    input.setAttribute('spellcheck', 'false');
    input.style.cssText = 'width:180px;background:#111;color:#fff;border:1px solid #555;border-radius:3px;font:13px/1.4 monospace;padding:2px 5px;outline:none;';

    // Key events inside the bar must not reach page handlers.
    input.addEventListener('keydown', (ev) => {
      ev.stopPropagation();
      if (ev.isComposing) return;
      if (ev.key === 'Enter') {
        ev.preventDefault();
        const q = input.value;
        closeFindBar(); // close first so the match stays selected
        if (q) { lastQuery = q; try { window.find(q, false, false, true); } catch (err) { /* ignore */ } }
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        closeFindBar();
      }
    });
    // Defensive: also swallow the remaining key events for the page.
    ['keyup', 'keypress'].forEach((type) => input.addEventListener(type, (ev) => ev.stopPropagation()));

    bar.appendChild(input);
    (document.body || document.documentElement).appendChild(bar);
    findBar = bar;
    findInput = input;
    input.focus();
  }

  // ------------------------------------------------------------ link hints --
  /**
   * Where the hint label for `el` should go: the first visible point down its left edge (or its
   * centre), or null when something else (sticky header, modal, menu) covers it completely.
   * "Visible" means elementFromPoint returns the element itself or one of its descendants.
   */
  function anchorOf(el, rect) {
    const maxX = window.innerWidth - 1, maxY = window.innerHeight - 1;
    const hits = (px, py) => {
      const hit = document.elementFromPoint(Math.min(maxX, Math.max(0, px)), Math.min(maxY, Math.max(0, py)));
      return !!hit && (hit === el || el.contains(hit));
    };
    const x = rect.left + Math.min(4, rect.width / 2);
    const inset = Math.min(4, rect.height / 2);
    for (let dy = inset, n = 0; dy < rect.height && n < 14; dy += 6, n++) {
      if (hits(x, rect.top + dy)) return { left: rect.left, top: rect.top + dy - inset };
    }
    if (hits(rect.left + rect.width / 2, rect.top + rect.height / 2)) {
      return { left: rect.left, top: rect.top + Math.max(0, rect.height / 2 - 8) };
    }
    return null;
  }

  /**
   * Collect visible, in-viewport clickable elements along with their rects.
   * Real controls come from HINT_SELECTOR; framework-bound nav items (Vue @click, React onClick)
   * leave no href and no onclick attribute, so they are picked up from cursor:pointer instead.
   */
  function collectTargets() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const out = [];
    let nodes;
    try { nodes = document.querySelectorAll(HINT_SELECTOR); } catch (err) { nodes = []; }

    const visibleRect = (el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;  // zero-size => invisible
      if (rect.bottom <= 0 || rect.right <= 0 || rect.top >= vh || rect.left >= vw) return null;
      const cs = window.getComputedStyle(el);
      if (!cs || cs.visibility === 'hidden' || cs.visibility === 'collapse' || cs.display === 'none') return null;
      return { rect, cs };
    };

    const base = new Set();
    for (const el of nodes) {
      if (el.disabled) continue;                          // skip disabled controls
      const vis = visibleRect(el);
      if (!vis) continue;
      const anchor = anchorOf(el, vis.rect);
      if (!anchor) continue;                              // covered by something else
      base.add(el);
      out.push({ el, rect: vis.rect, anchor });
    }

    // Wrappers that hold a real control never get their own label; the control inside does.
    const wrapsBase = new Set();
    for (const el of base) {
      for (let anc = el.parentElement; anc && anc !== document.body; anc = anc.parentElement) wrapsBase.add(anc);
    }

    const derived = new Set();
    let all = [];
    try { all = document.querySelectorAll('body *'); } catch (err) { all = []; }
    for (const el of all) {
      if (base.has(el) || derived.has(el) || wrapsBase.has(el)) continue;
      if (el.namespaceURI !== 'http://www.w3.org/1999/xhtml') continue;  // skip SVG internals
      const vis = visibleRect(el);
      if (!vis) continue;
      if (vis.cs.pointerEvents === 'none' || vis.cs.cursor !== 'pointer') continue;
      let nested = false;                                 // a clickable ancestor owns the label
      for (let anc = el.parentElement; anc && anc !== document.body; anc = anc.parentElement) {
        if (base.has(anc) || derived.has(anc)) { nested = true; break; }
      }
      if (nested) continue;
      const anchor = anchorOf(el, vis.rect);
      if (!anchor) continue;                              // covered by something else
      derived.add(el);
      out.push({ el, rect: vis.rect, anchor });
    }
    return out;
  }

  /** Fixed-length hint codes: minimal length L with HINT_CHARS.length ** L >= count. */
  function hintCodes(count) {
    const base = HINT_CHARS.length;
    let len = 1;
    while (Math.pow(base, len) < count) len++;
    const codes = [];
    for (let i = 0; i < count; i++) {
      let idx = i, code = '';
      for (let j = 0; j < len; j++) { code = HINT_CHARS[idx % base] + code; idx = Math.floor(idx / base); }
      codes.push(code);
    }
    return codes;
  }

  function exitHints() {
    if (!hintMode) return;
    window.removeEventListener('scroll', onHintViewChange, true);
    window.removeEventListener('resize', onHintViewChange, true);
    clearTimeout(hintMode.settle);
    hintMode.overlay.remove(); hintMode = null;
  }

  /** Labels are position:fixed, so re-anchor them to their elements after the page scrolls or resizes. */
  function placeHints() {
    if (!hintMode) return;
    hintMode.frame = 0;
    const vw = window.innerWidth, vh = window.innerHeight;
    for (const h of hintMode.hints) {
      const r = h.el.getBoundingClientRect();
      const inView = r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < vh && r.left < vw;
      const a = inView ? anchorOf(h.el, r) : null;
      h.label.style.visibility = a ? 'visible' : 'hidden';
      if (a) { h.label.style.left = Math.max(0, a.left) + 'px'; h.label.style.top = Math.max(0, a.top) + 'px'; }
    }
  }

  function onHintViewChange() {
    if (!hintMode) return;
    if (!hintMode.frame) hintMode.frame = window.requestAnimationFrame(placeHints);
    // Once scrolling settles, label what is on screen now (unless a code is half typed).
    clearTimeout(hintMode.settle);
    hintMode.settle = setTimeout(() => { if (hintMode && !hintMode.typed) startHints(hintMode.newTab); }, 180);
  }

  /** Hide labels whose code no longer starts with the typed prefix. */
  function refreshHints() {
    if (!hintMode) return;
    for (const h of hintMode.hints) h.label.style.display = h.code.indexOf(hintMode.typed) === 0 ? 'block' : 'none';
  }

  /** Activate a chosen hint: f => focus/click, F or Shift+code => new background tab / click. */
  function activateHint(h, openNewTab) {
    const el = h.el, newTab = !!openNewTab || hintMode.newTab;
    exitHints();
    if (newTab) {
      if (el.tagName === 'A' && el.href) sendTab('newtab', { url: el.href });
      else el.click();
      return;
    }
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') el.focus();
    else el.click();
  }

  function startHints(newTab) {
    exitHints();
    const targets = collectTargets();
    if (!targets.length) { showToast('No links'); return; }

    const codes = hintCodes(targets.length);
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;margin:0;padding:0;pointer-events:none;z-index:' + Z_MAX + ';';

    const hints = [];
    targets.forEach(({ el, anchor }, i) => {
      const label = document.createElement('div');
      label.textContent = newTab ? codes[i].toUpperCase() : codes[i];
      label.style.cssText = 'position:fixed;z-index:' + Z_MAX + ';background:#ffff00;color:#000;font:bold 12px/1.2 monospace;padding:1px 3px;border-radius:2px;box-shadow:0 1px 2px rgba(0,0,0,0.4);pointer-events:none;white-space:nowrap;';
      label.style.left = Math.max(0, anchor.left) + 'px';
      label.style.top = Math.max(0, anchor.top) + 'px';
      overlay.appendChild(label);
      hints.push({ code: codes[i], el, label });
    });

    document.documentElement.appendChild(overlay);
    hintMode = { newTab: !!newTab, overlay, hints, typed: '', shift: false, frame: 0 };
    window.addEventListener('scroll', onHintViewChange, true);  // capture: also inner scrollers
    window.addEventListener('resize', onHintViewChange, true);
    refreshHints();
  }

  /** Returns true when the key was consumed by hint mode. */
  function handleHintKey(e) {
    const key = e.key;
    if (key === 'Escape') { exitHints(); buffer = ''; return true; }
    if (key === 'Backspace') {
      if (hintMode.typed) { hintMode.typed = hintMode.typed.slice(0, -1); refreshHints(); }
      return true;
    }
    // Any single letter extends the prefix (case-insensitive: Shift may still be held after F).
    // Typing a letter with Shift held (an uppercase key) opens the link in a new background tab.
    if (key.length === 1 && /[a-z]/i.test(key)) {
      if (key !== key.toLowerCase()) hintMode.shift = true;
      hintMode.typed += key.toLowerCase();
      const matches = hintMode.hints.filter((h) => h.code.indexOf(hintMode.typed) === 0);
      if (!matches.length) { hintMode.typed = hintMode.typed.slice(0, -1); return true; } // dead end
      refreshHints();
      if (matches.length === 1 && matches[0].code === hintMode.typed) activateHint(matches[0], hintMode.newTab || hintMode.shift);
      return true;
    }
    return false;
  }

  // ------------------------------------------------------------ focus input --
  const INPUT_SELECTOR =
    'input:not([type]), input[type="text"], input[type="search"], input[type="email"], ' +
    'input[type="url"], input[type="tel"], input[type="password"], input[type="number"], ' +
    'textarea, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]';

  /**
   * Focus the first usable text field. Fields that are enabled, editable, visible and at least
   * partly inside the viewport without being covered are preferred; otherwise every visible
   * field in document order is used. (Tab moves on to the next field; while a field has focus
   * Vimfari ignores keys, so there is no "press again" to cycle.)
   */
  function focusInput() {
    let nodes;
    try { nodes = document.querySelectorAll(INPUT_SELECTOR); } catch (err) { nodes = []; }

    const vw = window.innerWidth, vh = window.innerHeight;
    const usable = [];
    for (const el of nodes) {
      if (el.disabled || el.readOnly) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;   // zero-size => invisible
      const cs = window.getComputedStyle(el);
      if (!cs || cs.visibility === 'hidden' || cs.visibility === 'collapse' || cs.display === 'none') continue;
      const inView = rect.bottom > 0 && rect.right > 0 && rect.top < vh && rect.left < vw;
      usable.push({ el, rect, inView });
    }
    if (!usable.length) { showToast('No inputs'); return; }

    let list = usable.filter((c) => c.inView && anchorOf(c.el, c.rect));
    if (!list.length) list = usable;                       // nothing on screen: fall back

    const el = list[0].el;
    el.focus();                                            // let the browser scroll it into view

    if (el.isContentEditable) {
      try {
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);                             // caret at the very end
        const sel = window.getSelection();
        if (sel) { sel.removeAllRanges(); sel.addRange(range); }
      } catch (err) { /* ignore */ }
    } else if (typeof el.value === 'string') {
      try {
        const n = el.value.length;
        el.setSelectionRange(n, n);                        // caret at the end
      } catch (err) { /* some input types throw here */ }
    }
  }

  // ------------------------------------------------------------- normal mode --
  // What each keymap action does, keyed by the action ids in Vimfari.ACTIONS.
  const ACTIONS_IMPL = {
    scrollDown: () => scrollByInstant(60),
    scrollUp: () => scrollByInstant(-60),
    halfPageDown: () => scrollByPage(0.5),
    halfPageUp: () => scrollByPage(-0.5),
    scrollTop: () => scrollToEdge('top'),
    scrollBottom: () => scrollToEdge('bottom'),
    back: () => history.back(),
    forward: () => history.forward(),
    prevTab: () => sendTab('prev'),
    nextTab: () => sendTab('next'),
    closeTab: () => sendTab('close'),
    restoreTab: () => restoreTab(),
    hints: () => startHints(false),
    hintsNewTab: () => startHints(true),
    find: () => openFindBar(),
    findNext: () => { if (lastQuery) { try { window.find(lastQuery, false, false, true); } catch (err) { /* ignore */ } } },
    findPrev: () => { if (lastQuery) { try { window.find(lastQuery, false, true, true); } catch (err) { /* ignore */ } } },
    copyUrl: () => copyUrl(),
    reload: () => location.reload(),
    focusInput: () => focusInput()
  };

  /** Run a bound action id; an id with no implementation is still consumed. */
  function runAction(id) {
    const fn = ACTIONS_IMPL[id];
    if (fn) fn();
  }

  /** Returns true when the key was handled (caller prevents default + propagation). */
  function handleNormalKey(e) {
    const key = e.key, now = Date.now();
    if (key === 'Escape') { buffer = ''; return true; } // Escape drops any pending chord
    if (key.length !== 1) return false;                 // non-printable keys belong to the page
    if (now - bufferAt > SEQ_TIMEOUT) buffer = '';      // stale chord start

    const candidate = buffer + key;
    if (lookup.exact.has(candidate)) { buffer = ''; runAction(lookup.exact.get(candidate)); return true; }
    if (lookup.prefixes.has(candidate)) { buffer = candidate; bufferAt = now; return true; }

    // The buffered chord went nowhere: give the bare key a chance of its own.
    buffer = '';
    if (lookup.exact.has(key)) { runAction(lookup.exact.get(key)); return true; }
    if (lookup.prefixes.has(key)) { buffer = key; bufferAt = now; return true; }
    return false; // unbound key: let the page see it
  }

  // ---------------------------------------------------------- key dispatcher --
  function onKeydown(e) {
    if (e.isComposing) return;                       // never fight IME input
    if (e.ctrlKey || e.metaKey || e.altKey) return;  // leave browser shortcuts alone
    if (findInput && e.target === findInput) return; // the find input owns its own keys
    if (hintMode) {
      if (handleHintKey(e)) { e.preventDefault(); e.stopPropagation(); }
      return;
    }

    // IGNORE rule: editable targets (or an editable activeElement) keep their keys,
    // except Escape, which blurs them.
    if (isEditable(e.target) || isEditable(document.activeElement)) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (isEditable(document.activeElement)) document.activeElement.blur();
        else if (e.target && typeof e.target.blur === 'function') e.target.blur();
      }
      return;
    }

    if (handleNormalKey(e)) { e.preventDefault(); e.stopPropagation(); }
  }

  // ------------------------------------------------------------ keymap load --
  Vimfari.load().then((b) => { lookup = Vimfari.buildLookup(b); buffer = ''; });
  Vimfari.onChange((b) => { lookup = Vimfari.buildLookup(b); buffer = ''; });

  window.addEventListener('keydown', onKeydown, true);
})();
