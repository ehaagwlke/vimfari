'use strict';
// Vimium Lite background service worker: handles tab* commands from content scripts.
const api = typeof browser !== 'undefined' ? browser : chrome;

// api.tabs.query may be callback-based (Chrome) or promise-based; support both.
function queryTabs(queryInfo) {
  return new Promise((resolve) => {
    const maybePromise = api.tabs.query(queryInfo, (tabs) => resolve(tabs || []));
    if (maybePromise && typeof maybePromise.then === 'function') {
      maybePromise.then((tabs) => resolve(tabs || []), () => {});
    }
  });
}

// api.storage.local may be callback-based (Chrome) or promise-based; support both.
function getLocal(keys) {
  return new Promise((resolve) => {
    const maybePromise = api.storage.local.get(keys, (items) => resolve(items || {}));
    if (maybePromise && typeof maybePromise.then === 'function') {
      maybePromise.then((items) => resolve(items || {}), () => resolve({}));
    }
  });
}

function setLocal(items) {
  return new Promise((resolve) => {
    const maybePromise = api.storage.local.set(items, () => resolve());
    if (maybePromise && typeof maybePromise.then === 'function') {
      maybePromise.then(() => resolve(), () => resolve());
    }
  });
}

// Last known state of every restorable tab, plus the closed-tab stack (newest last).
// Safari has no usable sessions API, so both live in storage.local (this page is ephemeral).
const TABS_KEY = 'vimfari-tabs';
const CLOSED_KEY = 'vimfari-closed';
const CLOSED_MAX = 25;
const TABS_MAX = 300; // prune entries of tabs that no longer exist beyond this many
const RESTORABLE_URL = /^(https?|file):/i;

// Every storage read-modify-write goes through this chain, so rapid closes cannot
// interleave and lose entries.
let chain = Promise.resolve();
const enqueue = (fn) => (chain = chain.then(fn, fn));

// Stable stringify so equal snapshots compare equal regardless of key order.
function canonical(map) {
  const sorted = {};
  Object.keys(map).sort().forEach((id) => { sorted[id] = map[id]; });
  return JSON.stringify(sorted);
}

// Record the live tabs; only touches storage when something actually changed.
// A tab that is missing from the query is NOT dropped here: a snapshot taken
// right after a close must not erase the entry handleRemoved is about to read.
// Only onRemoved deletes entries (stale ids are pruned once the map grows big).
function snapshot() {
  return queryTabs({}).then((tabs) => {
    const live = new Set();
    const wanted = {};
    tabs.forEach((tab) => {
      if (tab.id === undefined) return;
      live.add(String(tab.id));
      if (tab.incognito || !RESTORABLE_URL.test(tab.url || '')) return;
      wanted[tab.id] = { url: tab.url, index: tab.index, windowId: tab.windowId };
    });
    return enqueue(() => getLocal(TABS_KEY).then((stored) => {
      const old = stored[TABS_KEY] || {};
      const map = {};
      Object.keys(old).forEach((id) => { if (!live.has(id) || wanted[id]) map[id] = old[id]; });
      Object.assign(map, wanted);
      if (Object.keys(map).length > TABS_MAX) Object.keys(map).forEach((id) => { if (!live.has(id)) delete map[id]; });
      if (canonical(old) === canonical(map)) return undefined;
      return setLocal({ [TABS_KEY]: map });
    }));
  }).catch(() => {});
}

// Remember a removed tab, then refresh the snapshot (after the push is stored).
function handleRemoved(tabId) {
  enqueue(() => getLocal([TABS_KEY, CLOSED_KEY]).then((stored) => {
    const tabsMap = stored[TABS_KEY] || {};
    const entry = tabsMap[tabId];
    if (!entry) return undefined;
    const closed = (stored[CLOSED_KEY] || []).slice();
    closed.push(entry);
    if (closed.length > CLOSED_MAX) closed.splice(0, closed.length - CLOSED_MAX);
    const tabs = Object.assign({}, tabsMap);
    delete tabs[tabId];
    return setLocal({ [CLOSED_KEY]: closed, [TABS_KEY]: tabs });
  })).then(() => snapshot()).catch(() => {});
}

// Pop the newest closed tab and reopen it.
function restoreLastClosed(sender, sendResponse) {
  const reply = (result) => { if (typeof sendResponse === 'function') sendResponse(result); };
  enqueue(() => getLocal(CLOSED_KEY).then((stored) => {
    const closed = (stored[CLOSED_KEY] || []).slice();
    const entry = closed.pop();
    if (!entry) return null;
    return setLocal({ [CLOSED_KEY]: closed }).then(() => entry);
  })).then((entry) => {
    if (!entry) {
      reply({ ok: false });
      return;
    }
    const props = { url: entry.url, index: entry.index, active: true };
    const windowId = sender && sender.tab && sender.tab.windowId;
    if (typeof windowId === 'number') props.windowId = windowId;
    api.tabs.create(props);
    reply({ ok: true });
  }).catch(() => reply({ ok: false }));
}

function stepTab(sender, delta) {
  const current = sender && sender.tab;
  if (!current) return;
  queryTabs({ currentWindow: true }).then((tabs) => {
    const list = tabs.slice().sort((a, b) => a.index - b.index);
    if (!list.length) return;
    const pos = list.findIndex((t) => t.id === current.id);
    const from = pos === -1 ? (delta > 0 ? -1 : 0) : pos;
    const target = list[(from + delta + list.length) % list.length];
    if (target && target.id !== current.id) api.tabs.update(target.id, { active: true });
  });
}

api.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'tab') return;
  const tab = sender && sender.tab;
  switch (message.action) {
    case 'next':
      stepTab(sender, 1);
      break;
    case 'prev':
      stepTab(sender, -1);
      break;
    case 'close':
      if (tab) api.tabs.remove(tab.id);
      break;
    case 'newtab':
      if (tab) api.tabs.create({ url: message.url, index: tab.index + 1, active: false });
      break;
    case 'restore':
      restoreLastClosed(sender, sendResponse);
      return true; // async response; the other actions stay synchronous.
    default:
      break; // 'copy' and anything unknown are intentionally ignored here.
  }
});

// Keep the snapshot fresh while this event page is awake.
const listen = (event, listener) => { if (event && event.addListener) event.addListener(listener); };
const refresh = () => { snapshot(); };
listen(api.tabs.onCreated, refresh);
listen(api.tabs.onUpdated, (tabId, changeInfo) => {
  if (changeInfo && (changeInfo.url || changeInfo.status === 'complete')) refresh();
});
listen(api.tabs.onMoved, refresh);
listen(api.tabs.onAttached, refresh);
listen(api.tabs.onDetached, refresh);
listen(api.tabs.onActivated, refresh);
listen(api.tabs.onRemoved, (tabId) => handleRemoved(tabId));

snapshot(); // seed the snapshot when the event page loads.

// Toolbar button: open the settings page.
if (api.action && api.action.onClicked) {
  api.action.onClicked.addListener(() => api.runtime.openOptionsPage());
}
