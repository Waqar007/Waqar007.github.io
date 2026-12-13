/* Waqar Tanveer · site behaviour (v3). Plain JavaScript, no dependencies, no tracking. */
(function () {
  'use strict';

  var root = document.documentElement;
  var each = function (selector, fn, scope) {
    Array.prototype.forEach.call((scope || document).querySelectorAll(selector), fn);
  };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Colour theme ---------- */
  var themeBtn = document.querySelector('.theme-toggle');

  function isDark() { return root.getAttribute('data-theme') === 'dark'; }

  function labelThemeButton() {
    if (!themeBtn) return;
    var label = isDark() ? 'Switch to light theme' : 'Switch to dark theme';
    themeBtn.setAttribute('aria-label', label);
    themeBtn.setAttribute('title', label);
  }

  if (themeBtn) {
    labelThemeButton();
    themeBtn.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) { /* storage may be blocked */ }
      labelThemeButton();
    });
  }

  // Follow the system setting until the visitor picks a theme.
  if (window.matchMedia) {
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)');
    var followSystem = function (e) {
      var saved = null;
      try { saved = localStorage.getItem('theme'); } catch (err) { /* ignore */ }
      if (!saved) {
        root.setAttribute('data-theme', e.matches ? 'dark' : 'light');
        labelThemeButton();
      }
    };
    if (systemDark.addEventListener) systemDark.addEventListener('change', followSystem);
    else if (systemDark.addListener) systemDark.addListener(followSystem);
  }

  /* ---------- Email links ----------
     The address is assembled here so it never appears whole in the HTML,
     which keeps it away from simple scrapers. */
  each('.js-email', function (a) {
    var address = a.getAttribute('data-u') + '@' + a.getAttribute('data-d');
    a.setAttribute('href', 'mailto:' + address);
    var text = a.querySelector('.js-email-text');
    if (text) text.textContent = address;
  });

  /* ---------- Mobile menu ---------- */
  var nav = document.querySelector('.nav');
  var menuBtn = document.querySelector('.nav-toggle');

  function setMenu(open) {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  if (nav && menuBtn) {
    menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    each('.nav-links a', function (a) { a.addEventListener('click', function () { setMenu(false); }); }, nav);
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('open') && !nav.contains(e.target)) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
    });
  }

  /* ---------- Header, progress bar, back-to-top and current-section highlight ---------- */
  var header = document.querySelector('.site-header');
  var bar = document.querySelector('.progress span');
  var toTop = document.querySelector('.to-top');
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav-links a[href^="#"]'));
  var sections = links
    .map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); })
    .filter(Boolean);

  function update() {
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (header) header.classList.toggle('scrolled', y > 8);
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    if (toTop) toTop.classList.toggle('show', y > 700);
    if (!sections.length) return;

    // The current section is the last one whose top has passed a line 35% down the window.
    var line = window.innerHeight * 0.35;
    var current = sections[0];
    sections.forEach(function (s) { if (s.getBoundingClientRect().top <= line) current = s; });
    if (y >= max - 4 && max > 0) current = sections[sections.length - 1];

    links.forEach(function (a) {
      if (a.getAttribute('href') === '#' + current.id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { ticking = false; update(); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      var brand = document.querySelector('.brand');
      if (brand) brand.focus({ preventScroll: true });
    });
  }

  /* ---------- Abstract and Cite panels ---------- */
  each('.js-toggle', function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    btn.addEventListener('click', function () {
      var open = !panel.classList.contains('open');
      panel.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  /* Links that point at a hidden panel (e.g. the "3 open datasets" figure -> #datasets)
     open it first, so the page can scroll to it. */
  function openPanel(panel) {
    if (!panel || panel.classList.contains('open')) return;
    panel.classList.add('open');
    each('[aria-controls="' + panel.id + '"]', function (b) { b.setAttribute('aria-expanded', 'true'); });
  }
  function panelFor(hash) {
    var el = hash && hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
    return el && el.classList.contains('panel') ? el : null;
  }
  each('a[href^="#"]', function (a) {
    a.addEventListener('click', function () { openPanel(panelFor(a.getAttribute('href'))); });
  });
  window.addEventListener('hashchange', function () { openPanel(panelFor(location.hash)); });
  var startPanel = panelFor(location.hash);
  if (startPanel) { openPanel(startPanel); startPanel.scrollIntoView(); }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(area);
      if (ok) resolve(); else reject(new Error('copy failed'));
    });
  }

  each('.js-copy', function (btn) {
    var original = btn.textContent;
    var timer = null;
    function say(message) {
      btn.textContent = message;
      clearTimeout(timer);
      timer = setTimeout(function () { btn.textContent = original; }, 1800);
    }
    btn.addEventListener('click', function () {
      var code = btn.parentNode.querySelector('code');
      if (!code) return;
      copyText(code.textContent).then(
        function () { say('Copied'); },
        function () {
          // Select the entry so it can be copied by hand.
          var range = document.createRange();
          range.selectNodeContents(code);
          var selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
          say('Press Ctrl+C');
        }
      );
    });
  });

  /* ---------- Figure viewer ----------
     Without JavaScript (or without <dialog>), the links simply open the image. */
  var box = document.querySelector('.lightbox');
  var zooms = Array.prototype.slice.call(document.querySelectorAll('.js-zoom'));

  if (box && typeof box.showModal === 'function' && zooms.length) {
    var boxImg = box.querySelector('img');
    var boxCap = box.querySelector('figcaption');
    var index = 0;
    var opener = null;

    var show = function (i) {
      index = (i + zooms.length) % zooms.length;
      var link = zooms[index];
      var thumb = link.querySelector('img');
      boxImg.src = link.getAttribute('href');
      boxImg.alt = thumb ? thumb.alt : '';
      // Same caption as shown under the figure on the page (taken from the paper).
      var cap = link.parentNode.querySelector('figcaption');
      boxCap.innerHTML = cap ? cap.innerHTML : '';
    };

    zooms.forEach(function (link, i) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        opener = link;
        show(i);
        box.showModal();
      });
    });

    box.querySelector('.lb-close').addEventListener('click', function () { box.close(); });
    box.querySelector('.lb-prev').addEventListener('click', function () { show(index - 1); });
    box.querySelector('.lb-next').addEventListener('click', function () { show(index + 1); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); }); // click on the backdrop
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
    });
    box.addEventListener('close', function () { if (opener) opener.focus({ preventScroll: true }); });
  }

  /* ---------- Count-up figures and gentle reveal on scroll ---------- */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var countUp = function (el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var decimals = (el.getAttribute('data-count').split('.')[1] || '').length;
      var suffix = el.getAttribute('data-suffix') || '';
      var finalText = el.textContent;
      var start = null;
      var done = false;
      var step = function (t) {
        if (done) return;
        if (start === null) start = t;
        var p = Math.min(1, (t - start) / 900);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = p < 1 ? (target * eased).toFixed(decimals) + suffix : finalText;
        if (p < 1) window.requestAnimationFrame(step);
        else done = true;
      };
      window.requestAnimationFrame(step);
      // If animation frames are paused (background tab), never leave a partial number.
      setTimeout(function () { done = true; el.textContent = finalText; }, 1400);
    };

    var revealTargets = document.querySelectorAll('.stat, .news, .card, .pub, .tl-item, .skill-group, .checklist, .edu-item, .awards li, .contact-card');
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add('in');
        var num = el.querySelector && el.querySelector('[data-count]');
        if (num) countUp(num);
        observer.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    Array.prototype.forEach.call(revealTargets, function (el) {
      // Items already on screen at load are shown at once, so nothing flickers.
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) {
        var num = el.querySelector('[data-count]');
        if (num) countUp(num);
        return;
      }
      el.classList.add('reveal');
      observer.observe(el);
    });
  }
})();
