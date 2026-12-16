(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var root = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Theme: system default, saved choice, animated circular reveal, cancellable. */
  var tbtn = $('[data-theme-toggle]'), metaTheme = $('meta[name="theme-color"]'), vt = null;
  var cv = document.createElement('canvas'); cv.width = cv.height = 1;
  function hex(v) {
    try { var x = cv.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, 1, 1); x.fillStyle = v; x.fillRect(0, 0, 1, 1); var d = x.getImageData(0, 0, 1, 1).data; return '#' + [d[0], d[1], d[2]].map(function (n) { return ('0' + n.toString(16)).slice(-2); }).join(''); } catch (e) { return '#0b0f1a'; }
  }
  function syncTheme() {
    var t = root.dataset.theme;
    if (tbtn) tbtn.setAttribute('aria-label', 'Switch to ' + (t === 'light' ? 'dark' : 'light') + ' theme');
    if (metaTheme) metaTheme.setAttribute('content', hex(getComputedStyle(root).getPropertyValue('--color-paper').trim()));
  }
  function setTheme(t, x, y, keep) {
    var apply = function () { root.dataset.theme = t; if (!keep) { try { localStorage.setItem('theme', t); } catch (e) {} } syncTheme(); };
    if (vt && vt.skipTransition) { try { vt.skipTransition(); } catch (e) {} }
    if (!document.startViewTransition || reduce) { apply(); return; }
    vt = document.startViewTransition(apply);
    vt.ready.then(function () {
      var r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 650, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', pseudoElement: '::view-transition-new(root)' });
    }, function () {});
  }
  function toggleTheme(x, y) { setTheme(root.dataset.theme === 'light' ? 'dark' : 'light', x == null ? innerWidth / 2 : x, y == null ? 0 : y); }
  if (tbtn) tbtn.addEventListener('click', function () { var r = tbtn.getBoundingClientRect(); toggleTheme(r.left + r.width / 2, r.top + r.height / 2); });
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', function (e) {
    var saved = null; try { saved = localStorage.getItem('theme'); } catch (er) {}
    if (!saved) setTheme(e.matches ? 'light' : 'dark', innerWidth / 2, 0, true);
  });
  syncTheme();

  var menu = $('.menu');
  if (menu) menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.removeAttribute('open'); });

  /* Scroll: progress bar, timeline line, nav indicator. */
  var roles = $('.roles'), links = $$('.nav__links a'), ind = $('.nav__ind');
  var secs = links.map(function (a) { return $(a.getAttribute('href')); });
  var ticking = false;
  function place(a) {
    if (!a || !ind) return;
    var box = a.getBoundingClientRect(), par = a.parentElement.getBoundingClientRect();
    ind.style.setProperty('--ix', (box.left - par.left) + 'px');
    ind.style.setProperty('--iw', box.width);
    ind.classList.add('is-on');
  }
  function onScroll() {
    ticking = false;
    var h = root.scrollHeight - root.clientHeight;
    root.style.setProperty('--p', h > 0 ? (scrollY / h).toFixed(4) : 0);
    var nv = $('.nav'); if (nv) nv.classList.toggle('is-scrolled', scrollY > 8);
    if (roles) {
      var r = roles.getBoundingClientRect(), mid = innerHeight * 0.6;
      roles.style.setProperty('--lp', Math.max(0, Math.min(1, (mid - r.top) / r.height)).toFixed(3));
    }
    var cur = null;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= innerHeight * 0.4) cur = links[i]; });
    links.forEach(function (a) { a.removeAttribute('aria-current'); });
    if (cur) { cur.setAttribute('aria-current', 'true'); place(cur); } else if (ind) { ind.classList.remove('is-on'); }
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* Card spotlight and magnetic buttons (pointer devices only). */
  if (fine) {
    $$('.card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
    if (!reduce) $$('.btn:not(.nav__jump)').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.setProperty('--tx', ((e.clientX - r.left - r.width / 2) * 0.12).toFixed(1) + 'px');
        b.style.setProperty('--ty', ((e.clientY - r.top - r.height / 2) * 0.18).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', function () { b.style.removeProperty('--tx'); b.style.removeProperty('--ty'); });
    });
  }

  /* Hero: pointer tilt and glare on the log; scroll-linked fade on the copy. */
  var heroCode = $('.hero .code');
  if (heroCode && fine && !reduce) {
    heroCode.addEventListener('pointermove', function (e) {
      var r = heroCode.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      heroCode.style.setProperty('--ry', ((x - 0.5) * 8).toFixed(2) + 'deg');
      heroCode.style.setProperty('--rx', ((0.5 - y) * 6).toFixed(2) + 'deg');
      heroCode.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
      heroCode.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      heroCode.style.setProperty('--gl', 1);
    });
    heroCode.addEventListener('pointerleave', function () {
      ['--rx', '--ry'].forEach(function (k) { heroCode.style.setProperty(k, '0deg'); });
      heroCode.style.setProperty('--gl', 0);
    });
  }
  function heroScroll() { var d = innerHeight * 0.7; root.style.setProperty('--hs', d > 0 ? Math.max(0, Math.min(1, scrollY / d)).toFixed(3) : 0); }
  if (!reduce) { addEventListener('scroll', heroScroll, { passive: true }); heroScroll(); }

  /* Hero: name decode, then the typed debug log. */
  var h1 = $('.hero h1'), lines = $$('.code .ln'), cmd = $('.ln--cmd');
  if (h1 && !reduce) {
    var real = h1.textContent, glyphs = 'abcdefghijklmnopqrstuvwxyz{}[]<>/=+-_;', f = 0, total = 22;
    var dec = setInterval(function () {
      f += 1;
      var out = '';
      for (var i = 0; i < real.length; i++) {
        if (real[i] === ' ' || f / total * real.length > i + 1) out += real[i];
        else out += glyphs[Math.floor(Math.random() * glyphs.length)];
      }
      h1.textContent = out;
      if (f >= total + 4) { clearInterval(dec); h1.textContent = real; }
    }, 42);
  }
  function showAll() { lines.forEach(function (l) { l.classList.add('is-on'); }); }
  if (reduce || !cmd) { showAll(); } else {
    var full = cmd.getAttribute('data-type'), n = 0;
    cmd.textContent = ''; cmd.classList.add('is-on', 'is-typing');
    var tick = function () {
      n += 1; cmd.textContent = full.slice(0, n);
      if (n < full.length) { setTimeout(tick, 55); return; }
      cmd.classList.remove('is-typing');
      lines.slice(1).forEach(function (l, k) { setTimeout(function () { l.classList.add('is-on'); }, 450 * (k + 1)); });
    };
    setTimeout(tick, 1100);
  }

  /* Reveal (staggered) and count-up. */
  var items = $$('[data-reveal]');
  var seen = new Map();
  items.forEach(function (el) { var p = el.parentElement, k = seen.get(p) || 0; el.style.setProperty('--i', k); seen.set(p, k + 1); });
  function countUp(el) {
    var to = parseFloat(el.dataset.count), dp = parseInt(el.dataset.dec || '0', 10), suf = el.dataset.suffix || '', t0 = null;
    function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.min((t - t0) / 1100, 1), e = 1 - Math.pow(1 - k, 3);
      el.textContent = (to * e).toFixed(dp) + suf;
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if (!('IntersectionObserver' in window) || reduce) { items.forEach(function (el) { el.classList.add('is-in'); }); }
  else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        $$('[data-count]', en.target).forEach(countUp);
        io.unobserve(en.target);
      });
    }, { threshold: 0.15 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* Code walkthrough: autoplays until the visitor picks a step. */
  var walk = $('.walk');
  if (walk) {
    var btns = $$('.walk__steps button', walk), cur = 1, auto = null, touched = false;
    var setStep = function (s) {
      cur = s; walk.setAttribute('data-active', s);
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.step === s)); });
    };
    setStep(1);
    btns.forEach(function (b) {
      b.addEventListener('click', function () { touched = true; clearInterval(auto); setStep(+b.dataset.step); });
    });
    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        clearInterval(auto);
        if (en[0].isIntersecting && !touched) auto = setInterval(function () { setStep(cur % 4 + 1); }, 2400);
      }, { threshold: 0.4 }).observe(walk);
    }
  }

  /* Terminal. */
  var out = $('.term__out'), form = $('.term__form'), input = $('#term-in');
  var L = function (t, href) { return { t: t, href: href }; };
  var CMDS = {
    help: function () { return ['commands: whoami, experience, troubleshoot, skills, projects, education, contact, resume, theme, clear']; },
    whoami: function () { return ['Nithin Akireddy, Lead Software Development Engineer at Kimaru.ai.', 'Intern in May 2025, Lead in May 2026.']; },
    experience: function () { return ['May 2026 to now        Lead Software Development Engineer', 'Aug 2025 to Apr 2026   Software Development Engineer', 'May 2025 to Jul 2025   Software Development Engineer Intern']; },
    troubleshoot: function () { return ['route API timeouts and rate limits   80% faster loads', 'runtime errors, 10,000-line codebase  40% fewer', 'cloud cost                          52% lower at 99.9% availability', 'manual QA load                      25% less']; },
    skills: function () { return ['languages   Java, Python, TypeScript, JavaScript, SQL, Solidity', 'backend     Node.js, Express.js, REST APIs, WebSocket, MySQL, Firestore', 'cloud       Amazon EC2, GCP Cloud Run, Cloud Build, Docker, GitHub Actions', 'frontend    React, Vite, TanStack Query, Tailwind CSS, Material UI, Storybook']; },
    projects: function () { return ['DSA Mastery', L('  nithin988.github.io/dsa-mastery', 'https://nithin988.github.io/dsa-mastery/'), 'buyCrypt trading platform', L('  github.com/jaswanth-akireddy/Crypto_trading_website', 'https://github.com/jaswanth-akireddy/Crypto_trading_website'), 'Decentralized real-time app']; },
    education: function () { return ['B.Tech, Computer Science, VIT Amaravati, 2021 to 2025, CGPA 8.76', 'Top 10 teams, VIT-AP National Hackathon 2022', 'LeetCode: five-plus badges, 50-day and 100-day streaks']; },
    contact: function () { return [L('nithin.a.dev@gmail.com', 'mailto:nithin.a.dev@gmail.com'), L('9121406067', 'tel:9121406067'), L('github.com/nithin988', 'https://github.com/nithin988'), L('linkedin.com/in/nithin-akireddy', 'https://www.linkedin.com/in/nithin-akireddy/')]; },
    theme: function () { var next = root.dataset.theme === 'light' ? 'dark' : 'light'; toggleTheme(); return ['theme: ' + next]; },
    resume: function () { return [L('assets/Nithin_A_resume.pdf', 'assets/Nithin_A_resume.pdf')]; },
    'sudo hire me': function () { return ['permission granted.', L('nithin.a.dev@gmail.com', 'mailto:nithin.a.dev@gmail.com')]; }
  };
  var history = [], hi = 0;
  function line(content, cls) {
    var p = document.createElement('p');
    if (cls) p.className = cls;
    if (typeof content === 'string') p.textContent = content;
    else { var a = document.createElement('a'); a.href = content.href; a.textContent = content.t; p.appendChild(a); }
    out.appendChild(p);
  }
  function run(raw) {
    var c = raw.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!c) return;
    history.push(raw); hi = history.length;
    if (c === 'clear') { out.textContent = ''; return; }
    line('$ ' + raw.trim(), 'cmd');
    if (CMDS[c]) CMDS[c]().forEach(function (x) { line(x); });
    else line('command not found: ' + c + '. try help', 'dim');
    out.scrollTop = out.scrollHeight;
  }
  if (out && form && input) {
    line('type help to see commands, or pick one below.', 'dim');
    form.addEventListener('submit', function (e) { e.preventDefault(); run(input.value); input.value = ''; });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp' && history.length) { hi = Math.max(0, hi - 1); input.value = history[hi]; e.preventDefault(); }
      if (e.key === 'ArrowDown' && history.length) { hi = Math.min(history.length, hi + 1); input.value = history[hi] || ''; e.preventDefault(); }
      if (e.key === 'Tab') {
        var v = input.value.toLowerCase(), m = Object.keys(CMDS).filter(function (k) { return k.indexOf(v) === 0; });
        if (v && m.length === 1) { input.value = m[0]; e.preventDefault(); }
      }
    });
    $$('[data-cmd]').forEach(function (b) { b.addEventListener('click', function () { run(b.dataset.cmd); }); });
  }

  /* Command palette. */
  var dlg = $('.palette'), pin = $('.palette__in'), list = $('.palette__list');
  var ITEMS = [
    ['Experience', '#experience', 'section'], ['Troubleshooting', '#troubleshooting', 'section'], ['The failover, in code', '#code', 'section'],
    ['Projects', '#projects', 'section'], ['Skills', '#skills', 'section'], ['Education', '#education', 'section'], ['Terminal', '#terminal', 'section'],
    ['Contact', '#contact', 'section'], ['Switch light or dark theme', '#theme', 'action'], ['Resume (PDF)', 'assets/Nithin_A_resume.pdf', 'file'], ['GitHub', 'https://github.com/nithin988', 'link'],
    ['LinkedIn', 'https://www.linkedin.com/in/nithin-akireddy/', 'link'], ['Email', 'mailto:nithin.a.dev@gmail.com', 'link'], ['Call 9121406067', 'tel:9121406067', 'link']
  ];
  var sel = 0, shown = [];
  function mark() {
    $$('li', list).forEach(function (li, i) { li.setAttribute('aria-selected', String(i === sel)); });
    pin.setAttribute('aria-activedescendant', 'pi-' + sel);
    var el = $('#pi-' + sel); if (el) el.scrollIntoView({ block: 'nearest' });
  }
  function go(it) {
    dlg.close();
    if (it[1] === '#theme') toggleTheme();
    else if (it[1].charAt(0) === '#') location.hash = it[1];
    else if (it[1].indexOf('http') === 0) open(it[1], '_blank', 'noopener');
    else location.href = it[1];
  }
  function draw() {
    var q = pin.value.trim().toLowerCase();
    shown = ITEMS.filter(function (it) { return it[0].toLowerCase().indexOf(q) !== -1; });
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    list.textContent = '';
    shown.forEach(function (it, i) {
      var li = document.createElement('li');
      li.id = 'pi-' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', String(i === sel));
      li.appendChild(document.createTextNode(it[0]));
      var sp = document.createElement('span'); sp.textContent = it[2]; li.appendChild(sp);
      li.addEventListener('click', function () { go(it); });
      li.addEventListener('pointermove', function () { if (sel !== i) { sel = i; mark(); } });
      list.appendChild(li);
    });
    pin.setAttribute('aria-activedescendant', shown.length ? 'pi-' + sel : '');
  }
  function openPal() { if (!dlg || dlg.open) return; pin.value = ''; sel = 0; draw(); dlg.showModal(); pin.focus(); }
  if (dlg && typeof dlg.showModal === 'function') {
    $$('[data-palette]').forEach(function (b) { b.addEventListener('click', openPal); });
    addEventListener('keydown', function (e) {
      var typing = /^(input|textarea)$/i.test(document.activeElement.tagName);
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); openPal(); }
    });
    pin.addEventListener('input', function () { sel = 0; draw(); });
    pin.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(shown.length - 1, sel + 1); mark(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); mark(); }
      if (e.key === 'Enter' && shown[sel]) { e.preventDefault(); go(shown[sel]); }
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  } else { $$('[data-palette]').forEach(function (b) { b.hidden = true; }); }
})();
