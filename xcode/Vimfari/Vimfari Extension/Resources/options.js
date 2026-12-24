/*
 * Vimfari options page: renders the keymap editor (grouped rows of sequence
 * chips) and handles add/edit/remove/reset plus conflict reporting. New
 * shortcuts come from one global add form above the groups (pick an action,
 * type a sequence); chips are edited or removed in place. Plain IIFE, no
 * dependencies; every node is built with createElement/textContent only.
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
  const addBtn = document.getElementById('add-shortcut');
  const addSlot = document.getElementById('add-form-slot');

  // State: the live keymap plus the factory keymap for per-row resets.
  let bindings = V.defaultBindings();
  const defaults = V.defaultBindings();
  let statusTimer = 0;
  let addForm = null; // the open global add form, or null while closed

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
  // Groups in order of first appearance in ACTIONS (shared by render and add).
  function groupOrder() {
    const order = [];
    for (const a of ACTIONS) if (!order.includes(a.group)) order.push(a.group);
    return order;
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
    groupsEl.textContent = '';
    for (const group of groupOrder()) {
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

  // One action row: label, chips (or 'unbound') and the reset button.
  function renderRow(action, bad) {
    const list = bindings[action.id] || [];
    const row = make('div', 'row');
    row.appendChild(make('span', 'row-label', actionLabel(action)));
    const body = make('div', 'row-body');
    const chips = make('ul', 'chips');
    for (const seq of list) chips.appendChild(chipEl(action, seq, bad.has(seq)));
    body.appendChild(chips);
    if (!list.length) body.appendChild(make('span', 'row-empty', T('ui.unbound')));
    const resetBtn = btn('row-reset', T('ui.reset'), T('ui.reset.aria', { label: actionLabel(action) }));
    resetBtn.hidden = sameList(list, action.defaults);
    resetBtn.addEventListener('click', () => resetRow(action));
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
  // Replace the contents of `li` with an inline editor for its chip.
  function openEditor(action, oldSeq, li) {
    li.textContent = '';
    const form = make('form', 'editor');
    const input = seqInput(T('ui.editor.aria', { label: actionLabel(action) }));
    input.value = oldSeq || '';
    const cancel = btn('editor-cancel', '✕', T('ui.cancel.aria'));
    form.appendChild(input);
    form.appendChild(btn('editor-ok', '✓', T('ui.save.aria'), 'submit'));
    form.appendChild(cancel);
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      submitEditor(form, input, action, oldSeq);
    });
    cancel.addEventListener('click', render); // close without any change
    input.addEventListener('keydown', (ev) => onEditorEscape(ev, render));
    li.appendChild(form);
    input.focus();
    input.select();
  }

  // A 1-3 character sequence field, shared by both editors.
  function seqInput(label) {
    const input = document.createElement('input');
    input.className = 'seq-input';
    input.type = 'text'; input.value = '';
    input.maxLength = 3; input.spellcheck = false; input.autocomplete = 'off';
    input.setAttribute('aria-label', label);
    return input;
  }

  // Escape in an editor control closes the editor without any change.
  function onEditorEscape(ev, close) {
    if (ev.key !== 'Escape') return;
    ev.preventDefault();
    ev.stopPropagation();
    close();
  }

  // Show (or replace) a p.input-error under `form`; focus `field` for a retry.
  function showError(form, field, message) {
    let err = form.querySelector('p.input-error');
    if (!err) { err = make('p', 'input-error'); form.appendChild(err); }
    err.textContent = message;
    if (field) { field.focus(); if (field.select) field.select(); }
  }

  // Inline editor submit: report problems under the form, commit when valid.
  function submitEditor(form, input, action, oldSeq) {
    if (commitSequence((message) => showError(form, input, message), input, action, oldSeq)) render();
  }

  // Validate the typed sequence and, if the keymap stays conflict-free, commit.
  // `fail(message)` reports a problem and keeps the editor open; `oldSeq` is
  // null when adding a new sequence, which then goes last in the list.
  function commitSequence(fail, input, action, oldSeq) {
    const next = input.value;
    if (!V.isValidSequence(next)) { fail(T('err.invalid')); return false; }
    if (next === oldSeq) return true; // unchanged: nothing to save
    // Candidate keymap with the change applied.
    const candidate = clone(bindings);
    const list = candidate[action.id].slice();
    if (oldSeq == null) list.push(next); else list[list.indexOf(oldSeq)] = next;
    candidate[action.id] = list;
    const problem = checkCandidate(candidate, action.id, next);
    if (problem) { fail(problem); return false; }
    bindings = candidate;
    render();
    persist();
    return true;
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

  // --- global add form -------------------------------------------------------

  // Close the global add form without changes and show its button again.
  function closeAdd() {
    addSlot.textContent = '';
    addForm = null;
    addBtn.hidden = false;
  }

  // Open the global add form in #add-form-slot: pick an action, type a sequence.
  function openAdd() {
    if (addForm) return; // one add form at a time
    const form = make('form', 'editor');
    const select = document.createElement('select');
    select.className = 'action-select';
    select.setAttribute('aria-label', T('ui.action.aria'));
    // Placeholder first: disabled, selected and empty-valued.
    const placeholder = make('option', '', T('ui.choose'));
    placeholder.value = '';
    placeholder.disabled = true;
    placeholder.selected = true;
    select.appendChild(placeholder);
    // One option per action, grouped in the same order render() uses.
    for (const group of groupOrder()) {
      const ogroup = document.createElement('optgroup');
      ogroup.label = T('group.' + group);
      for (const a of ACTIONS) {
        if (a.group !== group) continue;
        const option = make('option', '', actionLabel(a));
        option.value = a.id;
        ogroup.appendChild(option);
      }
      select.appendChild(ogroup);
    }
    const input = seqInput(T('ui.addShortcut.aria'));
    const cancel = btn('editor-cancel', '✕', T('ui.cancel.aria'));
    form.appendChild(select);
    form.appendChild(input);
    form.appendChild(btn('editor-ok', '✓', T('ui.save.aria'), 'submit'));
    form.appendChild(cancel);
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const action = ACTIONS.find((a) => a.id === select.value);
      // Report under the form, focusing the control at fault.
      const fail = (message) => showError(form, action ? input : select, message);
      if (!action) { fail(T('err.chooseAction')); return; }
      if (commitSequence(fail, input, action, null)) closeAdd();
    });
    cancel.addEventListener('click', closeAdd);
    [select, input].forEach((el) => el.addEventListener('keydown', (ev) => onEditorEscape(ev, closeAdd)));
    addSlot.appendChild(form);
    addBtn.hidden = true; // the button only shows while the form is closed
    addForm = form;
    select.focus();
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

  addBtn.addEventListener('click', openAdd);

  resetAllBtn.addEventListener('click', () => {
    if (!window.confirm(T('confirm.resetAll'))) return;
    bindings = clone(defaults);
    render();
    V.reset().then(() => setStatus(T('status.reset')), () => setStatus(T('status.cannotSave')));
  });

  // True while focus sits in a sequence editor or the add form's action select,
  // so a re-render cannot yank an open editor out from under the user.
  function isEditing() {
    const active = document.activeElement;
    if (!active) return false;
    return active.classList.contains('seq-input') || active.classList.contains('action-select');
  }

  // Keymap changed in storage (this page or another tab): follow it, but never
  // re-render while an editor or the add form holds focus.
  V.onChange((b) => {
    bindings = b;
    if (!isEditing()) render();
  });

  // Language changed in another part of the page (or another tab): rebuild the
  // labels, which also means starting over with a fresh add form.
  V.i18n.onLang(() => { setStatus(''); closeAdd(); render(); });

  // Startup: paint the version badge, then load the stored keymap and paint.
  try {
    const api = globalThis.browser || globalThis.chrome;
    document.getElementById('version').textContent = 'v' + api.runtime.getManifest().version;
  } catch (e) { /* no manifest version available: keep the badge empty */ }
  V.load().then((b) => { bindings = b; render(); });
})();
