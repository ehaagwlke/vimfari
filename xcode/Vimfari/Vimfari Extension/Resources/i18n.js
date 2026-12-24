/*
 * Vimfari UI translations (English / Simplified Chinese). Plain script, no
 * modules; loaded after shared.js and extends the Vimfari global.
 * HTML strings in [data-i18n-html] entries are trusted (authored here).
 */
(function () {
  'use strict';
  const V = (globalThis.Vimfari = globalThis.Vimfari || {});
  const STORAGE_KEY = 'vimfari-lang';
  const LANGS = ['en', 'zh'];
  const THEME_KEY = 'vimfari-theme';
  const THEMES = ['auto', 'light', 'dark'];
  // key -> { en, zh }
  const DICT = {
    'doc.title': { en: 'Vimfari settings', zh: 'Vimfari 设置' },
    'head.suffix': { en: 'settings', zh: '设置' },
    'head.lead': { en: 'Add, change or remove keyboard shortcuts. Changes save automatically and apply to open tabs.',
      zh: '添加、修改或删除键盘快捷键。更改会自动保存并应用于已打开的标签页。' },
    'reset.all': { en: 'Reset all to defaults', zh: '全部恢复默认' },
    'notes.heading': { en: 'Fixed keys', zh: '固定按键' },
    'notes.esc': { en: '<kbd>Esc</kbd> cancels link hints, find and pending sequences.',
      zh: '<kbd>Esc</kbd> 可取消链接提示、页面查找和等待中的按键序列。' },
    'notes.hints': { en: 'While link hints are showing, letters pick a hint and cannot be rebound.',
      zh: '链接提示显示期间，字母用于选择提示，无法重新绑定。' },
    'notes.fields': { en: 'Shortcuts are ignored while you type in text fields.',
      zh: '在文本输入框中输入时，快捷键不会生效。' },
    'notes.format': { en: 'A shortcut is 1–3 printable characters, for example <kbd>j</kbd>, <kbd>G</kbd> or <kbd>gg</kbd>. Letters are case-sensitive.',
      zh: '快捷键为 1–3 个可打印字符，例如 <kbd>j</kbd>、<kbd>G</kbd> 或 <kbd>gg</kbd>。字母区分大小写。' },
    'group.Scroll': { en: 'Scroll', zh: '滚动' },
    'group.History': { en: 'History', zh: '历史' },
    'group.Tabs': { en: 'Tabs', zh: '标签页' },
    'group.Links': { en: 'Links', zh: '链接' },
    'group.Find': { en: 'Find', zh: '查找' },
    'group.Other': { en: 'Other', zh: '其他' },
    'action.scrollDown': { en: 'Scroll down', zh: '向下滚动' },
    'action.scrollUp': { en: 'Scroll up', zh: '向上滚动' },
    'action.halfPageDown': { en: 'Half page down', zh: '向下翻半页' },
    'action.halfPageUp': { en: 'Half page up', zh: '向上翻半页' },
    'action.scrollTop': { en: 'Scroll to top', zh: '滚动到顶部' },
    'action.scrollBottom': { en: 'Scroll to bottom', zh: '滚动到底部' },
    'action.back': { en: 'Go back', zh: '后退' },
    'action.forward': { en: 'Go forward', zh: '前进' },
    'action.prevTab': { en: 'Previous tab', zh: '上一个标签页' },
    'action.nextTab': { en: 'Next tab', zh: '下一个标签页' },
    'action.closeTab': { en: 'Close tab', zh: '关闭标签页' },
    'action.hints': { en: 'Link hints (current tab)', zh: '链接提示（当前标签页）' },
    'action.hintsNewTab': { en: 'Link hints (new background tab)', zh: '链接提示（新后台标签页）' },
    'action.find': { en: 'Find in page', zh: '在页面中查找' },
    'action.findNext': { en: 'Next match', zh: '下一个匹配' },
    'action.findPrev': { en: 'Previous match', zh: '上一个匹配' },
    'action.copyUrl': { en: 'Copy page URL', zh: '复制页面网址' },
    'action.reload': { en: 'Reload page', zh: '重新加载页面' },
    'action.restoreTab': { en: 'Restore closed tab', zh: '恢复关闭的标签页' },
    'action.focusInput': { en: 'Focus first input', zh: '聚焦第一个输入框' },
    'ui.unbound': { en: 'unbound', zh: '未绑定' },
    'ui.addShortcut': { en: '+ Add shortcut', zh: '+ 添加快捷键' },
    'ui.addShortcut.aria': { en: 'Add a new shortcut', zh: '添加新的快捷键' },
    'ui.action.aria': { en: 'Action', zh: '动作' },
    'ui.choose': { en: 'Choose an action…', zh: '选择动作…' },
    'err.chooseAction': { en: 'Choose an action first.', zh: '请先选择动作。' },
    'ui.reset': { en: 'Reset', zh: '重置' },
    'ui.reset.aria': { en: 'Reset shortcuts for {label}', zh: '重置{label}的快捷键' },
    'ui.edit.aria': { en: 'Edit {seq}', zh: '编辑 {seq}' },
    'ui.remove.aria': { en: 'Remove {seq}', zh: '删除 {seq}' },
    'ui.editor.aria': { en: 'Shortcut for {label}', zh: '{label} 的快捷键' },
    'ui.save.aria': { en: 'Save shortcut', zh: '保存快捷键' },
    'ui.cancel.aria': { en: 'Cancel', zh: '取消' },
    'err.invalid': { en: 'Use 1–3 printable characters, no spaces.', zh: '请使用 1–3 个可打印字符，不能含空格。' },
    'err.dupOther': { en: '“{seq}” is already used by {label}.', zh: '“{seq}”已被{label}使用。' },
    'err.dupSame': { en: '“{seq}” is already added here.', zh: '“{seq}”已在此处添加。' },
    'err.blocks': { en: '“{seq}” would block “{other}” ({label}).', zh: '“{seq}”会阻塞“{other}”（{label}）。' },
    'err.blocked': { en: '“{seq}” is blocked by the shorter shortcut “{short}” ({label}).',
      zh: '“{seq}”被更短的快捷键“{short}”阻塞（{label}）。' },
    'problem.dup': { en: '“{seq}” is bound to several actions: {labels}', zh: '“{seq}”被绑定到多个操作：{labels}' },
    'problem.prefix': { en: '“{seq}” blocks “{other}”', zh: '“{seq}”阻塞“{other}”' },
    'status.saved': { en: 'Saved', zh: '已保存' },
    'status.cannotSave': { en: 'Could not save', zh: '无法保存' },
    'status.reset': { en: 'Reset', zh: '已重置' },
    'status.cannotReset': { en: 'Cannot reset {label}: {reason}', zh: '无法重置{label}：{reason}' },
    'confirm.resetAll': { en: 'Reset all shortcuts to their defaults?', zh: '要将所有快捷键恢复为默认值吗？' },
    'theme.auto': { en: 'Auto', zh: '自动' },
    'theme.light': { en: 'Light', zh: '浅色' },
    'theme.dark': { en: 'Dark', zh: '深色' }
  };
  // localStorage can throw (private mode, disabled storage): keep it contained.
  function store(fn) { try { return fn(); } catch (e) { return null; } }
  function getLang() {
    const saved = store(() => localStorage.getItem(STORAGE_KEY));
    if (LANGS.indexOf(saved) !== -1) return saved;
    const nav = String(navigator.language || '').toLowerCase();
    return nav.indexOf('zh') === 0 ? 'zh' : 'en';
  }
  // Look up `key` in the current language, then English, then the key itself;
  // every `{name}` with a provided vars.name becomes String(vars.name).
  function t(key, vars) {
    const entry = DICT[key];
    let text = entry ? (entry[getLang()] || entry.en) : undefined;
    if (text === undefined) text = key;
    if (vars && typeof vars === 'object') {
      text = text.replace(/\{(\w+)\}/g, (match, name) =>
        Object.prototype.hasOwnProperty.call(vars, name) && vars[name] != null ? String(vars[name]) : match);
    }
    return text;
  }
  // Re-render every static translation hook in the document.
  function applyStatic() {
    const lang = getLang();
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = t('doc.title');
    document.querySelectorAll('[data-lang-choice]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.langChoice === lang));
    });
  }
  const listeners = [];
  function setLang(l) {
    if (LANGS.indexOf(l) === -1) return;
    store(() => localStorage.setItem(STORAGE_KEY, l));
    applyStatic();
    listeners.slice().forEach((cb) => { try { cb(l); } catch (e) { /* ignore */ } });
  }
  function onLang(cb) { if (typeof cb === 'function') listeners.push(cb); return cb; }
  function getTheme() {
    const saved = store(() => localStorage.getItem(THEME_KEY));
    return THEMES.indexOf(saved) !== -1 ? saved : 'auto';
  }
  // 'auto' removes the attribute so the CSS media query follows the system.
  function applyTheme() {
    const theme = getTheme();
    if (theme === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
    if (!document.body) return; // script runs in <head>: buttons may not exist yet
    document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.themeChoice === theme));
    });
  }
  function setTheme(p) {
    if (THEMES.indexOf(p) === -1) return;
    store(() => localStorage.setItem(THEME_KEY, p));
    applyTheme();
  }
  function wire() {
    document.querySelectorAll('[data-lang-choice]').forEach((btn) => {
      btn.addEventListener('click', () => setLang(btn.dataset.langChoice));
    });
    document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
      btn.addEventListener('click', () => setTheme(btn.dataset.themeChoice));
    });
    applyStatic();
    applyTheme();
  }
  // This script runs in <head>, so apply the theme before the body paints.
  applyTheme();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
  V.i18n = { getLang, setLang, t, applyStatic, onLang, getTheme, setTheme };
})();
