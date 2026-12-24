/*
 * Vimfari options page: renders the keymap editor (grouped rows of sequence
 * chips) and handles add/edit/remove/reset plus conflict reporting. Plain IIFE,
 * no dependencies; every node is built with createElement/textContent only.
 */
(function () {
  'use strict';
  const V = globalThis.Vimfari;
  const ACTIONS = V.ACTIONS;
  const T = (key, vars) => V.i18n.t(key, vars);
  const actionLabel = (a) => T('action.' + a.id);
  const groupsEl = document.getElementById('groups');
  const problemsEl = document.getElementById('problems');
  const statusEl = document.getElementById('status');
  const resetAllBtn = document.getElementById('reset-all');

  // State: the live keymap plus the factory keymap for per-row resets.
  let bindings = V.defaultBindings();
  const defaults = V.defaultBindings();
  let statusTimer = 0;

  // --- helpers ---------------------------------------------------------------

  // Create an element with an optional class name and text.
  function make(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  // Create a button (type 'button' unless `type` says otherwise) with a label.
  function btn(cls, text, label, type) {
    const b = make('button', cls, text);
    b.type = type || 'button';
    b.setAttribute('aria-label', label);
    return b;
  }
  // Label for an action id ('???' when unknown).
  const labelOf = (id) => { const a = ACTIONS.find((x) => x.id === id); return a ? actionLabel(a) : '???'; };
  // Fresh deep copy of a bindings map.
  const clone = (map) => { const out = {}; for (const a of ACTIONS) out[a.id] = (map[a.id] || []).slice(); return out; };
  // Order-sensitive equality of two sequence lists.
  const sameList = (a, b) => a.length === b.length && a.every((s, i) => s === b[i]);
  // Action ids bound to `seq` in `map`, in ACTIONS order.
  function idsBoundTo(map, seq) {
    const ids = [];
    for (const a of ACTIONS) if ((map[a.id] || []).includes(seq) && !ids.includes(a.id)) ids.push(a.id);
    return ids;
  }
  // Label of the action that owns `seq` in `map`.
  const ownerOf = (map, seq) => labelOf(idsBoundTo(map, seq)[0]);
  // Sequences taking part in a conflict (as `seq` or as `other`).
  function problemSeqs(problems) {
    const set = new Set();
    for (const p of problems) { set.add(p.seq); if (p.other) set.add(p.other); }
    return set;
  }
  // One-line description of a conflict (#problems lines, reset failures).
  function problemLine(p) {
    if (p.type === 'duplicate') {
      return T('problem.dup', {
        seq: p.seq,
        labels: p.actions.map(labelOf).join(V.i18n.getLang() === 'zh' ? '、' : ', ')
      });
    }
    return T('problem.prefix', { seq: p.seq, other: p.other });
  }
  // Show status text, optionally clearing it again after `ms` milliseconds.
  function setStatus(text, ms) {
    clearTimeout(statusTimer);
    statusEl.textContent = text;
    if (ms) statusTimer = setTimeout(() => { statusEl.textContent = ''; }, ms);
  }
  // Persist the current keymap; report the outcome in #status.
  function persist() {
    V.save(clone(bindings)).then(() => setStatus(T('status.saved'), 1500), () => setStatus(T('status.cannotSave')));
  }

  // --- rendering -------------------------------------------------------------

  function render() {
    const problems = V.findProblems(bindings);
    const bad = problemSeqs(problems);
    // Conflict summary: one line per problem, hidden when the keymap is clean.
    problemsEl.textContent = '';
    problemsEl.hidden = problems.length === 0;
    if (problems.length) {
      const ul = make('ul');
      for (const p of problems) ul.appendChild(make('li', '', problemLine(p)));
      problemsEl.appendChild(ul);
    }
    // Groups in order of first appearance in ACTIONS.
    const order = [];
    for (const a of ACTIONS) if (!order.includes(a.group)) order.push(a.group);
    groupsEl.textContent = '';
    for (const group of order) {
      const section = make('section', 'group');
      section.appendChild(make('h2', 'group-title', T('group.' + group)));
      const rows = make('div', 'rows');
      for (const action of ACTIONS) {
        if (action.group === group) rows.appendChild(renderRow(action, bad));
      }
      section.appendChild(rows);
      groupsEl.appendChild(section);
    }
  }

  // One action row: label, chips (or 'unbound'), add button, reset button.
  function renderRow(action, bad) {
    const list = bindings[action.id] || [];
    const row = make('div', 'row');
    row.appendChild(make('span', 'row-label', actionLabel(action)));
    const body = make('div', 'row-body');
    const chips = make('ul', 'chips');
    for (const seq of list) chips.appendChild(chipEl(action, seq, bad.has(seq)));
    body.appendChild(chips);
    const empty = list.length ? null : make('span', 'row-empty', T('ui.unbound'));
    if (empty) body.appendChild(empty);
    const add = btn('add-btn', T('ui.add'), T('ui.add.aria', { label: actionLabel(action) }));
    add.addEventListener('click', () => {
      const li = make('li', 'chip');
      chips.appendChild(li);
      if (empty) empty.hidden = true; // hide 'unbound' while the editor is open
      openEditor(action, null, li);
    });
    const resetBtn = btn('row-reset', T('ui.reset'), T('ui.reset.aria', { label: actionLabel(action) }));
    resetBtn.hidden = sameList(list, action.defaults);
    resetBtn.addEventListener('click', () => resetRow(action));
    body.appendChild(add);
    body.appendChild(resetBtn);
    row.appendChild(body);
    return row;
  }

  // A chip: the sequence plus its edit and remove buttons.
  function chipEl(action, seq, hasProblem) {
    const li = make('li', hasProblem ? 'chip has-problem' : 'chip');
    li.appendChild(make('kbd', 'seq', seq));
    const edit = btn('chip-edit', '✎', T('ui.edit.aria', { seq: seq }));
    edit.addEventListener('click', () => openEditor(action, seq, li));
    const remove = btn('chip-remove', '×', T('ui.remove.aria', { seq: seq }));
    remove.addEventListener('click', () => removeSeq(action, seq));
    li.appendChild(edit);
    li.appendChild(remove);
    return li;
  }

  // --- editing ---------------------------------------------------------------
  // Replace the contents of `li` with an inline editor; `oldSeq` is null when
  // adding a new sequence to the action.
  function openEditor(action, oldSeq, li) {
    li.textContent = '';
    const form = make('form', 'editor');
    const input = document.createElement('input');
    input.className = 'seq-input';
    input.type = 'text'; input.value = oldSeq || '';
    input.maxLength = 3; input.spellcheck = false; input.autocomplete = 'off';
    input.setAttribute('aria-label', T('ui.editor.aria', { label: actionLabel(action) }));
    const ok = btn('editor-ok', '✓', T('ui.save.aria'), 'submit');
    const cancel = btn('editor-cancel', '✕', T('ui.cancel.aria'));
    form.appendChild(input);
    form.appendChild(ok);
    form.appendChild(cancel);
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      submitEditor(form, input, action, oldSeq);
    });
    cancel.addEventListener('click', render); // close without any change
    input.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape') return;
      ev.preventDefault();
      ev.stopPropagation();
      render();
    });
    li.appendChild(form);
    input.focus();
    input.select();
  }

  // Validate the typed sequence and, if the keymap stays conflict-free, commit.
  function submitEditor(form, input, action, oldSeq) {
    // Show (or replace) the error paragraph under the form and keep editing.
    function fail(message) {
      let err = form.querySelector('p.input-error');
      if (!err) { err = make('p', 'input-error'); form.appendChild(err); }
      err.textContent = message;
      input.focus();
      input.select();
    }
    const next = input.value;
    if (!V.isValidSequence(next)) { fail(T('err.invalid')); return; }
    if (next === oldSeq) { render(); return; }
    // Candidate keymap with the change applied.
    const candidate = clone(bindings);
    const list = candidate[action.id].slice();
    if (oldSeq == null) list.push(next); else list[list.indexOf(oldSeq)] = next;
    candidate[action.id] = list;
    const problem = checkCandidate(candidate, action.id, next);
    if (problem) { fail(problem); return; }
    bindings = candidate;
    render();
    persist();
  }

  // Explain how `next` would clash in `candidate`, or null when it is fine.
  function checkCandidate(candidate, actionId, next) {
    const problems = V.findProblems(candidate).filter((p) => p.seq === next || p.other === next);
    // Already bound somewhere: to another action, or twice to this one.
    if (problems.some((p) => p.type === 'duplicate' && p.seq === next)) {
      const others = idsBoundTo(candidate, next).filter((id) => id !== actionId);
      if (others.length) return T('err.dupOther', { seq: next, label: labelOf(others[0]) });
      return T('err.dupSame', { seq: next });
    }
    // next would shadow a longer sequence that starts with it.
    const blocks = problems.find((p) => p.type === 'prefix' && p.seq === next);
    if (blocks) return T('err.blocks', { seq: next, other: blocks.other, label: ownerOf(candidate, blocks.other) });
    // A shorter existing sequence would always fire before next.
    const blocked = problems.find((p) => p.type === 'prefix' && p.other === next);
    if (blocked) return T('err.blocked', { seq: next, short: blocked.seq, label: ownerOf(candidate, blocked.seq) });
    return null;
  }

  // --- mutations -------------------------------------------------------------

  // Drop one sequence from an action.
  function removeSeq(action, seq) {
    const candidate = clone(bindings);
    candidate[action.id] = candidate[action.id].filter((s) => s !== seq);
    bindings = candidate;
    render();
    persist();
  }

  // Restore one action's defaults, unless that would break the keymap.
  function resetRow(action) {
    const wanted = action.defaults.slice();
    const candidate = clone(bindings);
    candidate[action.id] = wanted;
    const clash = V.findProblems(candidate).find((p) => wanted.includes(p.seq) || wanted.includes(p.other));
    if (clash) {
      setStatus(T('status.cannotReset', { label: actionLabel(action), reason: problemLine(clash) }), 4000);
      return;
    }
    bindings = candidate;
    render();
    persist();
  }

  // --- wiring ----------------------------------------------------------------

  resetAllBtn.addEventListener('click', () => {
    if (!window.confirm(T('confirm.resetAll'))) return;
    bindings = clone(defaults);
    render();
    V.reset().then(() => setStatus(T('status.reset')), () => setStatus(T('status.cannotSave')));
  });

  // Keymap changed in storage (this page or another tab): follow it, but never
  // re-render while the user is typing in a sequence editor.
  V.onChange((b) => {
    bindings = b;
    const active = document.activeElement;
    if (!active || !active.classList.contains('seq-input')) render();
  });

  // Language changed in another part of the page (or another tab): repaint.
  V.i18n.onLang(() => { setStatus(''); render(); });

  // Startup: load the stored keymap, then paint the page.
  V.load().then((b) => { bindings = b; render(); });
})();
