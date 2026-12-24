/*
 * Vimfari shared keymap contract: plain script (no modules), loaded both as a
 * content script and from the options page. One global only: Vimfari.
 */
(function () {
  'use strict';
  // Cross-browser WebExtension namespace (Firefox/Safari `browser`, Chrome `chrome`).
  const api = typeof browser !== 'undefined' ? browser : chrome;
  // Stored shape: { version: 1, bindings: { [actionId]: string[] } }.
  const STORAGE_KEY = 'keymap';
  // Bindable actions, in display order: group -> [id, label, default binding].
  // Defaults are 1-3 key presses, each character the KeyboardEvent.key of a
  // press ('j', 'gg', 'G', '/').
  const GROUPS = [
    ['Scroll', [['scrollDown', 'Scroll down', 'j'], ['scrollUp', 'Scroll up', 'k'], ['halfPageDown', 'Half page down', 'd'],
      ['halfPageUp', 'Half page up', 'u'], ['scrollTop', 'Scroll to top', 'gg'], ['scrollBottom', 'Scroll to bottom', 'G']]],
    ['History', [['back', 'Go back', 'H'], ['forward', 'Go forward', 'L']]],
    ['Tabs', [['prevTab', 'Previous tab', 'J'], ['nextTab', 'Next tab', 'K'], ['closeTab', 'Close tab', 'x'],
      ['restoreTab', 'Restore closed tab', 'X']]],
    ['Links', [['hints', 'Link hints (current tab)', 'f'], ['hintsNewTab', 'Link hints (new background tab)', 'F'],
      ['focusInput', 'Focus first input', 'gi']]],
    ['Find', [['find', 'Find in page', '/'], ['findNext', 'Next match', 'n'], ['findPrev', 'Previous match', 'N']]],
    ['Other', [['copyUrl', 'Copy page URL', 'yy'], ['reload', 'Reload page', 'r']]]
  ];
  const ACTIONS = GROUPS.flatMap(([group, rows]) =>
    rows.map(([id, label, keys]) => ({ id, group, label, defaults: [keys] })));
  const isObj = (v) => !!v && typeof v === 'object';
  // A sequence is 1-3 printable ASCII characters, never a space.
  function isValidSequence(s) {
    return typeof s === 'string' && /^[\x21-\x7e]{1,3}$/.test(s);
  }
  // Fresh copy of the factory keymap: { actionId: [seq, ...] }.
  function defaultBindings() {
    const out = {};
    for (const a of ACTIONS) out[a.id] = a.defaults.slice();
    return out;
  }
  // Coerce any stored value (missing/garbage included) into a complete bindings
  // object: known actions only, valid unique sequences, [] meaning unbound; an
  // action whose stored value is not an array falls back to its defaults.
  function normalizeBindings(raw) {
    const stored = isObj(raw) && isObj(raw.bindings) ? raw.bindings : {};
    const out = {};
    for (const a of ACTIONS) {
      if (!Array.isArray(stored[a.id])) { out[a.id] = a.defaults.slice(); continue; }
      const seen = new Set();
      out[a.id] = [];
      for (const s of stored[a.id]) {
        if (isValidSequence(s) && !seen.has(s)) { seen.add(s); out[a.id].push(s); }
      }
    }
    return out;
  }
  // [actionId, seq] pairs in ACTIONS order, duplicates kept. Accepts a bindings
  // map or a stored value; read-only helpers use it (no defaults invented).
  function entriesOf(bindings) {
    const map = isObj(bindings) && isObj(bindings.bindings) ? bindings.bindings : bindings;
    const pairs = [];
    for (const a of ACTIONS) {
      const list = isObj(map) && Array.isArray(map[a.id]) ? map[a.id] : [];
      for (const s of list) if (isValidSequence(s)) pairs.push([a.id, s]);
    }
    return pairs;
  }
  // Read the keymap. Works with promise- and callback-style storage APIs; the
  // first result wins, and any error yields the defaults.
  function load() {
    return new Promise((resolve) => {
      let settled = false;
      const finish = (raw) => { if (!settled) { settled = true; resolve(normalizeBindings(raw)); } };
      const onGot = (res) => finish(res && res[STORAGE_KEY]);
      try {
        const ret = api.storage.local.get(STORAGE_KEY, onGot);
        if (ret && typeof ret.then === 'function') ret.then(onGot, () => finish(null));
      } catch (e) { finish(null); }
    });
  }
  // Persist a bindings map as { version: 1, bindings }.
  function save(bindings) {
    return new Promise((resolve, reject) => {
      try {
        const value = { version: 1, bindings: bindings || defaultBindings() };
        const ret = api.storage.local.set({ [STORAGE_KEY]: value }, () => {
          const err = api.runtime && api.runtime.lastError;
          if (err) reject(new Error(err.message || String(err))); else resolve();
        });
        if (ret && typeof ret.then === 'function') ret.then(() => resolve(), reject);
      } catch (e) { reject(e); }
    });
  }
  // Restore the factory keymap.
  function reset() { return save(defaultBindings()); }
  // Subscribe to keymap edits (cb gets normalized bindings); returns the listener.
  function onChange(cb) {
    const listener = (changes, area) => {
      if (area !== 'local' || !changes || !changes[STORAGE_KEY]) return;
      try { cb(normalizeBindings(changes[STORAGE_KEY].newValue)); } catch (e) { /* ignore */ }
    };
    try { api.storage.onChanged.addListener(listener); } catch (e) { /* ignore */ }
    return listener;
  }
  // Conflicts: 'duplicate' (a sequence bound more than once, across two actions
  // or twice to the same one) and 'prefix' (a sequence is a proper prefix of
  // `other`, so it would always fire first). `actions` are the ids bound to the
  // reported `seq`. An empty array means the keymap is usable.
  function findProblems(bindings) {
    const bySeq = new Map();  // seq -> unique action ids, first-seen order
    const counts = new Map(); // seq -> number of bindings
    for (const [id, seq] of entriesOf(bindings)) {
      if (!bySeq.has(seq)) bySeq.set(seq, []);
      if (!bySeq.get(seq).includes(id)) bySeq.get(seq).push(id);
      counts.set(seq, (counts.get(seq) || 0) + 1);
    }
    const seqs = Array.from(bySeq.keys());
    const problems = [];
    for (const seq of seqs) {
      const actions = bySeq.get(seq).slice();
      if (counts.get(seq) > 1) problems.push({ type: 'duplicate', seq, actions });
      for (const other of seqs) {
        if (other.length > seq.length && other.startsWith(seq)) problems.push({ type: 'prefix', seq, other, actions });
      }
    }
    return problems;
  }
  // Content-script index: exact sequence -> actionId, plus every proper prefix
  // of every sequence (so the key handler keeps waiting for a longer chord).
  function buildLookup(bindings) {
    const exact = new Map();
    const prefixes = new Set();
    for (const [id, seq] of entriesOf(bindings)) {
      if (!exact.has(seq)) exact.set(seq, id);
      for (let i = 1; i < seq.length; i++) prefixes.add(seq.slice(0, i));
    }
    return { exact, prefixes };
  }
  globalThis.Vimfari = {
    ACTIONS, STORAGE_KEY, defaultBindings, isValidSequence, normalizeBindings,
    load, save, reset, onChange, findProblems, buildLookup
  };
})();
