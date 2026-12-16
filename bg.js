/* Background: a live service graph. Nodes drift, edges link near neighbours,
   and small packets travel the edges, the same request path the page is about.
   Pointer lights nearby nodes. Colours are read from the page tokens. */
(function () {
  'use strict';
  var cv = document.getElementById('net');
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext('2d');
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var W = 0, H = 0, dpr = 1, nodes = [], packets = [], raf = 0, last = 0;
  var mouse = { x: -9999, y: -9999 };
  var col = { line: '#888', acc: '#ca8', ink: '#fff' };

  function readColors() {
    var s = getComputedStyle(root);
    col.line = s.getPropertyValue('--color-line').trim() || col.line;
    col.acc = s.getPropertyValue('--color-accent').trim() || col.acc;
    col.ink = s.getPropertyValue('--color-muted').trim() || col.ink;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.max(18, Math.min(64, Math.round((W * H) / 16000)));
    nodes = [];
    for (var i = 0; i < n; i++) {
      nodes.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.18, vy: (Math.random() - 0.5) * 0.18, r: 1.2 + Math.random() * 1.6, lit: 0 });
    }
    packets = [];
  }

  function link(a, b, d, max) { return d < max; }

  function frame(t) {
    var dt = Math.min(48, t - last || 16); last = t;
    ctx.clearRect(0, 0, W, H);
    var max = Math.min(190, Math.max(120, W / 7)), max2 = max * max;
    var edges = [];
    var i, j, a, b, dx, dy, d2;
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      if (!reduce.matches) {
        a.x += a.vx * dt * 0.06 * 16; a.y += a.vy * dt * 0.06 * 16;
        if (a.x < -20) a.x = W + 20; else if (a.x > W + 20) a.x = -20;
        if (a.y < -20) a.y = H + 20; else if (a.y > H + 20) a.y = -20;
      }
      dx = a.x - mouse.x; dy = a.y - mouse.y;
      var near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 220);
      a.lit += (near - a.lit) * 0.08;
    }
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = col.ink;
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      for (j = i + 1; j < nodes.length; j++) {
        b = nodes[j]; dx = a.x - b.x; dy = a.y - b.y; d2 = dx * dx + dy * dy;
        if (d2 < max2) {
          var k = 1 - Math.sqrt(d2) / max;
          ctx.globalAlpha = 0.1 + k * 0.3 + (a.lit + b.lit) * 0.3;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          edges.push([a, b]);
        }
      }
    }
    ctx.fillStyle = col.ink;
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      ctx.globalAlpha = 0.5 + a.lit * 0.5;
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r + a.lit * 1.6, 0, 6.2832); ctx.fill();
    }
    if (!reduce.matches) {
      if (edges.length && packets.length < 9 && Math.random() < 0.03) {
        var e = edges[(Math.random() * edges.length) | 0];
        packets.push({ a: e[0], b: e[1], p: 0, s: 0.0006 + Math.random() * 0.0008 });
      }
      ctx.fillStyle = col.acc;
      for (i = packets.length - 1; i >= 0; i--) {
        var pk = packets[i];
        pk.p += pk.s * dt;
        if (pk.p >= 1) { packets.splice(i, 1); continue; }
        var x = pk.a.x + (pk.b.x - pk.a.x) * pk.p, y = pk.a.y + (pk.b.y - pk.a.y) * pk.p;
        ctx.globalAlpha = 0.22; ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.2832); ctx.fill();
        ctx.globalAlpha = 0.95; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.2832); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function loop(t) { frame(t); raf = requestAnimationFrame(loop); }
  function start() { cancelAnimationFrame(raf); if (reduce.matches || document.hidden) { frame(performance.now()); return; } raf = requestAnimationFrame(loop); }

  addEventListener('resize', function () { resize(); start(); });
  addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });
  document.addEventListener('visibilitychange', start);
  reduce.addEventListener('change', start);
  new MutationObserver(function () { readColors(); if (reduce.matches) frame(performance.now()); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  readColors(); resize(); start();
})();
