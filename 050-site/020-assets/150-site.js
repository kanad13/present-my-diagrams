/**
 * Progressive enhancement for presentmydiagrams.com.
 *
 * Adds a manual light/dark theme toggle (persisted in localStorage) and
 * one-click copy buttons on code blocks, and stops looping video when the
 * reader asks for less motion. Pages stay readable with JS disabled.
 */
(function () {
  var root = document.documentElement;
  var STORAGE_KEY = 'pmd-site-theme';
  var mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');

  function readPref() {
    try {
      var val = localStorage.getItem(STORAGE_KEY);
      return val === 'light' || val === 'dark' ? val : 'system';
    } catch (_err) {
      return 'system';
    }
  }

  function applyTheme(pref) {
    if (pref === 'light' || pref === 'dark') {
      root.setAttribute('data-theme', pref);
    } else {
      root.removeAttribute('data-theme');
    }
    var btn = document.querySelector('[data-site-theme-toggle]');
    if (!btn) return;
    var isDark = pref === 'dark' || (pref === 'system' && Boolean(mq && mq.matches));
    btn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    btn.setAttribute('title', pref === 'system' ? 'Theme: System (click to toggle)' : 'Theme: ' + pref + ' (click to toggle)');
    btn.textContent = isDark ? 'Light' : 'Dark';
  }

  var current = readPref();
  applyTheme(current);

  var nav = document.querySelector('.site-header nav');
  if (nav) {
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'theme-toggle';
    toggle.setAttribute('data-site-theme-toggle', 'true');
    toggle.addEventListener('click', function () {
      var isDark =
        root.getAttribute('data-theme') === 'dark' ||
        (!root.hasAttribute('data-theme') && Boolean(mq && mq.matches));
      current = isDark ? 'light' : 'dark';
      try {
        localStorage.setItem(STORAGE_KEY, current);
      } catch (_err) {
        // Ignore storage errors in restricted browsing modes.
      }
      applyTheme(current);
    });
    nav.appendChild(toggle);
    applyTheme(current);
  }

  if (mq && mq.addEventListener) {
    mq.addEventListener('change', function () {
      if (readPref() === 'system') applyTheme('system');
    });
  }

  // A looping clip must not move for a reader who asks the system for less motion.
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('video[autoplay]').forEach(function (video) {
      video.removeAttribute('autoplay');
      video.pause();
    });
  }

  document.querySelectorAll('pre').forEach(function (pre) {
    var code = pre.querySelector('code');
    if (!code) return;
    var wrap = document.createElement('div');
    wrap.className = 'code-block';
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);

    var copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'copy-btn';
    copy.textContent = 'Copy';
    copy.setAttribute('aria-label', 'Copy code snippet');
    copy.addEventListener('click', function () {
      var text = code.textContent || '';
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(text).then(function () {
        copy.textContent = 'Copied';
        window.setTimeout(function () {
          copy.textContent = 'Copy';
        }, 1600);
      });
    });
    wrap.appendChild(copy);
  });
})();
