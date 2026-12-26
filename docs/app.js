(function () {
  'use strict';

  var LANG_KEY = 'vimfari-lang';
  var THEME_KEY = 'vimfari-theme';
  var DARK_QUERY = '(prefers-color-scheme: dark)';

  var T = {
    en: {
      'doc.title': 'Vimfari — Vim keys for Safari',
      'doc.desc': 'Vimfari is a Vim-style keyboard navigation extension for Safari on macOS. Scroll, follow links, switch tabs and search without leaving the keyboard.',
      'theme.auto': 'Auto', 'theme.light': 'Light', 'theme.dark': 'Dark',
      'hero.title': 'Safari, without the mouse.',
      'hero.lede': 'Vim-style keys for scrolling, links, tabs and search.',
      'hero.download': 'Download for macOS', 'hero.github': 'View on GitHub →',
      'map.title': 'Press a key, or tap one.', 'map.hint': 'Pick a key to see what it does.',
      'map.note': 'Letters are case-sensitive. Shortcuts are ignored while you type in text fields. Rebind any of them in the settings page.',
      'map.all': 'All shortcuts as a list', 'map.unbound': 'Not bound',
      'act.scrollDown': 'Scroll down', 'act.scrollUp': 'Scroll up',
      'act.halfPageDown': 'Half page down', 'act.halfPageUp': 'Half page up',
      'act.scrollTop': 'Scroll to top', 'act.scrollBottom': 'Scroll to bottom',
      'act.back': 'Go back', 'act.forward': 'Go forward',
      'act.prevTab': 'Previous tab', 'act.nextTab': 'Next tab', 'act.closeTab': 'Close tab',
      'act.restoreTab': 'Restore closed tab',
      'act.focusInput': 'Focus first input', 'act.hints': 'Link hints (current tab)', 'act.hintsNewTab': 'Link hints (new background tab)',
      'act.find': 'Find in page', 'act.findNext': 'Next match', 'act.findPrev': 'Previous match',
      'act.copyUrl': 'Copy page URL', 'act.reload': 'Reload page',
      'keys.scroll.title': 'Scroll', 'keys.scroll.jk': 'scroll down / up',
      'keys.scroll.du': 'half page down / up', 'keys.scroll.gg': 'top of page',
      'keys.scroll.gee': 'bottom of page', 'keys.history.title': 'History',
      'keys.history.back': 'back', 'keys.history.forward': 'forward', 'keys.tabs.title': 'Tabs',
      'keys.tabs.prev': 'previous tab', 'keys.tabs.next': 'next tab',
      'keys.tabs.close': 'close tab', 'keys.tabs.restore': 'restore closed tab', 'keys.links.title': 'Links',
      'keys.links.gi': 'focus the first input on the page',
      'keys.links.f': 'show link hints, open in current tab',
      'keys.links.shiftf': 'show link hints, open in new background tab',
      'keys.links.note': 'Then type the letters shown on a hint; hold <kbd>Shift</kbd> to open it in a new background tab; <kbd>Backspace</kbd> edits, <kbd>Esc</kbd> cancels.',
      'keys.find.title': 'Find', 'keys.find.slash': 'find in page (<kbd>Enter</kbd> to search)',
      'keys.find.matches': 'next / previous match', 'keys.other.title': 'Other',
      'keys.other.yy': 'copy page URL', 'keys.other.r': 'reload page',
      'keys.other.esc': 'cancel / leave a field',
      'demo.caption': 'Press f to label every link, then type the letters to follow one.',
      'dl.heading': 'Download', 'dl.button': 'Download Vimfari 1.0.12 for macOS',
      'dl.note': 'Not notarized by Apple, so macOS and Safari need a few extra steps — see the install guide.',
      'spec.version': 'Version', 'spec.requires': 'Requires', 'spec.requires.v': 'macOS 12 or later',
      'spec.runs': 'Runs on', 'spec.runs.v': 'Apple Silicon and Intel', 'spec.size': 'Size',
      'spec.signature': 'Signature', 'spec.signature.v': 'Ad-hoc, not notarized', 'spec.sha': 'SHA-256',
      'cl.heading': 'Changelog',
      'cl.v112': 'Link hints show lowercase letters for f and uppercase for F. After f, hold Shift while typing a hint letter to open the link in a new background tab.',
      'cl.v111': 'Icons now have transparent corners. The extension, app and favicon no longer carry a white background; the iOS touch icon is full-bleed.',
      'cl.v110': 'Link hints now include clickable elements bound in JavaScript (Vue @click, React onClick): menu items, tabs and other cursor:pointer elements without an href.',
      'cl.v109': 'Scroll keys (j / k / d / u / gg / G) now work on single-page apps that scroll an inner container instead of the page.',
      'cl.v108': 'X (Shift+x) reopens the last closed tab, repeatedly. Rebindable in settings.',
      'cl.v107': 'Settings page shows the version number, and one global Add shortcut button replaces the add button on every row.',
      'cl.v106': 'gi focuses the first text input or textarea on the page.',
      'cl.v105': 'Link hints skip links covered by sticky headers or overlays, and label partly covered links on their visible part.',
      'cl.v104': 'Link hints refresh after scrolling and cover summary toggles.',
      'cl.v103': 'Settings page in English / Chinese and Auto / Light / Dark theme. Link hints no longer move the page.',
      'cl.v102': 'Link-hint labels follow their elements when the page scrolls or resizes.',
      'cl.v101': 'Settings page for editing shortcuts, r to reload the page, and an app icon.',
      'cl.v100': 'First release: Vim-style keyboard navigation for Safari on macOS 12 or later.',
      'install.heading': 'Install guide',
      'install.step1': 'Download and unzip, then move Vimfari.app to Applications.',
      'install.step2': 'Open Terminal and remove the quarantine flag:',
      'install.step3': 'Open Vimfari.app once. If macOS still blocks it, right-click the app and choose Open.',
      'install.step4': 'In Safari open Settings → Advanced and tick “Show features for web developers”, then choose Develop → Allow Unsigned Extensions. Safari resets this each time it quits, so repeat it after restarting Safari.',
      'install.step5': 'Open Safari Settings → Extensions, tick Vimfari, then choose “Always Allow on Every Website”.',
      'install.step6': 'Open any page and press <kbd>j</kbd> / <kbd>k</kbd> to test.',
      'src.title': 'Build from source instead', 'src.step1': 'Clone the repository.',
      'src.step2': 'Build it, replacing <code class="inline">&lt;your team id&gt;</code> with your own Apple developer team identifier.',
      'src.step3': 'Copy the built <code class="inline">Vimfari.app</code> from <code class="inline">xcode/build/Build/Products/Debug</code> to <code class="inline">~/Applications</code> and open it once.',
      'src.note': 'After rebuilding, delete the copy in the build folder so Safari does not list a duplicate.',
      'footer.note': 'Vimfari is a small open-source project. <a href="https://github.com/ehaagwlke/vimfari">Source on GitHub</a>.',
      'cli.copy': 'Copy', 'cli.copied': 'Copied', 'cli.failed': 'Copy failed', 'cli.copyAria': 'Copy command'
    },
    zh: {
      'doc.title': 'Vimfari — 适用于 Safari 的 Vim 按键',
      'doc.desc': 'Vimfari 是适用于 macOS 上 Safari 的 Vim 风格键盘导航扩展。无需离开键盘即可滚动、跟踪链接、切换标签页和搜索。',
      'theme.auto': '自动', 'theme.light': '浅色', 'theme.dark': '深色',
      'hero.title': '无需鼠标的 Safari。',
      'hero.lede': 'Vim 风格按键：滚动、点链接、切标签页、搜索。',
      'hero.download': '下载 macOS 版', 'hero.github': '在 GitHub 上查看 →',
      'map.title': '按一个键，或点一个键。', 'map.hint': '选一个键，看看它做什么。',
      'map.note': '字母区分大小写。在输入框中打字时快捷键会被忽略。这些快捷键都可以在设置页面重新绑定。',
      'map.all': '以列表查看全部快捷键', 'map.unbound': '未绑定',
      'act.scrollDown': '向下滚动', 'act.scrollUp': '向上滚动',
      'act.halfPageDown': '向下翻半页', 'act.halfPageUp': '向上翻半页',
      'act.scrollTop': '回到页面顶部', 'act.scrollBottom': '跳到页面底部',
      'act.back': '后退', 'act.forward': '前进',
      'act.prevTab': '上一个标签页', 'act.nextTab': '下一个标签页', 'act.closeTab': '关闭标签页',
      'act.restoreTab': '恢复关闭的标签页',
      'act.focusInput': '聚焦第一个输入框', 'act.hints': '链接提示（当前标签页）', 'act.hintsNewTab': '链接提示（新的后台标签页）',
      'act.find': '在页面中查找', 'act.findNext': '下一个匹配项', 'act.findPrev': '上一个匹配项',
      'act.copyUrl': '复制页面网址', 'act.reload': '重新加载页面',
      'keys.scroll.title': '滚动', 'keys.scroll.jk': '向下 / 向上滚动',
      'keys.scroll.du': '向下 / 向上翻半页', 'keys.scroll.gg': '回到页面顶部',
      'keys.scroll.gee': '跳到页面底部', 'keys.history.title': '历史',
      'keys.history.back': '后退', 'keys.history.forward': '前进', 'keys.tabs.title': '标签页',
      'keys.tabs.prev': '上一个标签页', 'keys.tabs.next': '下一个标签页',
      'keys.tabs.close': '关闭标签页', 'keys.tabs.restore': '恢复关闭的标签页', 'keys.links.title': '链接',
      'keys.links.gi': '聚焦页面上的第一个输入框',
      'keys.links.f': '显示链接提示，在当前标签页打开',
      'keys.links.shiftf': '显示链接提示，在新的后台标签页打开',
      'keys.links.note': '然后输入提示上显示的字母；按住 <kbd>Shift</kbd> 在新后台标签页打开；<kbd>Backspace</kbd> 修改，<kbd>Esc</kbd> 取消。',
      'keys.find.title': '查找', 'keys.find.slash': '在页面中查找（按 <kbd>Enter</kbd> 开始查找）',
      'keys.find.matches': '下一个 / 上一个匹配项', 'keys.other.title': '其他',
      'keys.other.yy': '复制页面网址', 'keys.other.r': '重新加载页面',
      'keys.other.esc': '取消 / 离开输入框',
      'demo.caption': '按 f 为每个链接标上提示，然后输入对应字母即可打开。',
      'dl.heading': '下载', 'dl.button': '下载适用于 macOS 的 Vimfari 1.0.12',
      'dl.note': '未经 Apple 公证，因此 macOS 和 Safari 需要几个额外步骤 —— 详见安装指南。',
      'spec.version': '版本', 'spec.requires': '系统要求', 'spec.requires.v': 'macOS 12 或更高版本',
      'spec.runs': '运行于', 'spec.runs.v': 'Apple Silicon 与 Intel', 'spec.size': '大小',
      'spec.signature': '签名', 'spec.signature.v': '临时签名，未经公证', 'spec.sha': 'SHA-256',
      'cl.heading': '更新日志',
      'cl.v112': '链接提示按 f 显示小写字母，按 F 显示大写字母。按 f 后按住 Shift 输入提示字母，会在新的后台标签页打开链接。',
      'cl.v111': '图标四角改为透明。扩展图标、应用图标和 favicon 不再带白色底；iOS 主屏图标改为满版背景。',
      'cl.v110': '链接提示现在包含由 JavaScript 绑定的可点击元素（Vue @click、React onClick）：无 href 的菜单项、标签页和其它 cursor:pointer 元素。',
      'cl.v109': '滚动按键（j / k / d / u / gg / G）现在也适用于由内部容器滚动的单页应用。',
      'cl.v108': 'X（Shift+x）可重复恢复最近关闭的标签页，可在设置页重新绑定。',
      'cl.v107': '设置页显示版本号，并用一个全局「添加」快捷方式按钮替代每行的添加按钮。',
      'cl.v106': 'gi 聚焦页面上第一个文本输入框或文本域。',
      'cl.v105': '链接提示跳过被吸顶栏或浮层遮挡的链接，部分遮挡的链接只标注可见部分。',
      'cl.v104': '滚动后刷新链接提示，并支持 summary 折叠开关。',
      'cl.v103': '设置页支持英文 / 中文和自动 / 浅色 / 深色主题。链接提示不再让页面跳动。',
      'cl.v102': '页面滚动或缩放时，链接提示标签跟随对应元素。',
      'cl.v101': '新增快捷键设置页、r 重新加载页面和应用图标。',
      'cl.v100': '首个版本：适用于 macOS 12 及以上 Safari 的 Vim 风格键盘导航。',
      'install.heading': '安装指南',
      'install.step1': '下载并解压，然后把 Vimfari.app 移到「应用程序」文件夹。',
      'install.step2': '打开「终端」，移除隔离标记：',
      'install.step3': '先打开一次 Vimfari.app。如果 macOS 仍然阻止，请右键点击该应用并选择「打开」。',
      'install.step4': '在 Safari 中打开「设置」→「高级」，勾选「显示网页开发者功能」，然后选择「开发」→「允许未签名的扩展」。Safari 每次退出都会重置此项，因此重启 Safari 后需要重复一遍。',
      'install.step5': '打开 Safari「设置」→「扩展」，勾选 Vimfari，然后选择「在所有网站上始终允许」。',
      'install.step6': '打开任意页面，按 <kbd>j</kbd> / <kbd>k</kbd> 测试。',
      'src.title': '改为从源码构建', 'src.step1': '克隆代码仓库。',
      'src.step2': '然后构建，把 <code class="inline">&lt;your team id&gt;</code> 换成你自己的 Apple 开发者团队标识符。',
      'src.step3': '把构建出的 <code class="inline">Vimfari.app</code> 从 <code class="inline">xcode/build/Build/Products/Debug</code> 复制到 <code class="inline">~/Applications</code>，并打开一次。',
      'src.note': '重新构建后，请删除构建文件夹中的那份副本，以免 Safari 列出重复的扩展。',
      'footer.note': 'Vimfari 是一个小型开源项目。<a href="https://github.com/ehaagwlke/vimfari">GitHub 上的源码</a>。',
      'cli.copy': '复制', 'cli.copied': '已复制', 'cli.failed': '复制失败', 'cli.copyAria': '复制命令'
    }
  };

  /* ---------- helpers ---------- */

  function read(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function write(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* storage unavailable */ }
  }

  function each(selector, fn) {
    var nodes = document.querySelectorAll(selector);
    for (var i = 0; i < nodes.length; i++) fn(nodes[i], i);
  }

  function pick(lang, key) {
    var dict = T[lang] || T.en;
    var value = dict[key];
    if (value === undefined) value = T.en[key];
    return value;
  }

  /* ---------- language ---------- */

  var lang = 'en';

  function detectLang() {
    var saved = read(LANG_KEY);
    if (saved === 'en' || saved === 'zh') return saved;
    var nav = (navigator.language || '').toLowerCase();
    return nav.indexOf('zh') === 0 ? 'zh' : 'en';
  }

  function applyLang(next) {
    var l = (next === 'zh' || next === 'en') ? next : detectLang();
    lang = l;

    each('[data-i18n]', function (el) {
      var value = T[l] && T[l][el.getAttribute('data-i18n')];
      if (typeof value === 'string') el.textContent = value;
    });

    each('[data-i18n-html]', function (el) {
      var value = T[l] && T[l][el.getAttribute('data-i18n-html')];
      if (typeof value === 'string') el.innerHTML = value;
    });

    document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en';

    var title = pick(l, 'doc.title');
    if (typeof title === 'string') document.title = title;

    var desc = pick(l, 'doc.desc');
    var meta = document.getElementById('doc-desc');
    if (typeof desc === 'string' && meta) meta.setAttribute('content', desc);

    each('[data-lang-choice]', function (el) {
      el.setAttribute('aria-pressed', el.getAttribute('data-lang-choice') === l ? 'true' : 'false');
    });

    renderReadout();
    each('.cli-wrap > .copy-btn', refreshCopyBtn);
  }

  each('[data-lang-choice]', function (el) {
    el.addEventListener('click', function () {
      var choice = el.getAttribute('data-lang-choice');
      if (choice !== 'en' && choice !== 'zh') return;
      write(LANG_KEY, choice);
      applyLang(choice);
    });
  });

  /* ---------- theme ---------- */

  var mq = window.matchMedia ? window.matchMedia(DARK_QUERY) : null;

  function currentPref() {
    var p = read(THEME_KEY);
    return (p === 'light' || p === 'dark' || p === 'auto') ? p : 'auto';
  }

  function resolveTheme(pref) {
    if (pref === 'light' || pref === 'dark') return pref;
    return mq && mq.matches ? 'dark' : 'light';
  }

  function applyTheme(pref) {
    var p = (pref === 'light' || pref === 'dark') ? pref : 'auto';
    document.documentElement.dataset.theme = resolveTheme(p);
    each('[data-theme-choice]', function (el) {
      el.setAttribute('aria-pressed', el.getAttribute('data-theme-choice') === p ? 'true' : 'false');
    });
    return p;
  }

  each('[data-theme-choice]', function (el) {
    el.addEventListener('click', function () {
      var pref = el.getAttribute('data-theme-choice');
      if (pref !== 'auto' && pref !== 'light' && pref !== 'dark') return;
      write(THEME_KEY, pref);
      applyTheme(pref);
    });
  });

  if (mq) {
    var onSchemeChange = function () {
      if (currentPref() === 'auto') applyTheme('auto');
    };
    if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onSchemeChange);
    else if (typeof mq.addListener === 'function') mq.addListener(onSchemeChange);
  }

  /* ---------- keyboard map ---------- */

  var mapEl = document.getElementById('map');
  var readout = document.getElementById('readout');
  var shiftToggle = document.getElementById('shift-toggle');
  var layer = 'base';
  var activeKey = null;

  /* Readout: <kbd>seq-or-key</kbd> — label, built from DOM nodes only. */
  function renderReadout(key) {
    if (key) activeKey = key;
    if (!readout || !activeKey) return;
    var k = activeKey;
    while (readout.firstChild) readout.removeChild(readout.firstChild);
    var cap = document.createElement('kbd');
    cap.textContent = k.getAttribute('data-seq') || k.getAttribute('data-key') || '';
    readout.appendChild(cap);
    var act = k.getAttribute('data-act');
    var label = act ? pick(lang, 'act.' + act) : pick(lang, 'map.unbound');
    readout.appendChild(document.createTextNode(' — ' + label));
  }

  function setLayer(next) {
    layer = next === 'shift' ? 'shift' : 'base';
    if (mapEl) mapEl.setAttribute('data-layer', layer);
    each('.kb', function (kb) {
      kb.hidden = kb.getAttribute('data-layer') !== layer;
    });
    if (shiftToggle) shiftToggle.setAttribute('aria-pressed', layer === 'shift' ? 'true' : 'false');
  }

  /* one group filter at a time; clicking the active chip clears it */
  each('.chip[data-filter]', function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.getAttribute('data-filter');
      if (mapEl) {
        if (mapEl.getAttribute('data-filter') === f) mapEl.removeAttribute('data-filter');
        else mapEl.setAttribute('data-filter', f);
      }
      var current = mapEl ? mapEl.getAttribute('data-filter') : null;
      each('.chip[data-filter]', function (other) {
        other.setAttribute('aria-pressed',
          other.getAttribute('data-filter') === current ? 'true' : 'false');
      });
    });
  });

  if (shiftToggle) {
    shiftToggle.addEventListener('click', function () {
      setLayer(layer === 'shift' ? 'base' : 'shift');
    });
  }

  each('.key', function (key) {
    var show = function () { renderReadout(key); };
    key.addEventListener('click', show);
    key.addEventListener('pointerenter', show);
    key.addEventListener('focus', show);
  });

  function inField(el) {
    if (!el || !el.tagName) return false;
    var tag = el.tagName.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
    if (el.isContentEditable) return true;
    return !!(el.closest && el.closest('[contenteditable]'));
  }

  function visibleKey(character) {
    var nodes = document.querySelectorAll('.kb[data-layer="' + layer + '"] .key');
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].getAttribute('data-key') === character) return nodes[i];
    }
    return null;
  }

  function flash(key) {
    key.classList.add('is-hit');
    if (key.hitTimer) clearTimeout(key.hitTimer);
    key.hitTimer = setTimeout(function () { key.classList.remove('is-hit'); }, 280);
  }

  /* physical keyboard: mirror the map, never preventDefault */
  document.addEventListener('keydown', function (e) {
    if (inField(e.target)) return;
    if (e.key === 'Shift') { setLayer('shift'); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var key = visibleKey(e.key);
    if (key && key.hasAttribute('data-bound')) {
      flash(key);
      renderReadout(key);
    }
  });

  document.addEventListener('keyup', function (e) {
    if (e.key === 'Shift' && !inField(e.target)) setLayer('base');
  });

  /* ---------- cli blocks ---------- */
  var CLI_TOKEN = /("[^"]*"|'[^']*'|<[^>]*>)/g;  /* quoted strings and <placeholders>, spaces included */

  function wordKind(w) {
    if (/^-[A-Za-z-]/.test(w)) return 'flag';
    if (/^\$\{?\w+\}?$/.test(w) || /<[^>]+>/.test(w)) return 'var';
    return (w.indexOf('/') > -1 || /^[~.]/.test(w)) ? 'path' : null;
  }

  /* rebuild a <code> block from text nodes and <span class="tok tok-X">; textContent is unchanged */
  function highlight(codeEl) {
    var text = codeEl.textContent, pieces = [], first = true;
    function words(chunk) {
      var re = /\S+/g, last = 0, m, kind;
      while ((m = re.exec(chunk))) {
        if (m.index > last) pieces.push([chunk.slice(last, m.index), null]);
        kind = first ? 'cmd' : wordKind(m[0]); first = false;
        pieces.push([m[0], kind]); last = m.index + m[0].length;
      }
      if (last < chunk.length) pieces.push([chunk.slice(last), null]);
    }
    CLI_TOKEN.lastIndex = 0; var last = 0, m;
    while ((m = CLI_TOKEN.exec(text))) {
      words(text.slice(last, m.index));
      pieces.push([m[0], first ? 'cmd' : (m[0].charAt(0) === '<' ? 'var' : 'string')]);
      first = false; last = m.index + m[0].length;
    }
    words(text.slice(last));
    while (codeEl.firstChild) codeEl.removeChild(codeEl.firstChild);
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      if (!p[1]) { codeEl.appendChild(document.createTextNode(p[0])); continue; }
      var span = codeEl.appendChild(document.createElement('span'));
      span.className = 'tok tok-' + p[1]; span.textContent = p[0];
    }
  }

  function fallbackCopy(text) {
    var area = document.createElement('textarea'), ok = false;
    area.value = text; area.setAttribute('readonly', 'readonly');
    area.style.cssText = 'position:fixed;top:-1000px;opacity:0'; document.body.appendChild(area);
    try { area.select(); ok = document.execCommand('copy') === true; } catch (e) { ok = false; }
    if (area.parentNode) area.parentNode.removeChild(area);
    return ok;
  }

  function copyText(text, done) {
    var clip = navigator.clipboard, pending = null;
    if (clip && typeof clip.writeText === 'function' && window.isSecureContext !== false) {
      try { pending = clip.writeText(text); } catch (e) { pending = null; }
    }
    if (!pending || typeof pending.then !== 'function') { done(fallbackCopy(text)); return; }
    pending.then(function () { done(true); }, function () { done(fallbackCopy(text)); });
  }

  function refreshCopyBtn(btn) {
    var s = btn.copyState || null;
    var key = s === 'copied' ? 'cli.copied' : s === 'failed' ? 'cli.failed' : 'cli.copy';
    btn.textContent = pick(lang, key);
    btn.setAttribute('aria-label', pick(lang, s ? key : 'cli.copyAria'));
  }

  function flashCopy(btn, ok) {
    if (btn.copyTimer) clearTimeout(btn.copyTimer);
    btn.copyState = ok ? 'copied' : 'failed'; btn.classList.toggle('is-copied', !!ok);
    refreshCopyBtn(btn);
    btn.copyTimer = setTimeout(function () {
      btn.copyTimer = null; btn.copyState = null; btn.classList.remove('is-copied'); refreshCopyBtn(btn);
    }, 1600);
  }

  function initCli() {
    each('pre.cli', function (pre) {
      var code = pre.querySelector('code');
      if (!code) return;
      pre.dataset.cmd = code.textContent;  /* stash the original before highlighting */
      highlight(code);
      var wrap = document.createElement('div');
      wrap.className = 'cli-wrap';
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);
      var btn = wrap.appendChild(document.createElement('button'));
      btn.type = 'button'; btn.className = 'copy-btn'; btn.copyState = null; refreshCopyBtn(btn);
      btn.addEventListener('click', function () {
        copyText(pre.dataset.cmd || '', function (ok) { flashCopy(btn, ok); });
      });
    });
  }

  /* ---------- startup ---------- */

  setLayer('base');
  initCli();
  applyLang(detectLang());
  applyTheme(currentPref());
})();
