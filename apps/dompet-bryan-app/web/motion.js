/* Dompet Bryan — motion layer. Pure presentation: it reads the DOM that app.js / sheets.js render and
   animates between states. It never changes data, so the app works the same with this file removed.

   - FLIP: keyed elements (wallet cards, bills, transaction rows, page blocks) glide from where they were
     to where the new render put them, on the measured spring. A block that grows is unclipped.
   - Rolling digits: money figures that change roll in, right to left.
   - Page change: the old page fades out as a ghost first, then the new one fades in (CSS #view.enter).
   - Sheet: drag the header down to dismiss; a fling closes it with the finger's speed.
   - Wallet stack: the front card tilts under the finger with a moving glare; pulling the stack down at
     the top of the page fans the cards apart and they spring back.
   - Wallet card: drag it sideways or slantwise, or hold and move any way, to turn it with the finger; it always lands upright.
   - Segmented controls: one thumb slides between options. */
(function () {
  'use strict';
  var D = window.DB, X = window.DBX;
  var RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var root = document.documentElement;
  function ease(name) {
    var v = getComputedStyle(root).getPropertyValue('--' + name).trim();
    return v || 'cubic-bezier(.32, .72, 0, 1)';
  }
  var canAnimate = typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';
  function anim(el, kf, o) { if (canAnimate && !RM) { try { return el.animate(kf, o); } catch (e) { /* old webview */ } } return null; }

  // ================= FLIP across renders =================
  var DEEP = '.wcard, .bill, .tx';
  var ROLL = '.w-bal, .w-val, .sum-big, .cell-v, .donut-mid b, .amt-big output';
  function deepKey(el) {
    if (el.classList.contains('wcard')) return 'w:' + (el.dataset.id || 'add');
    if (el.classList.contains('bill')) { var b = el.querySelector('[data-act="bill-open"]'); return b ? 'b:' + b.dataset.v : null; }
    if (el.classList.contains('tx')) return el.dataset.id ? 't:' + el.dataset.id : null;
    return null;
  }
  function seen(o) { // a card still opening or closing: what counts is the height he sees
    if (!o.el._cut) return o;
    var cut = /inset\(\S+px \S+px ([\d.]+)px/.exec(getComputedStyle(o.el).clipPath), x = o.el.querySelector('.bill-x, .sum-b');
    if (cut) o.h -= +cut[1];
    if (x) o.fade = +getComputedStyle(x).opacity;
    return o;
  }
  function measure(view) {
    var out = {}, n = 0, vh = window.innerHeight || 800;
    Array.prototype.forEach.call(view.querySelectorAll(DEEP), function (el) {
      var k = deepKey(el); if (!k || out[k]) return;
      var r = el.getBoundingClientRect();
      out[k] = seen({ el: el, x: r.left, y: r.top, w: r.width, h: r.height, vis: r.bottom > -40 && r.top < vh + 40 }); n++;
    });
    // top-level blocks that hold no keyed element move as a whole
    Array.prototype.forEach.call(view.children, function (el, i) {
      if (el.querySelector(DEEP) || el.matches(DEEP)) return;
      var k = 'c:' + el.tagName + '.' + (el.className || '').split(' ')[0] + ':' + i;
      var r = el.getBoundingClientRect();
      out[k] = seen({ el: el, x: r.left, y: r.top, w: r.width, h: r.height, vis: r.bottom > -40 && r.top < vh + 40, block: true }); n++;
    });
    out._n = n;
    return out;
  }
  function rolls(view) {
    var out = {}, seen = {};
    Array.prototype.forEach.call(view.querySelectorAll(ROLL), function (el) {
      var host = el.closest('.wcard'), k = (host ? 'w:' + host.dataset.id : 'v') + '|' + el.className + '|' + el.tagName;
      seen[k] = (seen[k] || 0) + 1;
      var t = lastText(el);
      out[k + '#' + seen[k]] = { el: el, text: t, was: el._rolled || (t ? t.nodeValue : '') };
    });
    return out;
  }
  function lastText(el) {
    var t = null;
    (function walk(n) { for (var c = n.firstChild; c; c = c.nextSibling) { if (c.nodeType === 3 && /\d/.test(c.nodeValue)) t = c; else if (c.nodeType === 1 && c.tagName !== 'SMALL') walk(c); } })(el);
    return t;
  }
  function rollIn(node, oldText, el) {
    var nu = node.nodeValue, old = oldText || '';
    if (nu === old) return;
    var frag = document.createDocumentFragment(), changed = 0;
    for (var i = 0; i < nu.length; i++) {
      var fromRight = nu.length - 1 - i, oc = old.charAt(old.length - 1 - fromRight), ch = nu.charAt(i);
      if (ch === oc || ch === ' ') { frag.appendChild(document.createTextNode(ch)); continue; }
      var s = document.createElement('span');
      s.className = 'rl'; s.textContent = ch;
      s.style.animationDelay = (fromRight * 22) + 'ms';
      frag.appendChild(s); changed++;
    }
    if (changed) { el._rolled = nu; node.parentNode.replaceChild(frag, node); } // rolled digits sit in pieces: keep the whole figure for the next comparison
  }

  // A bill or the summary closes the way it opened: its details stay drawn while the lower edge comes up, together with the cards below it.
  // The new layout is already in place (the extra height is taken back by a negative margin), so nothing else moves twice.
  function shut(el, dx, dy, h, b, sp) {
    var rad = getComputedStyle(el).borderTopLeftRadius || '0px', x = el.querySelector('.bill-x');
    if (!x && (x = b.el.querySelector('.sum-b'))) { x.setAttribute('aria-hidden', 'true'); el.appendChild(x); } // a closed summary has no details of its own: the old ones are lent to it
    if (!x) return;
    el.classList.add('shut');
    var full = el.getBoundingClientRect().height; el.style.marginBottom = (parseFloat(getComputedStyle(el).marginBottom) || 0) + h - full + 'px';
    var go = anim(el, [{ transform: 'translate(' + dx + 'px,' + dy + 'px)', clipPath: 'inset(0 0 ' + Math.max(0, full - b.h) + 'px 0 round ' + rad + ')' }, { transform: 'none', clipPath: 'inset(0 0 ' + (full - h) + 'px 0 round ' + rad + ')' }], { duration: 560, easing: sp, fill: 'forwards' });
    var fade = null, end = function () { el._cut = false; el.classList.remove('shut'); el.style.marginBottom = ''; [go, fade].forEach(function (q) { if (q) q.cancel(); }); if (x.parentNode === el && x.className === 'sum-b') x.remove(); };
    if (!go) { end(); return; }
    el._cut = true; go.onfinish = end;
    fade = anim(x, [{ opacity: b.fade === undefined ? 1 : b.fade, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 240, easing: 'ease-out', fill: 'forwards' });
    chevron(el, (b.h - h) / (full - h), 0, sp);
  }
  function chevron(el, from, to, sp) { // the summary's arrow turns along
    var i = el.querySelector('.sum-h > .ic:last-child');
    if (i) anim(i, [{ transform: 'rotate(' + Math.max(0, Math.min(1, from)) * 180 + 'deg)' }, { transform: 'rotate(' + to * 180 + 'deg)' }], { duration: 560, easing: sp });
  }
  // The summary opens or closes: everything below it moves as one piece (rows sit in a card that would otherwise jump ahead of them).
  function below(el, dh, sp) {
    var vh = window.innerHeight || 800, l = [];
    for (var n = el.nextElementSibling; n; n = n.nextElementSibling) { var r = n.getBoundingClientRect(); if (Math.min(r.top, r.top + dh) > vh + 40) break; l.push(n); }
    l.forEach(function (n) { anim(n, [{ transform: 'translateY(' + dh + 'px)' }, { transform: 'none' }], { duration: 560, easing: sp }); });
  }

  var Motion = {
    before: function (view, pageChange) {
      if (RM || !canAnimate) return null;
      var old = document.getElementById('ghost'); if (old) old.remove();
      if (pageChange) {
        // the old page leaves as a picture of itself
        if (view.firstElementChild) {
          // only what is on screen is copied: History can hold a hundred rows nobody sees leave
          var r = view.getBoundingClientRect(), g = view.cloneNode(false), vh = window.innerHeight || 800, top = null;
          Array.prototype.forEach.call(view.children, function (el) {
            var b = el.getBoundingClientRect(); if (b.bottom < 0 || b.top > vh) return;
            if (top === null) top = b.top;
            var c = el.cloneNode(true); if (top === b.top) c.style.marginTop = '0'; g.appendChild(c);
          });
          g.id = 'ghost'; g.removeAttribute('class');
          g.setAttribute('aria-hidden', 'true');
          var cs = getComputedStyle(view);
          g.style.cssText = 'box-sizing:border-box;top:' + (top === null ? 0 : top) + 'px;left:' + r.left + 'px;width:' + r.width + 'px;margin:0;padding:0 ' + cs.paddingRight + ' 0 ' + cs.paddingLeft;
          g.style.setProperty('--o', cs.opacity); // tapped again while the page was still fading in: leave from there, no flash
          document.body.appendChild(g);
          g.addEventListener('animationend', function () { g.remove(); });
          setTimeout(function () { g.remove(); }, 3000);
        }
        return null;
      }
      return { view: view, rects: measure(view), rolls: rolls(view) };
    },
    after: function (mo) {
      var view = mo.view, before = mo.rects, now = measure(view), sp = ease('spring');
      var added = 0, box = null;
      Object.keys(now).forEach(function (k) { if (k !== '_n' && before[k] && now[k].el.classList.contains('sumbox') && Math.abs(before[k].h - now[k].h) >= 1) box = { el: now[k].el, dh: before[k].h - now[k].h }; });
      // unless a bill is opening or closing at the same moment: then each card finds its own way
      var whole = box && !Object.keys(now).some(function (k) { return k.charAt(0) === 'b' && before[k] && Math.abs(before[k].h - now[k].h) >= 1; });
      if (whole) below(box.el, box.dh, sp);
      Object.keys(now).forEach(function (k) {
        if (k === '_n') return;
        var a = now[k], b = before[k], el = a.el, sum = box && box.el === el;
        if (whole && !sum && box.el.compareDocumentPosition(el) & 4) return; // moves with everything below the summary
        if (!b) {
          // something new appeared among things that were already there
          if (before._n > 0 && !a.block && a.vis) anim(el, [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: ease('bounce'), delay: Math.min(added++, 6) * 40, fill: 'backwards' });
          return;
        }
        var dx = b.x - a.x, dy = b.y - a.y, dh = b.h - a.h;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(dh) < 1) return;
        if (!a.vis && !b.vis) return;
        if (dh > 1 && (sum || k.charAt(0) === 'b')) { shut(el, dx, dy, a.h, b, sp); return; }
        var t0 = 'translate(' + dx + 'px,' + dy + 'px)';
        var kf;
        if (k.charAt(0) === 'w' && dy < -40 && el.getAttribute('aria-current') === 'true') {
          // a wallet card travelling to the front lifts a little on the way (follow-through)
          kf = [{ transform: t0 }, { transform: 'translate(' + dx * 0.35 + 'px,' + dy * 0.35 + 'px) scale(1.03)', offset: 0.45 }, { transform: 'none' }];
          anim(el, kf, { duration: 640, easing: 'cubic-bezier(.32, .72, 0, 1)' });
          return;
        }
        kf = [{ transform: t0 }, { transform: 'none' }];
        if (dh < -1) {
          // grew: reveal the new part instead of snapping open
          var rad = getComputedStyle(el).borderTopLeftRadius || '0px';
          kf[0].clipPath = 'inset(0 0 ' + (-dh) + 'px 0 round ' + rad + ')';
          kf[1].clipPath = 'inset(0 0 0 0 round ' + rad + ')';
        }
        var go = anim(el, kf, { duration: 560, easing: sp });
        if (sum && dh < -1) { var top = el.firstElementChild.offsetHeight; chevron(el, (b.h - top) / (a.h - top), 1, sp); }
        if (go && kf[0].clipPath && (sum || k.charAt(0) === 'b')) { el._cut = true; go.onfinish = function () { el._cut = false; }; }
      });
      var nr = rolls(view);
      Object.keys(nr).forEach(function (k) {
        var o = mo.rolls[k], n = nr[k];
        if (o && o.text && n.text && o.was !== n.was) rollIn(n.text, o.was, n.el);
      });
    }
  };
  // ================= Riwayat: each piece of the ring draws its own line =================
  // Growing a stroke makes the phone paint the ring again every frame, and it stuttered (Bryan, 30 Dec 2026). So nothing is redrawn:
  // each piece is a finished arc that turns out from behind a fixed window which begins where the piece begins; a dot rounds that end.
  // A long piece is cut into windows of at most 2 radians, or its hidden tail would come round into its own window.
  // The real ring waits underneath, unseen but tappable, and takes over at the end. One sweep of the whole ring was smooth but rejected.
  var SPRING = [0, .0241, .0847, .1674, .2614, .3589, .4544, .5441, .6259, .6985, .7617, .8155, .8605, .8975, .9273, .9509, .9692, .9831, .9933, 1.0006, 1.0055, 1.0086, 1.0103, 1.011, 1.011, 1.0105, 1.0097, 1.0087, 1.0076, 1.0065, 1.0055, 1.0046, 1.0037, 1.003, 1.0023, 1.0018, 1]; // --spring, as numbers
  Motion.ring = function (view) {
    var wrap = view.querySelector('.donut-wrap'); if (!wrap || RM || !canAnimate) return;
    var svg = wrap.querySelector('svg'), segs = svg.querySelectorAll('.donut-seg'), R = 112, SW = 30, CAP = SW / 2 / R, DUR = 600;
    function pt(a, r) { return [200 + r * Math.cos(a), 160 + r * Math.sin(a)]; }
    function draw(inner) { return '<svg viewBox="0 0 400 320">' + inner + '</svg>'; }
    function windowOf(from, to) { // a ring sector as a polygon, a little wider than the line
      var n = Math.ceil((to - from) / .25), out = [], back = [];
      for (var i = 0; i <= n; i++) {
        var a = from + (to - from) * i / n, o = pt(a, R + SW / 2 + 5), q = pt(a, R - SW / 2 - 4);
        out.push(o[0] / 4 + '% ' + o[1] / 3.2 + '%'); back.unshift(q[0] / 4 + '% ' + q[1] / 3.2 + '%');
      }
      return 'polygon(' + out.concat(back).join(',') + ')';
    }
    // the spring from 0 to len, held at lo and hi; the exact moment it passes either one is a keyframe too, or two windows drift apart there
    // all lines run on one clock (the wait before a line is part of its keyframes): each one that started or ended on its own cost a redraw
    var ALL = 110 + segs.length * 30 + DUR;
    function turn(len, lo, hi, end, delay) {
      var kf = [], N = SPRING.length - 1;
      function add(at, v) { kf.push({ offset: Math.max(0, Math.min(1, (delay + at / N * DUR) / ALL)), transform: 'rotate(' + (Math.max(lo, Math.min(hi, v)) - end).toFixed(4) + 'rad)' }); }
      add(-delay / DUR * N, 0);
      SPRING.forEach(function (y, i) {
        if (i) { var u = SPRING[i - 1] * len, v = y * len; [lo, hi].forEach(function (b) { if ((u - b) * (v - b) < 0) add(i - 1 + (b - u) / (v - u), b); }); }
        add(i, y * len);
      });
      add(N * ALL / DUR, len);
      return kf;
    }
    var box = document.createElement('div'), moves = [];
    box.className = 'donut-in'; box.setAttribute('aria-hidden', 'true');
    Array.prototype.forEach.call(segs, function (seg, i) {
      var a0 = +seg.dataset.a, len = +seg.dataset.l, col = seg.getAttribute('stroke'), whole = seg.tagName === 'circle', n = Math.max(1, Math.ceil(len / 2)), w = len / n;
      var delay = 110 + i * 30, dim = getComputedStyle(seg).opacity, piece = document.createElement('div'), d0 = pt(a0, R);
      piece.innerHTML = draw('<circle cx="' + d0[0] + '" cy="' + d0[1] + '" r="' + SW / 2 + '" fill="' + col + '"/>');
      piece.style.opacity = dim;
      moves.push([piece, [{ opacity: 0 }, { opacity: 0, offset: delay / ALL }, { opacity: dim, offset: (delay + 90) / ALL }, { opacity: dim }], { duration: ALL }]);
      for (var k = 0; k < n; k++) {
        var last = k === n - 1, end = (k + 1) * w + (last ? 0 : .03), p0 = pt(a0 + end - w - .05, R), p1 = pt(a0 + end, R), win = document.createElement('div');
        win.style.clipPath = windowOf(a0 + k * w, a0 + (last ? len + (whole ? 0 : CAP + .06) : end - .01));
        win.innerHTML = draw('<path d="M' + p0 + ' A' + R + ' ' + R + ' 0 0 1 ' + p1 + '" fill="none" stroke="' + col + '" stroke-width="' + SW + '" stroke-linecap="round"/>');
        piece.appendChild(win);
        var lo = k ? k * w - CAP - .02 : 0, hi = last ? Infinity : end;
        moves.push([win.firstChild, turn(len, lo, hi, end, delay), { duration: ALL }]);
      }
      box.appendChild(piece);
    });
    svg.after(box);
    moves.forEach(function (m) { anim(m[0], m[1], m[2]); });
    var hold = anim(svg, [{ opacity: 0 }, { opacity: 0 }], { duration: ALL });
    if (hold) hold.onfinish = function () { box.remove(); }; else box.remove();
  };

  // ================= Overview: picking a month on the bar chart =================
  // before(): where the amount label and the selected bar were; after(): the label glides to the new bar,
  // the new bar springs up, the old one dims, and the month's lists below rise in one after another.
  Motion.ovBefore = function () {
    var em = document.querySelector('.bars .b.cur em'), b = document.querySelector('.bars .b.cur');
    return { em: em ? em.getBoundingClientRect() : null, v: b ? b.dataset.v : '' };
  };
  Motion.ovAfter = function (o) {
    if (!o || RM || !canAnimate) return;
    var b = document.querySelector('.bars .b.cur'); if (!b || b.dataset.v === o.v) return;
    var em = b.querySelector('em'), bar = b.querySelector('i'), sp = ease('spring'), bo = ease('bounce');
    if (em && o.em) {
      var r = em.getBoundingClientRect(), dx = o.em.left + o.em.width / 2 - (r.left + r.width / 2), dy = o.em.bottom - r.bottom;
      anim(em, [{ transform: 'translate(calc(-50% + ' + dx + 'px),' + dy + 'px) scale(.9)', opacity: .6 }, { transform: 'translate(-50%,0) scale(1)', opacity: 1 }], { duration: 520, easing: sp });
    }
    if (bar) anim(bar, [{ transform: 'scaleY(.82)', transformOrigin: 'bottom' }, { transform: 'scaleY(1)', transformOrigin: 'bottom' }], { duration: 560, easing: bo });
    var old = o.v && document.querySelector('.bars .b[data-v="' + o.v + '"] i');
    if (old) anim(old, [{ backgroundColor: getComputedStyle(bar).backgroundColor }, { backgroundColor: getComputedStyle(old).backgroundColor }], { duration: 420, easing: 'ease-out' });
    var rows = document.querySelectorAll('#view .rows > .li, #view .sec-h');
    Array.prototype.forEach.call(rows, function (el, i) {
      if (i > 14) return;
      anim(el, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: sp, delay: 60 + i * 35, fill: 'backwards' });
    });
  };
  window.Motion = Motion;
  Motion._placeThumb = function (seg) { placeThumb(seg, true); };

  // ================= sheet: drag to dismiss =================
  var sheet = document.getElementById('sheet'), scrim = document.getElementById('sheet-scrim'), drag = null, eatClick = false;
  function rubber(d) { return 24 * Math.log(1 + d / 24); }
  sheet.addEventListener('pointerdown', function (e) {
    if (RM || !sheet.classList.contains('on') || e.button > 0) return;
    if (!e.target.closest('.sh-top')) return;
    drag = { id: e.pointerId, y0: e.clientY, x0: e.clientX, on: false, h: sheet.offsetHeight, y: 0, raf: 0, pts: [[e.timeStamp, e.clientY]] };
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dy = e.clientY - drag.y0, dx = e.clientX - drag.x0;
    if (!drag.on) {
      if (Math.abs(dy) < 6) return;
      if (Math.abs(dx) > Math.abs(dy)) { drag = null; return; }
      drag.on = true; drag.back = flattenSelects(); sheet.style.transition = 'none'; scrim.style.transition = 'none';
    }
    drag.y = dy;
    if (!drag.raf) drag.raf = requestAnimationFrame(paintDrag);
    drag.pts.push([e.timeStamp, e.clientY]); if (drag.pts.length > 5) drag.pts.shift();
  });
  // Chrome paints the whole form again on every move while a <select> is in it, so a plain copy stands in during the drag
  function flattenSelects() {
    var l = Array.prototype.filter.call(sheet.querySelectorAll('select'), function (s) { return s.offsetHeight > 0; }).map(function (s) {
      var c = document.createElement('div'), o = s.options[s.selectedIndex];
      c.className = s.className; c.textContent = o ? o.text : ''; c.setAttribute('aria-hidden', 'true');
      c.style.cssText = 'height:' + s.offsetHeight + 'px;display:flex;align-items:center';
      return [s, c];
    });
    l.forEach(function (p) { p[0].parentNode.insertBefore(p[1], p[0]); p[0].style.display = 'none'; });
    return function () { l.forEach(function (p) { p[1].remove(); p[0].style.display = ''; }); };
  }
  // one move per frame, and nothing is measured on the way: the height was taken when the finger landed
  function paintDrag() {
    if (!drag) return;
    drag.raf = 0;
    sheet.style.transform = 'translateY(' + (drag.y > 0 ? drag.y : -rubber(-drag.y)) + 'px)';
    scrim.style.opacity = String(Math.max(0, 1 - Math.max(0, drag.y) / Math.max(200, drag.h)));
  }
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag; if (d.raf) { cancelAnimationFrame(d.raf); paintDrag(); } drag = null; // let go from exactly where the finger is
    if (!d.on) return;
    d.back();
    eatClick = true; setTimeout(function () { eatClick = false; }, 0);
    var p = d.pts, v = 0;
    if (p.length > 1) v = (p[p.length - 1][1] - p[0][1]) / Math.max(1, p[p.length - 1][0] - p[0][0]); // px per ms
    var dy = e.clientY - d.y0, h = d.h;
    sheet.style.transition = ''; scrim.style.transition = ''; scrim.style.opacity = '';
    if (e.type !== 'pointercancel' && (dy > h * 0.28 || (v > 0.45 && dy > 16))) {
      // keep the finger's momentum: the faster the fling, the shorter the exit
      var dur = Math.round(Math.max(160, Math.min(380, (h - dy) / Math.max(v, 0.9))));
      sheet.style.transition = 'transform ' + dur + 'ms cubic-bezier(.2, .7, .3, 1), visibility 0s linear ' + dur + 'ms';
      sheet.style.transform = '';
      X.closeSheet();
      setTimeout(function () { sheet.style.transition = ''; }, dur + 40);
    } else {
      sheet.style.transform = ''; // settles back on the open spring
    }
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  window.addEventListener('click', function (e) { if (eatClick) { e.stopPropagation(); e.preventDefault(); eatClick = false; } }, true);

  // ================= wallet stack: tilt + glare, pull to fan =================
  var tilt = null;
  document.addEventListener('pointerdown', function (e) {
    if (RM) return;
    var c = e.target.closest && e.target.closest('.wcard[aria-current="true"]');
    if (!c) return;
    tilt = { el: c, id: e.pointerId };
    moveTilt(e);
  });
  function moveTilt(e) {
    if (!tilt || e.pointerId !== tilt.id) return;
    var r = tilt.el.getBoundingClientRect();
    var px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    tilt.el.classList.add('tilt');
    tilt.el.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
    tilt.el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
    tilt.el.style.transform = 'perspective(900px) rotateX(' + ((0.5 - py) * 9).toFixed(2) + 'deg) rotateY(' + ((px - 0.5) * 11).toFixed(2) + 'deg) scale(.985)';
  }
  document.addEventListener('pointermove', moveTilt);
  function endTilt(e) {
    if (!tilt || (e && e.pointerId !== tilt.id)) return;
    var el = tilt.el; tilt = null;
    el.classList.remove('tilt'); el.style.transform = '';
  }
  document.addEventListener('pointerup', endTilt);
  document.addEventListener('pointercancel', endTilt);

  // ================= wallet card: pick it up and turn it =================
  // Drag the front card sideways or slantwise, or hold it and then move any way at all: it lifts and turns with the finger.
  // Let go and it falls upright on the nearer side; a flick is enough. One loop draws drag, spring and float, so nothing jumps.
  // It turns like a ball on a fixed pin: n is where the card's front points, and each bit of finger movement turns n the same way
  // on the screen, whatever the card shows. The middle never moves. (Before, the turn was measured from where the finger went down
  // and the card slid along; past half way it answered sideways moves backwards, and he lost track of its middle.)
  // Only n is kept, never a roll, so either side is upright when it faces you; the sides swap exactly edge-on, when neither can be seen.
  // In the hand the card has a body: its edge is one drawn shape, the exact outline of a solid card at this angle, and the print
  // stands at different heights above the face. (Stacked slabs were tried for the edge: edge-on he could count them.)
  // The side that is turned away waits just under the face, so nothing has to be drawn at the moment of the swap.
  var press = null, card = null, HALF = 0.78, THICK = 6; // half a turn, as a share of the card's width; thickness in px
  function spin(n, x, y, z) { // n turned by the rotation vector (x, y, z), in radians
    var a = Math.hypot(x, y, z); if (a < 1e-9) return n;
    x /= a; y /= a; z /= a;
    var c = Math.cos(a), s = Math.sin(a), d = (x * n[0] + y * n[1] + z * n[2]) * (1 - c);
    var r = [n[0] * c + (y * n[2] - z * n[1]) * s + x * d, n[1] * c + (z * n[0] - x * n[2]) * s + y * d, n[2] * c + (x * n[1] - y * n[0]) * s + z * d], l = Math.hypot(r[0], r[1], r[2]);
    return [r[0] / l, r[1] / l, r[2] / l];
  }
  function between(a, b) { // the rotation vector that takes a to b the short way
    var x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0], s = Math.hypot(x, y, z);
    var k = s > 1e-9 ? Math.atan2(s, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / s : 0;
    return [x * k, y * k, z * k];
  }
  function frontCard(id) { return Array.prototype.filter.call(document.querySelectorAll('.wstack .wcard'), function (c) { return c.dataset.id === id; })[0]; }
  function side(c, back) {
    if (c.classList.contains('flip') === back) return;
    var l = c.getAttribute('aria-label'); c.setAttribute('aria-label', c.dataset.other || l); c.dataset.other = l;
    c.classList.toggle('flip', back);
  }
  function lift(id) { // the card starts to move; it may still be settling from the last time
    if (card && card.id === id) return card;
    if (card) drop();
    card = { id: id, el: null, n: [0, 0, D.S.flip === id ? -1 : 1], to: null, w: [0, 0, 0], up: 0, dip: 0, held: false, t: 0 }; // to: where n is going; w: its speed
    if (!RM && canAnimate) requestAnimationFrame(frame);
    return card;
  }
  function outline(w, h, r, inset) { // points around a rounded card, measured from its middle
    var p = [], n = 8; r = Math.max(1, r - inset); w = w / 2 - inset - r; h = h / 2 - inset - r;
    for (var q = 0; q < 4; q++) for (var i = 0; i <= n; i++) { var a = (q + i / n) * Math.PI / 2; p.push([(q === 0 || q === 3 ? w : -w) + r * Math.cos(a), (q < 2 ? h : -h) + r * Math.sin(a)]); }
    return p;
  }
  var SOFT = 72, GRAIN = 1 / 6; // room around the card for its shadow, in px; the shadow is drawn this small and stretched: it is only blur
  function solid(c, ax, ay, a, k, lift) { // the outline of the whole body on the screen, with the same turn and perspective as the face
    var cs = Math.cos(a), sn = Math.sin(a), pts = [];
    c.rims.forEach(function (rim, back) {
      var z = back ? -THICK / 2 : THICK / 2;
      rim.forEach(function (p) {
        var x = p[0] * k, y = p[1] * k, d = (ax * x + ay * y) * (1 - cs), f = 1 / (1 - (z * cs + (ax * y - ay * x) * sn - THICK / 2) / 1800);
        pts.push([c.cx + (x * cs + ay * z * sn + ax * d) * f, c.cy + lift + (y * cs - ax * z * sn + ay * d) * f]);
      });
    });
    pts.sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; });
    var hull = function (list) { var o = []; list.forEach(function (p) { for (var n; (n = o.length) > 1 && (o[n - 1][0] - o[n - 2][0]) * (p[1] - o[n - 2][1]) <= (o[n - 1][1] - o[n - 2][1]) * (p[0] - o[n - 2][0]);) o.pop(); o.push(p); }); o.pop(); return o; };
    return 'M' + hull(pts).concat(hull(pts.reverse())).map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + 'Z';
  }
  function wear(c) {
    c.el = frontCard(c.id); if (!c.el) return;
    if (c.el.getAnimations) c.el.getAnimations().forEach(function (x) { x.cancel(); });
    c.el.classList.add('held'); c.body = c.el.querySelector('.w-body'); // the body turns, not the button: the button holds the colours, and changing it restyles everything inside
    var add = function (cls, to, before) { var s = document.createElement('span'); s.className = cls; to.insertBefore(s, before || null); return s; };
    c.extra = []; c.b = ''; c.sides = [c.el.querySelector('.w-front'), c.el.querySelector('.w-back')];
    var w = c.el.offsetWidth, h = c.el.offsetHeight, r = parseFloat(getComputedStyle(c.el).borderTopLeftRadius) || 20;
    c.cx = w / 2; c.cy = h / 2; c.rims = [outline(w, h, r, 0.5), outline(w, h, r, 0)];
    // the edge lies under the face; a second copy above it takes over in the last degrees
    var draw = function (before) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('class', 'w-edge'); s.appendChild(p); c.el.insertBefore(s, before); c.extra.push(s); return p; };
    c.rest = add('w-rest', c.el, c.body); c.edge = draw(c.body); c.dusk = draw(null); c.dusk.parentNode.style.opacity = c.dim = 0;
    c.gloss = add('w-gloss', c.body, c.sides[0]); c.shine = add('w-shine', c.gloss); c.shade = add('w-shade', c.gloss);
    c.shadow = document.createElement('canvas'); c.shadow.className = 'w-shadow'; c.el.parentNode.insertBefore(c.shadow, c.el);
    c.shadow.width = Math.ceil((w + 2 * SOFT) * GRAIN); c.shadow.height = Math.ceil((h + 2 * SOFT) * GRAIN);
    c.shadow.style.cssText = 'z-index:' + c.el.style.zIndex + ';left:' + -SOFT + 'px;top:' + (c.el.offsetTop - SOFT) + 'px;width:' + c.shadow.width / GRAIN + 'px;height:' + c.shadow.height / GRAIN + 'px';
    c.ink = typeof Path2D === 'function' && c.shadow.getContext('2d');
    c.extra.push(c.gloss, c.shadow, c.rest);
  }
  // The shadow is the card's own outline on the screen, blurred after it is turned. (A flat blurred box turned in 3D squeezed its blur
  // along with it: near edge-on that was a hard dark line, and it jumped when the sides swapped.) far: 0 lying down, 1 fully off the stack.
  function cast(c, d, far) {
    var g = c.ink; if (!g) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.shadow.width, c.shadow.height);
    if (far < 0.01) return;
    g.filter = 'blur(' + ((5 + 11 * far) * GRAIN).toFixed(2) + 'px)'; g.fillStyle = 'rgba(0,0,0,' + (0.42 * far).toFixed(3) + ')';
    g.setTransform(GRAIN, 0, 0, GRAIN, SOFT * GRAIN, (SOFT + 12 * c.up + 18 * far) * GRAIN); g.fill(new Path2D(d));
    g.filter = 'none';
  }
  function drop() {
    var c = card; card = null; if (!c || !c.el) return;
    c.body.style.transform = ''; c.el.classList.remove('held');
    c.extra.forEach(function (x) { x.remove(); }); c.sides.forEach(function (x) { x.style.transform = ''; });
    side(c.el, D.S.flip === c.id);
  }
  function near(from, to, dt, tau) { return from + (to - from) * (1 - Math.exp(-dt / tau)); }
  function frame(t) {
    var c = card; if (!c) return;
    if (!c.el || !c.el.isConnected) wear(c); // a sync may have drawn the page again
    if (!c.el || D.S.wsel !== c.id || D.S.page !== 'wallet') { drop(); return; }
    var dt = c.t ? Math.min(0.034, Math.max(0.001, (t - c.t) / 1000)) : 0.016; c.t = t;
    var d, i, j;
    if (c.held) {
      var f = 1 - Math.exp(-dt / 0.028); d = between(c.n, c.to);
      for (j = 0; j < 3; j++) c.w[j] = near(c.w[j], d[j] * f / dt, dt, 0.03);
      c.n = spin(c.n, d[0] * f, d[1] * f, d[2] * f);
    } else for (i = 0; i < 4; i++) {
      d = between(c.n, c.to);
      for (j = 0; j < 3; j++) c.w[j] += (150 * d[j] - 18 * c.w[j]) * dt / 4;
      c.n = spin(c.n, c.w[0] * dt / 4, c.w[1] * dt / 4, c.w[2] * dt / 4);
    }
    c.up = near(c.up, c.held ? 1 : 0, dt, c.held ? 0.07 : 0.12);
    if (!c.held && Math.hypot(d[0], d[1], d[2]) < 0.005 && Math.hypot(c.w[0], c.w[1], c.w[2]) < 0.1 && c.up < 0.01) { drop(); return; }
    var back = c.n[2] < 0, mx = back ? -c.n[0] : c.n[0], my = back ? -c.n[1] : c.n[1], h = Math.hypot(mx, my), s = Math.atan2(h, Math.abs(c.n[2])) * 180 / Math.PI;
    var axis = h > 1e-6 ? (-my / h).toFixed(4) + ',' + (mx / h).toFixed(4) : '0,1', high = c.up * Math.max(0, Math.cos(s * Math.PI / 180) - 0.05); // the print sinks into the face as the card turns edge-on
    side(c.el, back);
    var k = 1 + 0.04 * c.up + (c.dip = near(c.dip, 0, dt, 0.07));
    var dim = Math.max(0, Math.min(1, (s - 81) / 7)); // the last degrees: face and print take the colour of the edge, so edge-on it is one plain line, not a stack of tones
    c.sides[+back].style.transform = dim === 1 ? 'translateZ(-.5px) scaleZ(.01)' : 'translateZ(.5px) scaleZ(' + Math.max(0.01, high).toFixed(2) + ')';
    if (back !== c.b) { c.b = back; c.sides[+!back].style.transform = 'translateZ(-.5px) scaleZ(.01)'; }
    c.body.style.transform = 'translateY(' + (-12 * c.up).toFixed(1) + 'px) perspective(1800px) translateZ(' + -THICK / 2 + 'px) rotate3d(' + axis + ',0,' + Math.min(s, 89.4).toFixed(2) + 'deg) scale(' + k.toFixed(4) + ')';
    c.shine.style.transform = 'translateX(' + ((mx + my) * 75).toFixed(1) + '%)'; c.shine.style.opacity = Math.min(1, s / 28 + 0.25 * c.up).toFixed(2);
    c.shade.style.opacity = (0.5 * (1 - Math.cos(s * Math.PI / 180))).toFixed(2);
    var d = solid(c, h > 1e-6 ? -my / h : 0, h > 1e-6 ? mx / h : 1, Math.min(s, 89.4) * Math.PI / 180, k, -12 * c.up);
    c.edge.setAttribute('d', d); if (dim) c.dusk.setAttribute('d', d);
    if (dim !== c.dim) { c.dim = dim; c.dusk.parentNode.style.opacity = dim.toFixed(2); }
    var far = 1 - (1 - c.up) * (1 - Math.min(1, 1.6 * Math.sin(s * Math.PI / 180))); // a card still turning is not lying down yet, even when the finger is gone
    c.rest.style.opacity = (1 - far).toFixed(2); cast(c, d, far);
    requestAnimationFrame(frame);
  }
  function settle(c, back) {
    c.held = false; c.to = [0, 0, back ? -1 : 1]; D.S.flip = back ? c.id : '';
    if (RM || !canAnimate) { c.el = frontCard(c.id); if (c.el) side(c.el, back); card = null; }
  }
  Motion.flip = function (id) { // a tap, the menu key
    if (!frontCard(id)) return;
    var c = lift(id), back = D.S.flip !== id; if (c.held) return;
    if (back ? c.n[2] > 0.99 : c.n[2] < -0.99) c.n = spin(c.n, 0, back ? 0.04 : -0.04, 0); // from flat it has to know which way round
    settle(c, back);
  };
  function take() { // from here on the finger has the card
    var fresh = !card || card.id !== press.card, c = lift(press.card), lean = fresh && tilt && window.DOMMatrix ? new DOMMatrix(getComputedStyle(tilt.el).transform) : null;
    if (lean) { // the press already leaned the card: go on from there instead of snapping flat first
      var l = Math.hypot(lean.m31, lean.m32, lean.m33) || 1, f = c.n[2]; c.n = [lean.m31 / l * f, lean.m32 / l * f, lean.m33 / l * f]; c.dip = Math.hypot(lean.m11, lean.m12, lean.m13) - 1;
    }
    press.on = true; endTilt();
    c.held = true; c.w = [0, 0, 0]; c.to = c.n; press.from = c.n[2] < 0 ? -1 : 1; // caught in mid-turn it stops right there
  }
  function letGo(e) {
    if (!press || (e && e.pointerId !== press.id)) return;
    var p = press; press = null; clearTimeout(p.t);
    if (!p.on || !card || card.id !== p.card) return;
    var c = card, n = c.to, off = Math.acos(Math.max(-1, Math.min(1, n[2] * p.from))) * 180 / Math.PI, go = off > 75;
    var q = p.pts, a = q[0], b = q[q.length - 1], dt = b[0] - a[0], vx = dt > 0 ? (b[1] - a[1]) / dt : 0, vy = dt > 0 ? (b[2] - a[2]) / dt : 0, v = Math.hypot(vx, vy); // the finger's own speed, px per ms
    if (e && e.timeStamp - b[0] < 60 && v > 0.3 && Math.hypot(b[1] - p.x, b[2] - p.y) > 18) { // a flick: on to the other side, or back where it came from
      go = off < 4 || (n[0] * vx + n[1] * vy) * p.from > 0;
      var g = Math.min(15, v * 1000 * Math.PI / (p.w * HALF)) / v; c.w = [-vy * g, vx * g, 0];
      if (go && off < 4) c.n = spin(c.n, -vy / v * 0.05, vx / v * 0.05, 0);
    }
    if (e && e.type === 'pointercancel') go = false;
    settle(c, (p.from < 0) !== go);
    if (p.moved || Date.now() - p.at > 450) { eatClick = true; setTimeout(function () { eatClick = false; }, 60); } // that was not a tap
  }
  document.addEventListener('pointerdown', function (e) {
    var c = e.target.closest && e.target.closest('.wstack .wcard[aria-current="true"]'); if (!c || e.button > 0 || press) return;
    var p = press = { id: e.pointerId, card: c.dataset.id, w: c.offsetWidth || 360, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, at: Date.now(), on: false, moved: false, pts: [[e.timeStamp, e.clientX, e.clientY]] };
    if (card && card.id === p.card && !card.held) { take(); p.moved = true; return; }
    p.t = setTimeout(function () { if (press === p && !p.on) take(); }, 240);
  });
  document.addEventListener('pointermove', function (e) {
    var p = press; if (!p || e.pointerId !== p.id) return;
    var dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.pts.push([e.timeStamp, e.clientX, e.clientY]); while (p.pts.length > 2 && e.timeStamp - p.pts[0][0] > 90) p.pts.shift();
    if (!p.on) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) < Math.abs(dy) * 0.7) { clearTimeout(p.t); press = null; return; } // scrolling the page, or fanning the cards
      p.x = p.lx = e.clientX; p.y = p.ly = e.clientY; dx = dy = 0; take(); p.moved = true;
    }
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) p.moved = true;
    var g = Math.PI / (p.w * HALF);
    if (card) card.to = spin(card.to, -(e.clientY - p.ly) * g, (e.clientX - p.lx) * g, 0);
    p.lx = e.clientX; p.ly = e.clientY;
  });
  document.addEventListener('pointerup', letGo);
  document.addEventListener('pointercancel', letGo);
  // the phone's own long-press menu stays away; a right click or the menu key turns the card
  document.addEventListener('contextmenu', function (e) {
    var c = e.target.closest && e.target.closest('.wstack .wcard'); if (!c) return; e.preventDefault(); if (press) return;
    if (D.S.wsel !== c.dataset.id) X.ACT.wsel(c); Motion.flip(c.dataset.id);
  });

  var fan = null;
  document.addEventListener('touchstart', function (e) {
    if (RM || e.touches.length !== 1) return;
    var st = e.target.closest && e.target.closest('.wstack');
    if (!st || (window.scrollY || 0) > 2) return;
    fan = { st: st, y0: e.touches[0].clientY, x0: e.touches[0].clientX, on: false, r: 0 };
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (press && press.on) { fan = null; if (e.cancelable) e.preventDefault(); return; } // the card is in the hand: the page stays still
    if (!fan) return;
    var dy = e.touches[0].clientY - fan.y0, dx = e.touches[0].clientX - fan.x0;
    if (!fan.on) {
      if (Math.abs(dy) < 8) return;
      if (dy < 0 || Math.abs(dx) > Math.abs(dy)) { fan = null; return; }
      fan.on = true; endTilt();
      fan.cards = Array.prototype.slice.call(fan.st.querySelectorAll('.wcard'));
      fan.after = []; for (var s = fan.st.nextElementSibling; s; s = s.nextElementSibling) fan.after.push(s);
      fan.cards.concat(fan.after).forEach(function (el) { el.style.transition = 'none'; el.style.willChange = 'transform'; }); // own layers: moved, not painted again
    }
    e.preventDefault();
    var r = 160 * (1 - Math.exp(-dy / 260)); // resists more the further it goes
    fan.r = r;
    var n = Math.max(1, fan.cards.length - 1);
    fan.cards.forEach(function (el, i) { el.style.transform = 'translateY(' + (r * i / n).toFixed(1) + 'px)'; });
    fan.after.forEach(function (el) { el.style.transform = 'translateY(' + r.toFixed(1) + 'px)'; });
  }, { passive: false });
  function endFan() {
    if (!fan) return;
    var f = fan; fan = null;
    if (!f.on) return;
    var b = ease('bounce');
    f.cards.concat(f.after).forEach(function (el) {
      var from = el.style.transform;
      el.style.transition = ''; el.style.transform = '';
      anim(el, [{ transform: from }, { transform: 'none' }], { duration: 700, easing: b });
    });
    setTimeout(function () { if (!fan || !fan.on) f.cards.concat(f.after).forEach(function (el) { el.style.willChange = ''; }); }, 750);
    // a pull from the cards also swallows the tap that would select one
    eatClick = true; setTimeout(function () { eatClick = false; }, 60);
  }
  document.addEventListener('touchend', endFan);
  document.addEventListener('touchcancel', endFan);

  // ================= segmented controls: sliding thumb =================
  function placeThumb(seg, instant) {
    var on = seg.querySelector('input:checked'); if (!on) return;
    var span = on.nextElementSibling; if (!span || !span.offsetWidth) return;
    if (instant) seg.classList.add('no-tr');
    seg.style.setProperty('--sx', (span.parentNode.offsetLeft) + 'px');
    seg.style.setProperty('--sw', span.offsetWidth + 'px');
    seg.classList.add('thumb');
    if (instant) requestAnimationFrame(function () { requestAnimationFrame(function () { seg.classList.remove('no-tr'); }); });
  }
  function initSegs(scope) { Array.prototype.forEach.call((scope || document).querySelectorAll('.seg:not(.thumb)'), function (s) { placeThumb(s, true); }); }
  document.addEventListener('change', function (e) { var seg = e.target.closest && e.target.closest('.seg'); if (seg) placeThumb(seg, false); });
  if (typeof MutationObserver !== 'undefined') {
    // measure right away (the observer runs before paint), so the thumb never shows on the wrong option
    var mo = new MutationObserver(function () { initSegs(sheet); initSegs(document.getElementById('view')); });
    mo.observe(sheet, { childList: true });
    mo.observe(document.getElementById('view'), { childList: true });
  }
  window.addEventListener('resize', function () { Array.prototype.forEach.call(document.querySelectorAll('.seg.thumb'), function (s) { placeThumb(s, true); }); });

  // ================= keypad: the amount answers each press =================
  document.addEventListener('click', function (e) {
    var k = e.target.closest && e.target.closest('.key');
    if (!k) return;
    var out = document.getElementById('t-amt'); if (!out) return;
    var back = k.dataset.v === '⌫';
    anim(out, [{ transform: back ? 'scale(.95)' : 'scale(1.06)' }, { transform: 'none' }], { duration: 420, easing: ease('bounce') });
  });

})();
