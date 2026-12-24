/* Vimium Lite — content script.
 * Plain IIFE, no modules, no dependencies. All UI is injected with inline styles only.
 * A single capture-phase keydown listener on window drives normal mode, link hints and find mode.
 */
(() => {
  'use strict';

  const api = typeof browser !== 'undefined' ? browser : chrome;

  const Z_MAX = 2147483647;            // top-most z-index for every injected element
  const HINT_CHARS = 'sadfjklewcmpgh'; // alphabet used for link hint codes
  const SEQ_TIMEOUT = 800;             // ms window for two-key sequences (gg, yy)
  const TOAST_MS = 1200;               // toast auto-remove delay
  const HINT_SELECTOR =
    'a[href], button, input:not([type="hidden"]), select, textarea, ' +
    '[role="button"], [role="link"], [onclick], [tabindex]:not([tabindex="-1"])';

  // ------------------------------------------------------------------ state --
  let pendingKey = '';  // first key of a two-key sequence ('g' or 'y')
  let pendingAt = 0;    // timestamp of pendingKey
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

  /** True for elements that should swallow normal-mode keys. */
  function isEditable(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
  }

  /** Instant (non-smooth) scrolling, overriding any CSS scroll-behavior. */
  function scrollByInstant(dy) {
    try { window.scrollBy({ left: 0, top: dy, behavior: 'instant' }); }
    catch (err) { window.scrollBy(0, dy); }
  }
  function scrollToInstant(y) {
    try { window.scrollTo({ left: window.scrollX, top: y, behavior: 'instant' }); }
    catch (err) { window.scrollTo(window.scrollX, y); }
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
  /** Collect visible, in-viewport clickable elements along with their rects. */
  function collectTargets() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const out = [];
    let nodes;
    try { nodes = document.querySelectorAll(HINT_SELECTOR); } catch (err) { nodes = []; }

    for (const el of nodes) {
      if (el.disabled) continue;                          // skip disabled controls
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;  // zero-size => invisible
      if (rect.bottom <= 0 || rect.right <= 0 || rect.top >= vh || rect.left >= vw) continue;
      const cs = window.getComputedStyle(el);
      if (!cs || cs.visibility === 'hidden' || cs.visibility === 'collapse' || cs.display === 'none') continue;
      out.push({ el, rect });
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
    hintMode.overlay.remove(); hintMode = null;
  }

  /** Hide labels whose code no longer starts with the typed prefix. */
  function refreshHints() {
    if (!hintMode) return;
    for (const h of hintMode.hints) h.label.style.display = h.code.indexOf(hintMode.typed) === 0 ? 'block' : 'none';
  }

  /** Activate a chosen hint: f => focus/click, F => new background tab / click. */
  function activateHint(h) {
    const el = h.el, newTab = hintMode.newTab;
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
    targets.forEach(({ el, rect }, i) => {
      const label = document.createElement('div');
      label.textContent = codes[i];
      label.style.cssText = 'position:fixed;z-index:' + Z_MAX + ';background:#ffff00;color:#000;font:bold 12px/1.2 monospace;padding:1px 3px;border-radius:2px;box-shadow:0 1px 2px rgba(0,0,0,0.4);pointer-events:none;white-space:nowrap;';
      label.style.left = Math.max(0, rect.left) + 'px';
      label.style.top = Math.max(0, rect.top) + 'px';
      overlay.appendChild(label);
      hints.push({ code: codes[i], el, label });
    });

    document.documentElement.appendChild(overlay);
    hintMode = { newTab: !!newTab, overlay, hints, typed: '' };
    refreshHints();
  }

  /** Returns true when the key was consumed by hint mode. */
  function handleHintKey(e) {
    const key = e.key;
    if (key === 'Escape') { exitHints(); pendingKey = ''; return true; }
    if (key === 'Backspace') {
      if (hintMode.typed) { hintMode.typed = hintMode.typed.slice(0, -1); refreshHints(); }
      return true;
    }
    // Any single lowercase letter extends the prefix.
    if (key.length === 1 && key >= 'a' && key <= 'z') {
      hintMode.typed += key;
      const matches = hintMode.hints.filter((h) => h.code.indexOf(hintMode.typed) === 0);
      if (!matches.length) { hintMode.typed = hintMode.typed.slice(0, -1); return true; } // dead end
      refreshHints();
      if (matches.length === 1 && matches[0].code === hintMode.typed) activateHint(matches[0]);
      return true;
    }
    return false;
  }

  // ------------------------------------------------------------- normal mode --
  /** Returns true when the key was handled (caller prevents default + propagation). */
  function handleNormalKey(e) {
    const key = e.key, now = Date.now();
    if (pendingKey && now - pendingAt > SEQ_TIMEOUT) pendingKey = ''; // stale first key

    // Complete pending sequences first: gg (top), yy (copy URL).
    if (pendingKey === 'g' && key === 'g') { pendingKey = ''; scrollToInstant(0); return true; }
    if (pendingKey === 'y' && key === 'y') { pendingKey = ''; copyUrl(); return true; }
    pendingKey = ''; // any other key cancels the sequence

    switch (key) {
      case 'j': scrollByInstant(60); return true;
      case 'k': scrollByInstant(-60); return true;
      case 'd': scrollByInstant(window.innerHeight / 2); return true;
      case 'u': scrollByInstant(-window.innerHeight / 2); return true;
      case 'g': pendingKey = 'g'; pendingAt = now; return true;
      case 'y': pendingKey = 'y'; pendingAt = now; return true;
      case 'G': scrollToInstant(document.documentElement.scrollHeight); return true;
      case 'H': history.back(); return true;
      case 'L': history.forward(); return true;
      case 'J': sendTab('prev'); return true;
      case 'K': sendTab('next'); return true;
      case 'x': sendTab('close'); return true;
      case '/': openFindBar(); return true;
      case 'n': if (lastQuery) { try { window.find(lastQuery, false, false, true); } catch (err) { /* ignore */ } } return !!lastQuery;
      case 'N': if (lastQuery) { try { window.find(lastQuery, false, true, true); } catch (err) { /* ignore */ } } return !!lastQuery;
      case 'f': startHints(false); return true;
      case 'F': startHints(true); return true;
      case 'Escape': return true; // clears any pending key
      default: return false;
    }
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

  window.addEventListener('keydown', onKeydown, true);
})();
