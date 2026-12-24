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
      'hero.tagline': 'Vim-style keyboard navigation for Safari on macOS.',
      'hero.sub': 'Scroll, follow links, switch tabs and search without leaving the keyboard.',
      'hero.github': 'View on GitHub', 'hero.download': 'Download for macOS',
      'demo.caption': 'Press f to label every link, then type the letters to follow one.',
      'keys.heading': 'Keys', 'keys.scroll.title': 'Scroll', 'keys.scroll.jk': 'scroll down / up',
      'keys.scroll.du': 'half page down / up', 'keys.scroll.gg': 'top of page',
      'keys.scroll.gee': 'bottom of page', 'keys.history.title': 'History',
      'keys.history.back': 'back', 'keys.history.forward': 'forward', 'keys.tabs.title': 'Tabs',
      'keys.tabs.prev': 'previous tab', 'keys.tabs.next': 'next tab',
      'keys.tabs.close': 'close tab', 'keys.links.title': 'Links',
      'keys.links.f': 'show link hints, open in current tab',
      'keys.links.shiftf': 'show link hints, open in new background tab',
      'keys.links.note': 'Then type the letters shown on a hint; <kbd>Backspace</kbd> edits, <kbd>Esc</kbd> cancels.',
      'keys.find.title': 'Find', 'keys.find.slash': 'find in page (<kbd>Enter</kbd> to search)',
      'keys.find.matches': 'next / previous match', 'keys.other.title': 'Other',
      'keys.other.yy': 'copy page URL', 'keys.other.r': 'reload page', 'keys.other.esc': 'cancel / leave a field',
      'keys.note': 'Keys are ignored while you type in text fields.', 'dl.heading': 'Download',
      'dl.button': 'Download Vimfari 1.0 for macOS',
      'dl.meta': 'macOS 12 or later · Apple Silicon and Intel · 534 KB', 'dl.sha': 'SHA-256',
      'install.heading': 'Install guide',
      'install.note': 'Vimfari is not notarized by Apple (it is built without a paid developer account), so macOS and Safari need a few extra steps.',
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
      'footer.note': 'Vimfari is a small open-source project. <a href="https://github.com/ehaagwlke/vimfari">Source on GitHub</a>.'
    },
    zh: {
      'doc.title': 'Vimfari — 适用于 Safari 的 Vim 按键',
      'doc.desc': 'Vimfari 是适用于 macOS 上 Safari 的 Vim 风格键盘导航扩展。无需离开键盘即可滚动、跟踪链接、切换标签页和搜索。',
      'theme.auto': '自动', 'theme.light': '浅色', 'theme.dark': '深色',
      'hero.tagline': '适用于 macOS 上 Safari 的 Vim 风格键盘导航。', 'hero.sub': '无需离开键盘即可滚动、跟踪链接、切换标签页和搜索。',
      'hero.github': '在 GitHub 上查看', 'hero.download': '下载 macOS 版',
      'demo.caption': '按 f 为每个链接标上提示，然后输入对应字母即可打开。', 'keys.heading': '按键',
      'keys.scroll.title': '滚动', 'keys.scroll.jk': '向下 / 向上滚动', 'keys.scroll.du': '向下 / 向上翻半页',
      'keys.scroll.gg': '回到页面顶部', 'keys.scroll.gee': '跳到页面底部', 'keys.history.title': '历史',
      'keys.history.back': '后退', 'keys.history.forward': '前进', 'keys.tabs.title': '标签页',
      'keys.tabs.prev': '上一个标签页', 'keys.tabs.next': '下一个标签页', 'keys.tabs.close': '关闭标签页',
      'keys.links.title': '链接', 'keys.links.f': '显示链接提示，在当前标签页打开',
      'keys.links.shiftf': '显示链接提示，在新的后台标签页打开',
      'keys.links.note': '然后输入提示上显示的字母；<kbd>Backspace</kbd> 修改，<kbd>Esc</kbd> 取消。',
      'keys.find.title': '查找', 'keys.find.slash': '在页面中查找（按 <kbd>Enter</kbd> 开始查找）',
      'keys.find.matches': '下一个 / 上一个匹配项', 'keys.other.title': '其他', 'keys.other.yy': '复制页面网址', 'keys.other.r': '重新加载页面',
      'keys.other.esc': '取消 / 离开输入框', 'keys.note': '在输入框内输入时，这些按键不生效。', 'dl.heading': '下载',
      'dl.button': '下载适用于 macOS 的 Vimfari 1.0',
      'dl.meta': 'macOS 12 或更高版本 · Apple Silicon 与 Intel · 534 KB', 'dl.sha': 'SHA-256',
      'install.heading': '安装指南',
      'install.note': 'Vimfari 未经 Apple 公证（它是在没有付费开发者账号的情况下构建的），因此 macOS 和 Safari 需要几个额外步骤。',
      'install.step1': '下载并解压，然后把 Vimfari.app 移到「应用程序」文件夹。', 'install.step2': '打开「终端」，移除隔离标记：',
      'install.step3': '先打开一次 Vimfari.app。如果 macOS 仍然阻止，请右键点击该应用并选择「打开」。',
      'install.step4': '在 Safari 中打开「设置」→「高级」，勾选「显示网页开发者功能」，然后选择「开发」→「允许未签名的扩展」。Safari 每次退出都会重置此项，因此重启 Safari 后需要重复一遍。',
      'install.step5': '打开 Safari「设置」→「扩展」，勾选 Vimfari，然后选择「在所有网站上始终允许」。',
      'install.step6': '打开任意页面，按 <kbd>j</kbd> / <kbd>k</kbd> 测试。', 'src.title': '改为从源码构建',
      'src.step1': '克隆代码仓库。',
      'src.step2': '然后构建，把 <code class="inline">&lt;your team id&gt;</code> 换成你自己的 Apple 开发者团队标识符。',
      'src.step3': '把构建出的 <code class="inline">Vimfari.app</code> 从 <code class="inline">xcode/build/Build/Products/Debug</code> 复制到 <code class="inline">~/Applications</code>，并打开一次。',
      'src.note': '重新构建后，请删除构建文件夹中的那份副本，以免 Safari 列出重复的扩展。',
      'footer.note': 'Vimfari 是一个小型开源项目。<a href="https://github.com/ehaagwlke/vimfari">GitHub 上的源码</a>。'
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

  function detectLang() {
    var saved = read(LANG_KEY);
    if (saved === 'en' || saved === 'zh') return saved;
    var nav = (navigator.language || '').toLowerCase();
    return nav.indexOf('zh') === 0 ? 'zh' : 'en';
  }

  function applyLang(lang) {
    var l = (lang === 'zh' || lang === 'en') ? lang : detectLang();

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
  }

  each('[data-lang-choice]', function (el) {
    el.addEventListener('click', function () {
      var lang = el.getAttribute('data-lang-choice');
      if (lang !== 'en' && lang !== 'zh') return;
      write(LANG_KEY, lang);
      applyLang(lang);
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

  /* ---------- startup ---------- */

  applyLang(detectLang());
  applyTheme(currentPref());
})();
