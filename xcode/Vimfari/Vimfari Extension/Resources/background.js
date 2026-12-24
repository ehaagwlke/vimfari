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

api.runtime.onMessage.addListener((message, sender) => {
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
    default:
      break; // 'copy' and anything unknown are intentionally ignored here.
  }
});

// Toolbar button: open the settings page.
if (api.action && api.action.onClicked) {
  api.action.onClicked.addListener(() => api.runtime.openOptionsPage());
}
